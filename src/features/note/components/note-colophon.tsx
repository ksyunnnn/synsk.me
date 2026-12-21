import { formatNoteDate, formatNoteDateTime } from '@/features/note/components/note-date';
import type { NotePreview } from '@/features/note/domain/note';
import { AUTHOR_INTRODUCTION } from '@/shared/domain/site';
import { routes } from '@/shared/routes';

const LINK =
  'underline decoration-separator decoration-1 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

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

/** 奥付：誰が、いつ、どこに書いたか。書き手の紹介と、公開・更新・転載・タグをひと組にする */
export const NoteColophon = ({ note }: { note: NotePreview }) => (
  <section aria-label="奥付" className="flex items-start gap-stack-md">
    {/* 白い地の線画を、乗算で地に刷る */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img
      src={AUTHOR_INTRODUCTION.imageSrc}
      alt=""
      width={112}
      height={112}
      className="shrink-0 mix-blend-multiply"
    />
    <div className="text-body-sm">
      <p>{AUTHOR_INTRODUCTION.name}</p>
      <p className="text-text-secondary">{AUTHOR_INTRODUCTION.text}</p>
      <ul className="mt-stack-sm flex gap-stack-md">
        {[...AUTHOR_INTRODUCTION.links, { label: 'RSS', href: routes.noteFeed }].map(
          ({ label, href }) => (
            <li key={label}>
              <a href={href} className={LINK}>
                {label}
              </a>
            </li>
          ),
        )}
      </ul>
      <dl className="mt-stack-md grid grid-cols-[auto_1fr] gap-x-stack-md gap-y-[6px] text-label-sm text-text-secondary">
        {note.publishedAt !== null && (
          <>
            <dt>公開</dt>
            <dd>
              <time dateTime={note.publishedAt}>{formatNoteDateTime(note.publishedAt)}</time>
            </dd>
          </>
        )}
        {note.editedAt !== null && (
          <>
            <dt>更新</dt>
            <dd>
              <time dateTime={note.editedAt}>{formatNoteDate(note.editedAt)}</time>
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
                  <a href={url} target="_blank" rel="noopener noreferrer" className={LINK}>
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
    </div>
  </section>
);
