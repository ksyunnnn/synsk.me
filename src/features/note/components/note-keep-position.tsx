'use client';

import { useLayoutEffect, useRef } from 'react';

/**
 * 編集の画面で操作を送った後も、書いていた位置を保つ（#575）。
 *
 * 送信に成功すると Server Action が同じ画面へ移すので、ページは先頭へ戻り、保存では新しい版の入力に
 * 置き直される。送る前に、送ったフォームの区画の位置と、本文の欄の送った量・カーソル・高さを控え、
 * 描き直した後に戻す。区画の位置で合わせるのは、上に知らせや状態の文が増えても、見ていた所を
 * 動かさないため。誤りがあるときは、誤りの項目へ移るフォーカスを優先して戻さない
 */

/** 位置を保つ要素に付ける属性。値は要素の名前 */
export const KEEPS_SCROLL_ATTRIBUTE = 'data-keeps-scroll';

type Inner = { scrollTop: number; height: string; selection?: [number, number] };
type Snapshot = {
  path: string;
  takenAt: number;
  /** 送ったフォームの区画。後ろから数えた順番で、前に知らせが増えても変わらない */
  indexFromEnd: number;
  top: number;
  inner: Map<string, Inner>;
};

/** 応答を待つ時間の上限。過ぎた控えは使わない */
const TTL_MS = 30_000;
/** ルーターがページを先頭へ送るのは描き直しの後なので、この間は戻し続ける */
const SETTLE_MS = 400;

let snapshot: Snapshot | null = null;

const KEEP_EVENT = 'note:keep-position';

/** フォームを送らずに画面を移る操作の前に呼び、`element` の区画の位置を保つ */
export const keepPositionFrom = (element: HTMLElement) =>
  element.dispatchEvent(new Event(KEEP_EVENT, { bubbles: true }));

const keptElements = (main: HTMLElement) =>
  Array.from(main.querySelectorAll<HTMLElement>(`[${KEEPS_SCROLL_ATTRIBUTE}]`), (element) => ({
    name: element.getAttribute(KEEPS_SCROLL_ATTRIBUTE) ?? '',
    element,
  }));

/** `renderId` は、サーバーが描くたびに変わる値。画面の中の最後に置く */
export const NoteKeepPosition = ({ renderId }: { renderId: string }) => {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const take = (event: Event) => {
      const main = ref.current?.closest('main');
      if (!main || !(event.target instanceof Element)) return;
      const sections = Array.from(main.children);
      const index = sections.findIndex((section) => section.contains(event.target as Element));
      if (index === -1) return;
      snapshot = {
        path: window.location.pathname,
        takenAt: Date.now(),
        indexFromEnd: sections.length - index,
        top: sections[index].getBoundingClientRect().top,
        inner: new Map(
          keptElements(main).map(({ name, element }) => [
            name,
            {
              scrollTop: element.scrollTop,
              height: element.style.height,
              ...(element instanceof HTMLTextAreaElement && {
                selection: [element.selectionStart, element.selectionEnd] as [number, number],
              }),
            },
          ]),
        ),
      };
    };
    document.addEventListener('submit', take, true);
    document.addEventListener(KEEP_EVENT, take);
    return () => {
      document.removeEventListener('submit', take, true);
      document.removeEventListener(KEEP_EVENT, take);
    };
  }, []);

  useLayoutEffect(() => {
    const kept = snapshot;
    const main = ref.current?.closest('main');
    if (!kept || !main) return;
    snapshot = null;
    if (kept.path !== window.location.pathname || Date.now() - kept.takenAt > TTL_MS) return;
    if (main.querySelector('[aria-invalid="true"], [role="alert"]')) return;

    for (const { name, element } of keptElements(main)) {
      const inner = kept.inner.get(name);
      if (!inner) continue;
      element.style.height = inner.height;
      if (element instanceof HTMLTextAreaElement && inner.selection)
        element.setSelectionRange(...inner.selection);
      element.scrollTop = inner.scrollTop;
    }
    const align = () => {
      const section = main.children[main.children.length - kept.indexFromEnd];
      if (section) window.scrollBy(0, section.getBoundingClientRect().top - kept.top);
    };
    const startedAt = performance.now();
    let frame = 0;
    const stop = () => cancelAnimationFrame(frame);
    const keep = () => {
      align();
      if (performance.now() - startedAt < SETTLE_MS) frame = requestAnimationFrame(keep);
    };
    keep();
    // 利用者が動かし始めたら、すぐに手を離す
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    for (const name of events) window.addEventListener(name, stop, { passive: true });
    return () => {
      stop();
      for (const name of events) window.removeEventListener(name, stop);
    };
  }, [renderId]);

  return <span ref={ref} hidden />;
};
