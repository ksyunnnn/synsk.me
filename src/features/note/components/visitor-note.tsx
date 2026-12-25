import '@/features/note/components/note-body.css';
import type { ReactNode } from 'react';
import { CodeBlock } from '@/features/note/components/code-block';
import { NoteContents } from '@/features/note/components/note-contents';
import type { NotePreview, VisitorNote } from '@/features/note/domain/note';
import { LinkCard } from '@/features/note/components/link-card';
import { MarkdownBody } from '@/shared/components/markdown-body';
import { readHeadings } from '@/shared/domain/markdown';
import { linkTargetOf } from '@/shared/domain/site';
import { routes } from '@/shared/routes';

/**
 * 訪問者に見せる note（specs/003-note/contracts/visitor-note.md）。受け取った DTO の値だけを
 * 描画する。本文は共有担当の Markdown の部品で描き、生の HTML を要素にしない（research.md の R11）。
 *
 * 画像の `src` は、DTO の `media`（その note の画像で、公開した版の本文が指すもの）にある置き場の
 * キーだけから作る。ほかのキーの画像は出さない。URL だけの段落は、DTO の `linkPreviews` が題を
 * 持てば URL カードで、持たなければ URL の文字列のリンクで出す（plan.md の U9、`link-card.tsx`）
 */

/** 日時を、日本の時刻の `2026-12-19 13:58` の形で出す。トップのカードの日付と同じ並び */
const formatDateTime = (dateTime: string) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(dateTime));
const formatDate = (dateTime: string) => formatDateTime(dateTime).slice(0, 10);

/** リード（13px）が、幅 320px の画面で 1 行に収まる文字数 */
const LEAD_LINE_LENGTH = 20;

/**
 * リードを、折り返してよい 2 つに分ける。Safari は `word-break: auto-phrase` に対応せず、言葉の途中で折り返すため。
 * 句点の後を、無ければ読点の後を選ぶ。どちらかが 1 行に収まらないなら、2 行を超えないように分けない
 */
const leadLinesOf = (text: string) => {
  const half = text.length / 2;
  for (const mark of [/[。！？]/g, /、/g]) {
    const [cut] = [...text.matchAll(mark)]
      .map(({ index }) => index + 1)
      .filter((at) => at <= LEAD_LINE_LENGTH && text.length - at <= LEAD_LINE_LENGTH)
      .filter((at) => at < text.length)
      .sort((a, b) => Math.abs(a - half) - Math.abs(b - half));
    if (cut !== undefined) return [text.slice(0, cut), text.slice(cut)];
  }
  return [text];
};

/** 転載先の名前。知らないサービスはホスト名で出す */
const SYNDICATION_NAMES: ReadonlyMap<string, string> = new Map([
  ['medium.com', 'Medium'],
  ['note.com', 'note'],
  ['zenn.dev', 'Zenn'],
  ['qiita.com', 'Qiita'],
]);
const syndicationNameOf = (url: string) => {
  const host = new URL(url).hostname.replace(/^www\./, '');
  return SYNDICATION_NAMES.get(host) ?? host;
};

/**
 * 見た目の確認（`/dash/notes/{uid}/preview`）も同じ部品で描く（research.md の R15）。一度も公開して
 * いない note は初めて公開した日時を持たない。見た目の確認は `mediaBase` にオーナーだけが通る画像の
 * 経路を渡す。訪問者の経路は公開した版の画像だけを返すため（spec の FR-026）。見た目の確認は
 * `renderUrlLineAction` に URL カードを取り直す操作を渡す（User Story 6 の 3）。訪問者の表示は渡さない
 */
