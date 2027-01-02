import type { ElementContent } from 'hast';
import { useMemo, type ReactNode } from 'react';
import Markdown, { defaultUrlTransform, type Components, type UrlTransform } from 'react-markdown';
import type { MediaStorageKey } from '@/shared/domain/media';
import {
  MARKED_EMBED_ARGUMENT_PROPERTY,
  MARKED_EMBED_PROPERTY,
  MARKED_IMAGE_PROPERTY,
  MARKED_URL_PROPERTY,
  MEDIA_URL_PREFIX,
  imageSourceOf,
  readImageAlt,
  remarkHeadingIds,
  remarkLinkUrls,
  remarkMarkParagraphs,
} from '@/shared/domain/markdown';
import { linkTargetOf } from '@/shared/domain/site';

/**
 * 本文の Markdown を描く（U4「本文の書式」の決定、specs/003-note/research.md の R11）。読み方の
 * 決まりは src/shared/domain/markdown.ts が持つ。画像だけの段落・URL だけの段落・部品を差し込む記法
 * （`::name`）だけの段落は、読む側と同じ関数で構文木の段落を見分け、印を付けた要素
 * （`remarkMarkParagraphs`）をここで描く。
 *
 * - HTML の文字列を作って差し込まない。React の要素として描く（docs/SOFTWARE_DESIGN.md の原則 1）
 * - 本文に書いた生の HTML は、要素にせず文字列で出す（react-markdown の既定。`rehype-raw` を足さない）
 * - 画像は `media:<storageKey>` の印と、http か https の外の URL の画像を出す（ADR-0054）。ほかの
 *   URL の画像は読みに行かず、代替テキストを文字列で出す。題の欄は `title` の属性（ホバーで出す文）に
 *   する。画像だけの段落は `<figure>` にし、画像のすぐ下の行の強調だけの行を `<figcaption>` にする
 * - 外の URL の画像は、取りに行かず、変換もせず、そのまま `src` にする。遅れて読み
 *   （`loading="lazy"`）、参照元のページの URL を画像のサーバへ送らない（`referrerPolicy="no-referrer"`）
 * - URL だけの段落は `renderUrlLine` で描く。渡さなければ URL の文字列のリンクで出す
 * - 文の中にそのまま書いた URL はリンクにする。外のサイトへのリンクは別のタブで開く
 * - 部品を差し込む記法だけの段落は `renderEmbed` で描く。渡さないか null を返せば、文字列の段落で出す
 *
 * Server Component からも Client Component からも使える。関数の引数を受けるため、Server
 * Component から Client Component へは渡せない
 */

/**
 * 記法の名前と、後ろに書いた値（無ければ null）から、差し込む部品を描く。null は記法を文字列で出し、
 * false は何も出さない
 */
export type RenderEmbed = (name: string, argument: string | null) => ReactNode;

type Props = {
  body: string;
  /** 置き場のキーから画像の `src` を作る（例: note は `/notes/{slug}/media/{storageKey}`）。出さない画像は null */
  mediaSrc: (storageKey: MediaStorageKey) => string | null;
  /** URL だけの段落を描く（例: note の URL カード） */
  renderUrlLine?: (url: string) => ReactNode;
  /** 部品を差し込む段落（`::name` か `::name 値`）を描く。渡さなければ、記法を文字列の段落で出す */
  renderEmbed?: RenderEmbed;
  /** コードの囲みを描く。渡さなければ `<pre>` で出す */
  renderCodeBlock?: (code: ReactNode) => ReactNode;
  /** 見出しに `readHeadings` と同じ `id` を付けるか。1 ページに本文を 1 つだけ置く画面で使う */
  hasHeadingIds?: boolean;
};

/**
 * 画像の `src` の `media:` だけをそのまま通し、ほかは既定に任せる。既定は `media:` を許さない
 * スキームとして空の文字列にし、http と https の URL はそのまま通す（react-markdown 10.1.0 の
 * `defaultUrlTransform`）。既定が通す相対の URL は、下の `img` が画像にしない
 */
const urlTransform: UrlTransform = (url, key, node) =>
  key === 'src' && node.tagName === 'img' && url.startsWith(MEDIA_URL_PREFIX)
    ? url
    : defaultUrlTransform(url);

const remarkPlugins = [remarkMarkParagraphs, remarkLinkUrls];
const remarkPluginsWithIds = [...remarkPlugins, remarkHeadingIds];

const asString = (value: unknown): string | undefined =>
  typeof value === 'string' ? value : undefined;

const isBlank = (child: ElementContent) => child.type === 'text' && child.value.trim() === '';

