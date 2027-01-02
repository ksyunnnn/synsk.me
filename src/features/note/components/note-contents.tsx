'use client';

import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { jumpTo } from '@/features/note/components/note-jump';
import type { MarkdownHeading } from '@/shared/domain/markdown';

/** 画面の上からこの割合の高さを過ぎた見出しを、読んでいる節とみなす */
const READING_LINE = 0.3;

/**
 * 広い画面で、記事の終わりに上へ去る目次がくぐるサイト名（src/app/_site-nav.tsx）の、上の端と下の端。画面の上からの
 * 高さ（px）。サイト名は、そのときここに留まっている
 */
const SITE_NAME = { top: 240, bottom: 258 };
/** 項目の文字がこの距離（px）まで近づいたら、ピントを外し始める */
const UNFOCUS_APPROACH = 14;

/** サイト名のまわりだけ、視界のピントを外す。項目は消さず、後ろを抜けたらはっきりさせる */
const unfocusAroundSiteName = (nav: HTMLElement) => {
  for (const item of nav.querySelectorAll('li')) {
    const { top, bottom } = item.getBoundingClientRect();
    // 6px は、項目の上下の余白（LINK の py）
    const gap = Math.max(top + 6 - SITE_NAME.bottom, SITE_NAME.top - (bottom - 6));
    const amount = Math.min(Math.max(1 - gap / UNFOCUS_APPROACH, 0), 1);
    item.style.filter = amount > 0 ? `blur(${4 * amount}px)` : '';
    item.style.opacity = amount > 0 ? `${1 - 0.8 * amount}` : '';
  }
};

/** 切れた項目に印を付ける。切れ方は note-body.css の note-rail */
const markCut = (nav: HTMLElement) => {
  for (const link of nav.querySelectorAll('a')) {
    link.toggleAttribute('data-cut', link.scrollWidth > link.clientWidth);
  }
};

const LINK =
  'block py-[6px] hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/**
 * 目次。広い画面では本文の左の余白に留まり、狭い画面では題の下から上の端に留まる 1 行に畳む。
 * 置いた箱（本文の列）は `relative` にする。左の余白は訪問者のページ（`.detail-page`）にだけあるので、管理画面の
 * 見た目の確認では、広い画面でも 1 行に畳む
 */
export const NoteContents = ({ headings }: { headings: MarkdownHeading[] }) => {
  const details = useRef<HTMLDetailsElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const railNav = useRef<HTMLElement>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * READING_LINE;
      const passed = headings.filter(({ id }) => {
        const element = document.getElementById(id);
        return element !== null && element.getBoundingClientRect().top <= line;
      });
      setCurrentId(passed.at(-1)?.id ?? null);
      if (railNav.current?.offsetParent) {
        unfocusAroundSiteName(railNav.current);
        markCut(railNav.current);
      }
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [headings]);

  // 今の節は太字になり、幅が変わる
  useEffect(() => {
    if (railNav.current) markCut(railNav.current);
  }, [currentId]);

  // 目次の始まる高さを、サイト名（src/app/_site-nav.tsx）に伝える。画面の大きさか上の中身が変わったら測り直す
  useEffect(() => {
    const element = rail.current;
    const page = element?.closest<HTMLElement>('.detail-page');
    if (!element || !page) return;
    const observer = new ResizeObserver(() => {
      const top = element.getBoundingClientRect().top - page.getBoundingClientRect().top;
      if (element.offsetParent) page.style.setProperty('--contents-top', `${top}px`);
    });
    observer.observe(page);
    const header = element.closest('article')?.querySelector(':scope > header');
    if (header) observer.observe(header);
    return () => {
      observer.disconnect();
      page.style.removeProperty('--contents-top');
    };
  }, []);

  const jump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const heading = document.getElementById(id);
    const close = () => details.current?.removeAttribute('open');
    if (!heading || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      close();
      return;
    }
    event.preventDefault();
    const link = event.currentTarget;
    const isFolded = details.current?.contains(link) ?? false;
    void jumpTo({
      heading,
      leaving: isFolded ? [...(link.closest('ol')?.querySelectorAll('a') ?? [])] : [],
      onSwap: () => {
        flushSync(() => setCurrentId(id));
        close();
      },
    });
  };

  const top = Math.min(...headings.map(({ depth }) => depth));
  const current = headings.find(({ id }) => id === currentId);
  const list = (
    <ol>
      {headings.map(({ id, depth, text }) => (
        <li key={id} className={depth > Math.max(top, 2) ? 'pl-[1em]' : undefined}>
          <a
            href={`#${id}`}
            data-text={text}
            aria-current={id === currentId ? 'location' : undefined}
            onClick={(event) => jump(event, id)}
            className={`${LINK} ${id === currentId ? 'font-semibold text-text' : 'text-text-secondary'}`}
          >
            <span>{text}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      {/* 広い画面では、左の余白の「現在地の列」で、サイト名とパンくず（src/app/_site-nav.tsx）の下に置く。
          上がってサイト名に着いたら、一緒に押し上げて止まる。
          左端をサイト名に揃える。
          1096px より狭いと、176px の幅が本文の列にぶつかるので、項目を折り返さずに切る（note-body.css の note-rail） */}
      <div
        ref={rail}
        className="pointer-events-none absolute inset-y-0 right-full hidden w-[calc((100vw-100%)/2-var(--top-edge))] lg:[.detail-page_&]:block"
      >
        <nav
          ref={railNav}
          aria-label="目次"
          className="pointer-events-auto sticky top-[292px] max-h-[calc(100svh-340px)] w-[min(176px,100%-24px)] overflow-y-auto text-label-sm note-rail"
        >
          {list}
        </nav>
      </div>
      <details
        ref={details}
        className="sticky top-0 z-10 mb-stack-md bg-surface text-body-sm [.detail-page_&]:-mx-margin [.detail-page_&]:px-margin lg:[.detail-page_&]:hidden"
      >
        <summary className="flex min-h-11 cursor-pointer items-center gap-[1em] text-text-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
          <span className="shrink-0">目次</span>
          {current && <span className="truncate text-text">{current.text}</span>}
        </summary>
        <nav aria-label="目次" className="max-h-[60svh] overflow-y-auto pb-inset">
          {list}
        </nav>
      </details>
    </>
  );
};
