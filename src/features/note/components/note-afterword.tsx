import type { ReactNode } from 'react';
import type { AdjacentNotes, VisitorNote } from '@/features/note/domain/note';
import { NoteClap } from '@/features/note/components/note-clap';
import { NoteColophon } from '@/features/note/components/note-colophon';
import { NoteShare } from '@/features/note/components/note-share';
import { BackToTopLink } from '@/shared/components/back-to-top-link';
import { SITE_INTRODUCTION } from '@/shared/domain/site';
import { routes } from '@/shared/routes';

/**
 * note を読み終えた後に置くもの。反応と共有、奥付、次に読むもの、サイトの紹介の 4 つに分ける。まとまりの間は大きく空け、
 * 中は詰めて、間の差だけで分かれて見えるようにする
 */
export const NoteAfterword = ({
  note,
  url,
  adjacent,
  others,
}: {
  note: VisitorNote;
  /** 共有に使う絶対 URL */
  url: string;
  adjacent: AdjacentNotes;
  /** サイトのほかの中身の一覧。ほかの機能の部品なので、app の層が渡す */
  others: ReactNode;
}) => {
  const neighbors = [
    { label: '前の note', neighbor: adjacent.previous },
    { label: '次の note', neighbor: adjacent.next },
  ];
  return (
    <>
      <div className="mt-stack-lg flex flex-wrap items-start justify-between gap-x-stack-md">
        <NoteClap slug={note.slug} initialCount={note.clapCount} />
        <NoteShare title={note.title} url={url} />
      </div>

      <div className="mt-stack-lg">
        <NoteColophon note={note} />
      </div>

      <nav
        aria-label="前後の note"
        className="mt-stack-lg grid gap-stack-md min-[744px]:grid-cols-2"
      >
        {neighbors.map(
          ({ label, neighbor }) =>
            neighbor && (
              <a
                key={label}
                href={routes.note(neighbor.slug)}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
              >
                <span className="block text-label-sm text-text-secondary">{label}</span>
                <span className="mt-[4px] block text-headline-sm [text-wrap:balance] [word-break:auto-phrase] decoration-separator decoration-1 underline-offset-4 group-hover:underline">
                  {neighbor.title}
                </span>
              </a>
            ),
        )}
      </nav>

      <div className="mt-[calc(2*var(--spacing-stack-md))]">{others}</div>

      <section aria-label="サイトの紹介" className="mt-stack-lg">
        <p className="font-site-name text-site-name text-text-secondary">synsk.me</p>
        <p className="mt-stack-sm text-headline-sm [text-wrap:pretty] [word-break:auto-phrase]">
          {SITE_INTRODUCTION.text}{' '}
          <a
            href={SITE_INTRODUCTION.call.href}
            className="whitespace-nowrap text-accent underline decoration-1 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {SITE_INTRODUCTION.call.label}
          </a>
        </p>
        <div className="mt-stack-md text-body-sm text-text-secondary">
          <BackToTopLink />
        </div>
      </section>
    </>
  );
};
