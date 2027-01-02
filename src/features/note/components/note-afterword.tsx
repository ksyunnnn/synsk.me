import type { ReactNode } from 'react';
import type { AdjacentNotes } from '@/features/note/domain/note';
import { NoteClap } from '@/features/note/components/note-clap';
import { NoteShare } from '@/features/note/components/note-share';
import { AdjacentLinks } from '@/shared/components/adjacent-links';
import { AUTHOR_INTRODUCTION } from '@/shared/domain/site';
import { routes } from '@/shared/routes';

const LINK =
  'underline decoration-separator decoration-1 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/**
 * note を読み終えた後に置くもの。この記事のこと（本文の後の日付などと、反応）、書き手、次に読むものに分かれる。
 * 話が変わる所は大きく空け、同じ話の中は寄せる
 */
export const NoteAfterword = ({
  slug,
  title,
  url,
  glasses,
  adjacent,
  others,
  areReactionsInert = false,
}: {
  slug: string;
  title: string;
  /** 共有に使う絶対 URL */
  url: string;
  /** 拍手に返事をするメガネ。サイト共通の絵なので、app の層が渡す */
  glasses: ReactNode;
  adjacent: AdjacentNotes;
  /** サイトのほかの中身の一覧。ほかの機能の部品なので、app の層が渡す */
  others: ReactNode;
  /** 拍手と共有を押せなくするか。見た目の確認で、訪問者の拍手の数を変えないため */
  areReactionsInert?: boolean;
}) => {
  const linkOf = (item: { slug: string; title: string } | null) =>
    item && { href: routes.note(item.slug), title: item.title };
  return (
    <>
      <div
        inert={areReactionsInert}
        className="mt-[48px] flex items-start justify-between gap-x-stack-md"
      >
        <NoteClap slug={slug} glasses={glasses} />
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

      <AdjacentLinks
        noun=" note"
        previous={linkOf(adjacent.previous)}
        next={linkOf(adjacent.next)}
      />

      <div className="mt-[64px]">{others}</div>
    </>
  );
};
