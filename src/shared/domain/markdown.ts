import type { Emphasis, Nodes, Paragraph, PhrasingContent, Root } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { toString } from 'mdast-util-to-string';
import { parseMediaStorageKey, type MediaStorageKey } from '@/shared/domain/media';
import { isWebUrl } from '@/shared/domain/web-url';

/**
 * 本文の Markdown の決まりと読み方（U4「本文の書式」の決定、specs/003-note/research.md の R11）。
 * 書式は CommonMark に、文の中の URL の自動リンク（`remarkLinkUrls`）だけを足し、生の HTML を
 * 通さない。使い手は 001 の職歴・実績の本文と 003 の note の本文。描く部品は
 * src/shared/components/markdown-body.tsx。
 *
 * 本文は構文木にしてから読む。正規表現で読むと、コードの中に書いた印まで拾う。画像だけの段落・
 * URL だけの段落・部品を差し込む記法（`::name`）だけの段落の見分けは `paragraphKindOf` の 1 か所が
 * 持ち、読む側（`readMarkdown`）と描く側（`remarkMarkParagraphs`）が同じ構文木の段落で使う
 *
 * 画像の印は `![代替テキスト](media:<storageKey> "ホバーで出す文")` と書く。題の欄（`"…"`）は
 * ホバーで出す文（`title` の属性）にする。キャプションは Zenn の書き方に揃え、画像の行のすぐ下に
 * 空行を挟まずに強調だけの行（`*キャプション*`）を書く。題の欄とキャプションは、どちらか片方でも
 * 両方でも書ける
 *
 * 画像の URL の欄には、`media:<storageKey>` のほかに http か https の外の URL も書ける（ADR-0054）。
 * 外の URL の画像も同じ書き方でキャプションを付けられる。ほかの URL（`javascript:`・`data:`・相対の
 * URL）の画像は画像にしない
 *
 * 画像の大きさは、代替テキストの終わりに `|small`・`|medium`・`|large` と書いて選ぶ（`readImageAlt`）。大きさを
 * 変えて描くのは note の本文だけで、ほかの本文では指定を外して読む
 */

/** 画像の印の URL の欄の始まり */
export const MEDIA_URL_PREFIX = 'media:';

/**
 * 本文に貼る画像の印（specs/003-note/research.md の R11）。1 行目の題の欄はホバーで出す文、2 行目は
 * キャプション。オーナーが書き換え、要らなければ題の欄も 2 行目も消せる。使い手は note・実績・職歴の
 * 画像の一覧
 */
export const mediaMarkOf = (storageKey: MediaStorageKey) =>
  `![代替テキスト](${MEDIA_URL_PREFIX}${storageKey} "ホバーで出す文")\n*キャプション*`;

/** 画像の印の URL から置き場のキーを読む。印でないか、キーの形が違えば null */
const mediaKeyOf = (url: string): MediaStorageKey | null =>
  url.startsWith(MEDIA_URL_PREFIX)
    ? parseMediaStorageKey(url.slice(MEDIA_URL_PREFIX.length))
    : null;

/** 本文の画像の出どころ。置き場の画像か、http か https の外の URL の画像（ADR-0054） */
export type ImageSource =
  { kind: 'media'; key: MediaStorageKey } | { kind: 'external'; url: string };

/** 画像の URL の欄から出どころを読む。画像にしない URL なら null */
export const imageSourceOf = (url: string): ImageSource | null => {
  const key = mediaKeyOf(url);
  if (key !== null) return { kind: 'media', key };
  return isWebUrl(url) ? { kind: 'external', url } : null;
};

/** 本文の画像の大きさ。書かなければ、列の幅までの原寸 */
export type ImageSize = 'small' | 'medium' | 'large';

const IMAGE_SIZE_SUFFIX = /\s*\|\s*(small|medium|large)\s*$/;

/** 画像の代替テキストの欄を、読み上げる文と、終わりに書いた大きさ（`写真|small`）に分ける */
export const readImageAlt = (text: string): { alt: string; size: ImageSize | null } => {
  const match = IMAGE_SIZE_SUFFIX.exec(text);
  return match === null
    ? { alt: text, size: null }
    : { alt: text.slice(0, match.index), size: match[1] as ImageSize };
};