/** 画像だけの段落の印が付いた要素なら、その画像の URL の欄 */
const markedImageUrlOf = (node: ElementContent | undefined): string | null =>
  node?.type === 'element' ? (asString(node.properties[MARKED_IMAGE_PROPERTY]) ?? null) : null;

export const MarkdownBody = ({
  body,
  mediaSrc,
  renderUrlLine,
  renderEmbed,
  renderCodeBlock,
  hasHeadingIds = false,
}: Props) => {
  // 部品の関数が変わると React は中身を作り直すため、渡された関数が同じなら同じ部品を使う
  const components = useMemo((): Components => {
    /** 出さない置き場の画像か。外の URL の画像はいつも出す */
    const isHidden = (url: string) => {
      const source = imageSourceOf(url);
      return source?.kind === 'media' && mediaSrc(source.key) === null;
    };

    /** 印の付いた要素の記法を描いたもの。記法でないか、文字列で出す記法なら null */
    const embedOf = (node: ElementContent | undefined): ReactNode => {
      const name =
        node?.type === 'element' ? asString(node.properties[MARKED_EMBED_PROPERTY]) : undefined;
      if (node?.type !== 'element' || name === undefined) return null;
      const argument = asString(node.properties[MARKED_EMBED_ARGUMENT_PROPERTY]) ?? null;
      return renderEmbed?.(name, argument) ?? null;
    };

    /** 中身のどれも出さないか。出さないのは、出さない画像・何も出さない記法と、それだけを持つリストと引用 */
    const hasNothingToShow = (node: ElementContent | undefined): boolean => {
      if (node?.type !== 'element') return false;
      const imageUrl = markedImageUrlOf(node);
      if (imageUrl !== null) return isHidden(imageUrl);
      if (!['li', 'ul', 'ol', 'blockquote'].includes(node.tagName)) return embedOf(node) === false;
      const content = node.children.filter((child) => !isBlank(child));
      return content.length > 0 && content.every(hasNothingToShow);
    };

    return {
      // 印を付けた段落。生の HTML は文字列で出るため、ほかに div の要素は出ない
      div: ({ node, children }) => {
        const imageUrl = markedImageUrlOf(node);
        if (imageUrl !== null) {
          if (isHidden(imageUrl)) return null;
          // 中身は画像（下の img が描く）と、あればキャプションの figcaption だけ（remarkMarkParagraphs）
          return <figure>{children}</figure>;
        }
        const url = asString(node?.properties[MARKED_URL_PROPERTY]);
        if (url !== undefined)
          return renderUrlLine ? (
            renderUrlLine(url)
          ) : (
            <p>
              <a href={url} {...linkTargetOf(url)}>
                {url}
              </a>
            </p>
          );
        const embedded = embedOf(node);
        if (embedded !== null) return embedded;
        return <p>{children}</p>;
      },
      a: ({ href, title, children }) => (
        <a href={href} title={title} {...linkTargetOf(href ?? '')}>
          {children}
        </a>
      ),
      pre: ({ children }) => (renderCodeBlock ? renderCodeBlock(children) : <pre>{children}</pre>),
      // 出さないものだけの項目と引用は、点や線だけを残さず、外側ごと描かない
      li: ({ node, children }) => (hasNothingToShow(node) ? null : <li>{children}</li>),
      blockquote: ({ node, children }) =>
        hasNothingToShow(node) ? null : <blockquote>{children}</blockquote>,
      // 画像。文の中に置いた画像はキャプションを持たない
      img: ({ src, alt: altField, title }) => {
        const source = imageSourceOf(asString(src) ?? '');
        const { alt, size } = readImageAlt(altField ?? '');
        if (source === null) return <>{alt}</>;
        if (source.kind === 'external')
          return (
            // 外の URL の画像は、取りに行かずにそのまま出す（ADR-0054）。next/image の変換を通さない
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={source.url}
              alt={alt}
              title={title}
              data-size={size ?? undefined}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
          );
        const resolved = mediaSrc(source.key);
        if (resolved === null) return null;
        // 画像は R2 の原本を変換せずに返す（U5 の決定）。next/image の変換を通さない
        // eslint-disable-next-line @next/next/no-img-element
        return <img src={resolved} alt={alt} title={title} data-size={size ?? undefined} />;
      },
    };
  }, [mediaSrc, renderUrlLine, renderEmbed, renderCodeBlock]);

  return (
    <Markdown
      remarkPlugins={hasHeadingIds ? remarkPluginsWithIds : remarkPlugins}
      urlTransform={urlTransform}
      components={components}
    >
      {body}
    </Markdown>
  );
};
