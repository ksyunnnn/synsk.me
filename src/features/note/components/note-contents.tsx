'use client';

import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { jumpTo } from '@/features/note/components/note-jump';
import type { MarkdownHeading } from '@/shared/domain/markdown';

/** 画面の上からこの割合の高さを過ぎた見出しを、読んでいる節とみなす */
const READING_LINE = 0.3;

const LINK =
  'block py-[6px] hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/**
 * 目次。広い画面では本文の左の余白に留まり、狭い画面では題の下から上の端に留まる 1 行に畳む。
 * 置いた箱（本文の列）は `relative` にする。左の余白は訪問者のページ（`.vt-page`）にだけあるので、管理画面の
 * 見た目の確認では、広い画面でも 1 行に畳む
 */
export const NoteContents = ({ headings }: { headings: MarkdownHeading[] }) => {
  const details = useRef<HTMLDetailsElement>(null);
  /** 上に留まる目次の行の「今の節」 */
  const here = useRef<HTMLSpanElement>(null);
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
    // 試作の切り替え（#482）。`?jump=b` で B、ほかは A。選んだ後に消す
    const isB = new URLSearchParams(window.location.search).get('jump') === 'b';
    let from: DOMRect | null = null;
    void jumpTo({
      heading,
      leaving: isFolded
        ? [...(link.closest('ol')?.querySelectorAll('a') ?? [])].filter((a) => !isB || a !== link)
        : [],
      onSwap: () => {
        from = link.getBoundingClientRect();
        flushSync(() => setCurrentId(id));
        close();
      },
      // B：押した項目が、上に留まる目次の行の「今の節」の位置に収まる
      onArrive: () => {
        const to = here.current;
        if (!isB || !isFolded || !to || !from) return null;
        const rect = to.getBoundingClientRect();
        const x = from.left + parseFloat(getComputedStyle(link).paddingLeft) - rect.left;
        const y = from.top + from.height / 2 - (rect.top + rect.height / 2);
        return to.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
          duration: 340,
          easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
        });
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
            aria-current={id === currentId ? 'location' : undefined}
            onClick={(event) => jump(event, id)}
            className={`${LINK} ${id === currentId ? 'font-semibold text-text' : 'text-text-secondary'}`}
          >
            {text}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      {/* 広い画面では、左の余白の「現在地の列」で、サイト名とパンくず（detail-nav.tsx、380px に留まる）の下に置く。
          左端をサイト名に揃える */}
      <div className="pointer-events-none absolute inset-y-0 right-full hidden w-[calc((100vw-100%)/2-var(--top-edge))] min-[1280px]:[.vt-page_&]:block">
        <nav
          aria-label="目次"
          className="pointer-events-auto sticky top-[432px] max-h-[calc(100svh-480px)] w-[176px] overflow-y-auto text-label-sm"
        >
          {list}
        </nav>
      </div>
      <details
        ref={details}
        className="sticky top-0 z-10 mb-stack-md bg-surface text-body-sm [.vt-page_&]:-mx-margin [.vt-page_&]:px-margin min-[1280px]:[.vt-page_&]:hidden"
      >
        <summary className="flex min-h-11 cursor-pointer items-center gap-[1em] text-text-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
          <span className="shrink-0">目次</span>
          {current && (
            <span ref={here} className="truncate text-text">
              {current.text}
            </span>
          )}
        </summary>
        <nav aria-label="目次" className="max-h-[60svh] overflow-y-auto pb-inset">
          {list}
        </nav>
      </details>
    </>
  );
};