/**
 * 段落の中身の文字列が、http か https の URL 1 つだけなら、その URL を `URL` の形に揃えた値。
 * URL カードにする行（R11）。空白や改行を含めば、文と並べた URL として null
 */
const urlLineOf = (text: string): string | null =>
  !/\s/.test(text) && isWebUrl(text) ? new URL(text).href : null;

const walk = (node: Nodes, visit: (node: Nodes) => void) => {
  visit(node);
  if ('children' in node) for (const child of node.children) walk(child, visit);
};

/** 参照の記法の定義。識別子は構文木が正規化した値。同じ識別子は最初の定義を使う（CommonMark） */
const definitionsOf = (tree: Root): Map<string, string> => {
  const definitions = new Map<string, string>();
  walk(tree, (node) => {
    if (node.type === 'definition' && !definitions.has(node.identifier))
      definitions.set(node.identifier, node.url);
  });
  return definitions;
};

/** 画像の URL。参照の記法は定義を引く。画像でなければ undefined */
const imageUrlOf = (node: Nodes, definitions: Map<string, string>): string | undefined =>
  node.type === 'image'
    ? node.url
    : node.type === 'imageReference'
      ? definitions.get(node.identifier)
      : undefined;

const isBlank = (child: PhrasingContent) => child.type === 'text' && child.value.trim() === '';

/** 前と後ろの空白だけの文字列を除いた段落の中身 */
const trimBlank = (children: PhrasingContent[]): PhrasingContent[] => {
  let start = 0;
  let end = children.length;
  while (start < end && isBlank(children[start])) start++;
  while (end > start && isBlank(children[end - 1])) end--;
  return children.slice(start, end);
};

/** 行を分ける要素。空白だけで改行を含む文字列（ふつうの改行）か、強制改行 */
const isLineBreak = (child: PhrasingContent) =>
  child.type === 'break' || (isBlank(child) && child.type === 'text' && child.value.includes('\n'));

/**
 * 中身が画像 1 つだけの段落か、画像の次の行が強調だけの段落（`<figure>` にする。強調を
 * キャプションにする）か、URL だけの段落（URL カードにする）か、部品を差し込む記法だけの段落（描く側が
 * 渡す部品にする）。画像は置き場の画像の印か外の URL の画像
 */
export type ParagraphKind =
  | { kind: 'image'; url: string; image: PhrasingContent; caption: Emphasis | null }
  | { kind: 'url'; url: string }
  | { kind: 'embed'; name: string; argument: string | null };

/**
 * 部品を差し込む記法（`::hello-world`）。名前は英小文字で始まり、英小文字・数字・ハイフンが続く。
 * `quote` だけは、名前の後に空白を挟み、引用する場所を値として書ける（`::quote /about#works`）。値の正しさは部品を
 * 選ぶ側が確かめる。ほかの名前に続けて書いた行は、`::before は…` のような文として読む。
 * 構文木の文字列で見分けるため、`\::name` の打ち消しは効かない。記法を文字列で書くときは、コード
 * （`` `::name` ``）として書く
 */
const EMBED_LINE = /^::(?:(quote)[ \t]+(\S.*)|([a-z][a-z0-9-]*))$/;

