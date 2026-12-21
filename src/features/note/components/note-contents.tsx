'use client';

import { type MouseEvent, useEffect, useRef, useState } from 'react';
import type { MarkdownHeading } from '@/shared/domain/markdown';

/** 画面の上からこの割合の高さを過ぎた見出しを、読んでいる節とみなす */
const READING_LINE = 0.3;

/** 移る文字の view-transition-name。note-body.css と揃える */
const JUMP_NAME = 'note-jump';

const LINK =
  'block py-[6px] hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** 動きを減らす設定と、View Transitions の無いブラウザでは、リンクのまま一瞬で移る */
const canAnimateJump = () =>
  'startViewTransition' in document &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 動いている途中の移動を片付ける関数。続けて押されたら、前の移動を片付けてから始める */
let settle: (() => void) | null = null;

/** 押した項目の文字を、着いた節の見出しの位置まで移す（note-body.css の note-jump） */
const animateJump = (label: HTMLElement, heading: HTMLElement, close: () => void) => {
  settle?.();
  const root = document.documentElement;
  const clean = () => {
    if (settle !== clean) return;
    settle = null;
    label.style.viewTransitionName = '';
    heading.style.viewTransitionName = '';
    heading.style.width = '';
    delete root.dataset.noteJump;
  };
  settle = clean;
  root.dataset.noteJump = '';
  label.style.viewTransitionName = JUMP_NAME;
  const transition = document.startViewTransition(() => {
    close();
    if (window.location.hash !== `#${heading.id}`) window.location.hash = heading.id;
    heading.scrollIntoView();
    if (settle !== clean) return;
    label.style.viewTransitionName = '';
    heading.style.viewTransitionName = JUMP_NAME;
    // 文字の幅に合わせ、項目の文字が見出しの大きさまで育つようにする
    heading.style.width = 'fit-content';
  });
  // 次の移動に押し出されると ready は失敗する。移動そのものは済んでいる
  transition.ready.catch(() => {});
  void transition.finished.finally(clean);
};

/**
 * 目次。広い画面では本文の左の余白に留まり、狭い画面では題の下から上の端に留まる 1 行に畳む。
 * 置いた箱（本文の列）は `relative` にする。左の余白は訪問者のページ（`.vt-page`）にだけあるので、管理画面の
 * 見た目の確認では、広い画面でも 1 行に畳む
 */
export const NoteContents = ({ headings }: { headings: MarkdownHeading[] }) => {
  const details = useRef<HTMLDetailsElement>(null);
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
    const close = () => details.current?.removeAttribute('open');
    const label = event.currentTarget.querySelector('span');
    const heading = document.getElementById(id);
    if (label && heading && canAnimateJump()) {
      event.preventDefault();
      animateJump(label, heading, close);
    } else {
      close();
    }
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
            <span className="inline-block">{text}</span>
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
          {current && <span className="truncate text-text">{current.text}</span>}
        </summary>
        <nav aria-label="目次" className="max-h-[60svh] overflow-y-auto pb-inset">
          {list}
        </nav>
      </details>
    </>
  );
};