export const VisitorNoteView = ({
  note,
  mediaBase = routes.noteMedia(encodeURIComponent(note.slug)),
  renderUrlLineAction,
  renderEmbed,
}: {
  note: VisitorNote | NotePreview;
  /** 画像の `src` の前に付ける経路。置き場のキーを `/` でつなぐ */
  mediaBase?: string;
  /** URL だけの段落の下に添える操作。その段落の URL を受け取る */
  renderUrlLineAction?: (url: string) => ReactNode;
  /** 本文の `::name` の段落に差し込む部品。ほかの機能の部品は app の層が渡す */
  renderEmbed?: (name: string) => ReactNode;
}) => {
  const visibleMedia = new Set(note.media);
  const previews = new Map(note.linkPreviews.map((preview) => [preview.url, preview]));
  const headings = readHeadings(note.body);
  return (
    <article lang="ja" className="flex grow flex-col">
      <header>
        <div
          className="note-entrance"
          data-has-cover={note.cardImage.kind === 'media' || undefined}
        >
          <h1 className="text-sm-headline-lg leading-sm-headline-lg tracking-sm-headline-lg [text-wrap:balance] [word-break:auto-phrase] md:text-headline-lg md:leading-headline-lg md:tracking-headline-lg">
            {note.title}
          </h1>
          <p className="text-label-sm text-text-secondary">
            {note.publishedAt === null ? (
              '公開していません'
            ) : (
              <time dateTime={note.publishedAt}>{formatDate(note.publishedAt)}</time>
            )}
          </p>
          {note.description && (
            <p className="mt-[12px] text-body-sm text-text-secondary [text-wrap:balance] [word-break:auto-phrase]">
              {leadLinesOf(note.description).map((line, index) => (
                <span key={index} className="inline-block">
                  {line}
                </span>
              ))}
            </p>
          )}
        </div>
        {note.cardImage.kind === 'media' && (
          // 画像は R2 の原本を変換せずに返す。next/image の変換を通さない
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`${mediaBase}/${note.cardImage.storageKey}`} alt="" className="note-cover" />
        )}
      </header>
      <div className="relative mt-[80px] grow">
        {headings.length > 1 && <NoteContents headings={headings} />}
        {/* 列の幅より小さい画像を、キャプションと同じ中央に揃える */}
        <div className="note-body [&_figure_img]:mx-auto">
          <MarkdownBody
            body={note.body}
            hasHeadingIds
            linkTarget={linkTargetOf}
            renderCodeBlock={(code) => <CodeBlock>{code}</CodeBlock>}
            mediaSrc={(storageKey) =>
              visibleMedia.has(storageKey) ? `${mediaBase}/${storageKey}` : null
            }
            renderUrlLine={(url) =>
              renderUrlLineAction ? (
                <div className="flex flex-col gap-2">
                  <LinkCard url={url} preview={previews.get(url)} />
                  {renderUrlLineAction(url)}
                </div>
              ) : (
                <LinkCard url={url} preview={previews.get(url)} />
              )
            }
            renderEmbed={renderEmbed}
          />
        </div>
      </div>
      {/* 奥付：誰が、いつ、どこに書いたかのうち、日付とまわりの事を、本文の後にまとめる */}
      <footer className="mt-stack-lg text-label-sm text-text-secondary">
        <dl className="grid grid-cols-[auto_1fr] gap-x-stack-md gap-y-[6px]">
          {note.publishedAt !== null && (
            <>
              <dt>公開</dt>
              <dd>
                <time dateTime={note.publishedAt}>{formatDateTime(note.publishedAt)}</time>
              </dd>
            </>
          )}
          {note.editedAt !== null && (
            <>
              <dt>更新</dt>
              <dd>
                <time dateTime={note.editedAt}>{formatDate(note.editedAt)}</time>
              </dd>
            </>
          )}
          {note.syndicationUrls.length > 0 && (
            <>
              <dt>転載</dt>
              <dd>
                {note.syndicationUrls.map((url, index) => (
                  <span key={url}>
                    {index > 0 && '、'}
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-separator decoration-1 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      {syndicationNameOf(url)}
                    </a>
                  </span>
                ))}
              </dd>
            </>
          )}
          {note.tags.length > 0 && (
            <>
              <dt>タグ</dt>
              <dd>{note.tags.join('、')}</dd>
            </>
          )}
        </dl>
      </footer>
    </article>
  );
};