/** 段落を見分ける。どれでもなければ null。リストと引用の中の段落も同じに見分ける（R11） */
const paragraphKindOf = (
  paragraph: Paragraph,
  definitions: Map<string, string>,
): ParagraphKind | null => {
  const content = trimBlank(paragraph.children);
  const [child, lineBreak, caption] = content;
  const imageUrl = child === undefined ? undefined : imageUrlOf(child, definitions);
  const url = imageUrl !== undefined && imageSourceOf(imageUrl) !== null ? imageUrl : null;
  if (url !== null && content.length === 1)
    return { kind: 'image', url, image: child, caption: null };
  // キャプションは画像の行のすぐ下の行。空行を挟めば別の段落になり、キャプションにしない
  if (url !== null && content.length === 3 && isLineBreak(lineBreak) && caption.type === 'emphasis')
    return { kind: 'image', url, image: child, caption };
  if (content.length !== 1) return null;
  const embed = child.type === 'text' ? EMBED_LINE.exec(child.value.trim()) : null;
  if (embed !== null)
    return { kind: 'embed', name: embed[1] ?? embed[3], argument: embed[2] ?? null };
  // autolink（`<https://…>`）は link の子になるため、ここで文字列 1 つにならない（R11）
  const line =
    paragraph.children.length === 1 && child.type === 'text' ? urlLineOf(child.value) : null;
  return line === null ? null : { kind: 'url', url: line };
};

/** 描く側が見分けた段落に付ける要素の名前と属性。生の HTML は文字列で出るため、この要素は作れない */
const MARKED_PARAGRAPH_TAG = 'div';
/** 画像だけの段落の印。値は画像の URL の欄（`media:<storageKey>` か外の URL） */
export const MARKED_IMAGE_PROPERTY = 'dataMarkdownImage';
export const MARKED_URL_PROPERTY = 'dataMarkdownUrl';
/** 部品を差し込む段落の印。値は記法の名前 */
export const MARKED_EMBED_PROPERTY = 'dataMarkdownEmbed';
/** 部品を差し込む段落に書いた、部品に渡す値。書かなければ付けない */
export const MARKED_EMBED_ARGUMENT_PROPERTY = 'dataMarkdownEmbedArgument';

/** 描く側がキャプションの強調に付ける要素の名前 */
const CAPTION_TAG = 'figcaption';

/**
 * react-markdown に渡す remark の plugin。見分けた段落を `<p>` でなく印の付いた要素にする。
 * 画像だけの段落の中身は、画像とキャプションだけにし、キャプションの強調を `<figcaption>` にする。
 * remark-rehype は詰めたリスト（項目の間に空行の無いリスト）の `<p>` を外すため、描く側で
 * `<p>` を見分けると、リストの中の段落を読む側と違えて見分ける
 */
export const remarkMarkParagraphs = () => (tree: Root) => {
  const definitions = definitionsOf(tree);
  walk(tree, (node) => {
    if (node.type !== 'paragraph') return;
    const kind = paragraphKindOf(node, definitions);
    if (kind === null) return;
    if (kind.kind === 'image') {
      if (kind.caption !== null) kind.caption.data = { ...kind.caption.data, hName: CAPTION_TAG };
      node.children = kind.caption === null ? [kind.image] : [kind.image, kind.caption];
    }
    node.data = {
      ...node.data,
      hName: MARKED_PARAGRAPH_TAG,
      hProperties:
        kind.kind === 'image'
          ? { [MARKED_IMAGE_PROPERTY]: kind.url }
          : kind.kind === 'url'
            ? { [MARKED_URL_PROPERTY]: kind.url }
            : {
                [MARKED_EMBED_PROPERTY]: kind.name,
                ...(kind.argument !== null && { [MARKED_EMBED_ARGUMENT_PROPERTY]: kind.argument }),
              },
    };
  });
};

/**
 * 文の中の http か https の URL。ASCII の文字だけを URL とみなし、`https://example.com/a。続き` の
 * ように空白なしで続く日本語を含めない。日本語を含む URL は `<https://…>` かリンクの記法で書く
 */
