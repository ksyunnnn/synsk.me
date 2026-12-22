import type { ReactNode } from 'react';
import type { AdjacentNotes } from '@/features/note/domain/note';
import { NoteClap } from '@/features/note/components/note-clap';
import { NoteShare } from '@/features/note/components/note-share';
import { BackToTopLink } from '@/shared/components/back-to-top-link';
import { AUTHOR_INTRODUCTION, SITE_INTRODUCTION } from '@/shared/domain/site';
import { routes } from '@/shared/routes';

const LINK =
  'underline decoration-separator decoration-1 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/**
 * note を読み終えた後に置くもの。この記事のこと（本文の後の日付などと、反応）、書き手、次に読むもの、サイトの紹介に分かれる。
 * 話が変わる所は大きく空け、同じ話の中は寄せる
 */
export const NoteAfterword = ({
  slug,
  title,
  url,
  clapCount,
  adjacent,
  others,
}: {
  slug: string;
  title: string;
  /** 共有に使う絶対 URL */
  url: string;
  clapCount: number;
  adjacent: AdjacentNotes;
  /** サイトのほかの中身の一覧。ほかの機能の部品なので、app の層が渡す */
  others: ReactNode;
}) => {
  const neighbors = [
    { label: '前の note', note: adjacent.previous },
    { label: '次の note', note: adjacent.next },
  ];
  return (
    <>
      <div className="mt-[48px] flex items-start justify-between gap-x-stack-md">
        <NoteClap slug={slug} initialCount={clapCount} />
        <NoteShare title={title} url={url} />
      </div>

      <section aria-label="書き手の紹介" className="mt-stack-lg flex items-center gap-stack-md">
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
        </div>
      </section>

      <nav
        aria-label="前後の note"
        className="mt-stack-lg grid gap-stack-md min-[744px]:grid-cols-2"
      >
        {neighbors.map(
          ({ label, note }) =>
            note && (
              <a
                key={label}
                href={routes.note(note.slug)}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
              >
                <span className="block text-label-sm text-text-secondary">{label}</span>
                <span className="mt-[4px] block text-headline-sm [text-wrap:balance] [word-break:auto-phrase] decoration-separator decoration-1 underline-offset-4 group-hover:underline">
                  {note.title}
                </span>
              </a>
            ),
        )}
      </nav>

      <div className="mt-[64px]">{others}</div>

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