const URL_IN_TEXT = /https?:\/\/[\w\-.~:/?#[\]@!$&'()*+,;=%]+/gi;

/** URL の終わりに付いた文の句読点と、対になる開き括弧が URL の中に無い閉じ括弧を外す */
const trimUrlEnd = (url: string): string => {
  const trimmed = url.replace(/[.,:;!?'*]+$/, '');
  const isUnpaired =
    (trimmed.endsWith(')') && trimmed.split(')').length > trimmed.split('(').length) ||
    (trimmed.endsWith(']') && trimmed.split(']').length > trimmed.split('[').length);
  if (isUnpaired) return trimUrlEnd(trimmed.slice(0, -1));
  return trimmed;
};

/** 文字列を、URL のリンクと間の文字列に分ける */
const linkUrlsIn = (text: string): PhrasingContent[] => {
  const parts: PhrasingContent[] = [];
  let end = 0;
  for (const match of text.matchAll(URL_IN_TEXT)) {
    const url = trimUrlEnd(match[0]);
    if (!isWebUrl(url)) continue;
    if (match.index > end) parts.push({ type: 'text', value: text.slice(end, match.index) });
    parts.push({ type: 'link', url, children: [{ type: 'text', value: url }] });
    end = match.index + url.length;
  }
  if (end < text.length) parts.push({ type: 'text', value: text.slice(end) });
  return parts;
};

/**
 * react-markdown に渡す remark の plugin。文の中にそのまま書いた URL をリンクにする。コードと、
 * リンクの中の文字列は変えない。`remarkMarkParagraphs` は文字列の URL だけの段落を見分けるため、
 * その後に置く
 */
export const remarkLinkUrls = () => (tree: Root) => {
  const linkUrls = (node: Nodes) => {
    if (!('children' in node) || node.type === 'link' || node.type === 'linkReference') return;
    node.children.forEach(linkUrls);
    // 子の型は親ごとに違う。文字列を持つ親は、リンクも子に持てる
    const parent = node as { children: Nodes[] };
    parent.children = parent.children.flatMap((child): Nodes[] =>
      child.type === 'text' ? linkUrlsIn(child.value) : [child],
    );
  };
  linkUrls(tree);
};

export type MarkdownSummary = {
  /** 画像の印が指す置き場のキー。現れた順で、重ねない。参照の記法（`![a][b]`）で書いた印を含む */
  mediaKeys: MediaStorageKey[];
  /** URL だけの段落の URL。現れた順で、重ねない */
  urlLines: string[];
  /** 部品を差し込む記法だけの段落の、名前と値。現れた順で、重ねたまま */
  embeds: { name: string; argument: string | null }[];
  /**
   * 文書の順で最初の、文字列を持つ段落の文字列。リストと引用の中の段落を含む。改行は空白にし、
   * 画像の代替テキストは含めない。画像だけの段落（キャプションを含む）と、部品を差し込む記法だけの
   * 段落は除く。記法の段落は、描く側に名前に合う部品が無く文字列で出るときも除く。無ければ null。
   * 説明文が空のときの説明に使う（R11）
   */
  firstParagraph: string | null;
};

/** 本文を構文木にして、画像の印・URL だけの段落・最初の段落を読む */
export const readMarkdown = (body: string): MarkdownSummary => {
  const tree: Root = fromMarkdown(body);
  const definitions = definitionsOf(tree);

  const mediaKeys = new Set<MediaStorageKey>();
  const urlLines = new Set<string>();
  const embeds: MarkdownSummary['embeds'] = [];
  let firstParagraph: string | null = null;
  walk(tree, (node) => {
    const imageUrl = imageUrlOf(node, definitions);
    const key = imageUrl === undefined ? null : mediaKeyOf(imageUrl);
    if (key !== null) mediaKeys.add(key);

    if (node.type !== 'paragraph') return;
    const kind = paragraphKindOf(node, definitions);
    if (kind?.kind === 'url') urlLines.add(kind.url);
    if (kind?.kind === 'embed') embeds.push({ name: kind.name, argument: kind.argument });
    if (firstParagraph === null && kind?.kind !== 'image' && kind?.kind !== 'embed') {
      const content = toString(node, { includeImageAlt: false }).replace(/\s+/g, ' ').trim();
      if (content !== '') firstParagraph = content;
    }
  });

  return { mediaKeys: [...mediaKeys], urlLines: [...urlLines], embeds, firstParagraph };
};

/** 画像の題の欄（ホバーで出す文）。参照の記法は定義を引く。無ければ null */
const titleOf = (image: PhrasingContent, tree: Root): string | null => {
  if (image.type === 'image') return image.title ?? null;
  if (image.type !== 'imageReference') return null;
  let title: string | null | undefined;
  walk(tree, (node) => {
    if (node.type === 'definition' && node.identifier === image.identifier && title === undefined)
      title = node.title ?? null;
  });
  return title ?? null;
};

/** 画像のキャプション。`text` は書式を除いた文字列、`body` は書式を残した Markdown */
type MarkdownCaption = { text: string; body: string };

/** 本文を、画像だけの段落の続きと、それ以外に分けた 1 つ */
export type MarkdownSegment =
  | { kind: 'text'; body: string }
  | {
      kind: 'images';
      images: {
        source: ImageSource;
        alt: string;
        title: string | null;
        caption: MarkdownCaption | null;
      }[];
    };

/**
 * 本文を、続けて置いた画像だけの段落の組と、間の文章に、書いた順で分ける。画像の組を文章と別の部品で
 * 描く画面が使う。リストと引用の中の画像は文章に残す。参照の記法の定義は、どの文章からも引けるように
 * それぞれの文章とキャプションの終わりに足す
 */
export const splitMarkdownImages = (body: string): MarkdownSegment[] => {
  const tree: Root = fromMarkdown(body);
  const definitions = definitionsOf(tree);
  const sourceOf = (node: Nodes) =>
    body.slice(node.position?.start.offset, node.position?.end.offset);
  // 最初の行の字下げから切り出す。字下げだけを落とすと、リストの 2 つ目からの項目が入れ子になる
  const blockSourceOf = (node: Nodes) => {
    if (!node.position) return '';
    const { start, end } = node.position;
    return body.slice((start.offset ?? 0) - (start.column - 1), end.offset);
  };
  const definitionLines: string[] = [];
  walk(tree, (node) => {
    if (node.type === 'definition') definitionLines.push(sourceOf(node));
  });

  const withDefinitions = (text: string) => [text, ...definitionLines].join('\n\n');

  const segments: MarkdownSegment[] = [];
  for (const node of tree.children) {
    if (node.type === 'definition') continue;
    const last = segments.at(-1);
    const kind = node.type === 'paragraph' ? paragraphKindOf(node, definitions) : null;
    const source = kind?.kind === 'image' ? imageSourceOf(kind.url) : null;
    if (kind?.kind === 'image' && source !== null) {
      const image = {
        source,
        alt: readImageAlt(toString(kind.image)).alt,
        title: titleOf(kind.image, tree),
        caption: kind.caption && {
          text: toString(kind.caption),
          body: withDefinitions(sourceOf(kind.caption)),
        },
      };
      if (last?.kind === 'images') last.images.push(image);
      else segments.push({ kind: 'images', images: [image] });
    } else if (last?.kind === 'text') last.body += `\n\n${blockSourceOf(node)}`;
    else segments.push({ kind: 'text', body: blockSourceOf(node) });
  }
  return segments.map((segment) =>
    segment.kind === 'text' ? { ...segment, body: withDefinitions(segment.body) } : segment,
  );
};

/** 本文の見出し。`id` は本文の中の見出しの順で決める */
export type MarkdownHeading = { id: string; depth: number; text: string };

const headingIdOf = (index: number) => `section-${index + 1}`;

/** 本文の見出しを、現れた順に読む。文字列の無い見出しは除くが、順には数える */
export const readHeadings = (body: string): MarkdownHeading[] => {
  const headings: MarkdownHeading[] = [];
  let index = 0;
  walk(fromMarkdown(body), (node) => {
    if (node.type !== 'heading') return;
    const text = toString(node, { includeImageAlt: false }).trim();
    if (text !== '') headings.push({ id: headingIdOf(index), depth: node.depth, text });
    index += 1;
  });
  return headings;
};

/** react-markdown に渡す remark の plugin。見出しに `readHeadings` と同じ `id` を付ける */
export const remarkHeadingIds = () => (tree: Root) => {
  let index = 0;
  walk(tree, (node) => {
    if (node.type !== 'heading') return;
    node.data = { ...node.data, hProperties: { id: headingIdOf(index) } };
    index += 1;
  });
};
