'use client';

import { useEffect } from 'react';

/*
 * 画面の幅が境目をまたいで配置が変わるとき、カード・サイト名・ナビを前の位置から新しい位置へ動かして繋ぐ（#410）。
 * 2 列と 3 列は別の要素なので、行き先（リンク）か中身で同じカードを見分ける。画面の真ん中に見えていたカードが、
 * 変わった後も同じ高さに来るようにスクロールを合わせる。動きを減らす設定では、スクロールだけを合わせる
 */

/** 配置が変わる幅（layout.css と同じ） */
const EDGES = [744, 976];
const MOVING = '.top-field [data-top-card], .top-field [data-top-name], [data-top-side]';

type Box = { element: HTMLElement; rect: DOMRect };

const keyOf = (element: HTMLElement) =>
  element.dataset.topSide ?? element.getAttribute('href') ?? element.textContent ?? '';

const measure = () => {
  const boxes = new Map<string, Box>();
  document.querySelectorAll<HTMLElement>(MOVING).forEach((element) => {
    const rect = element.getBoundingClientRect();
    if (rect.width > 0) boxes.set(keyOf(element), { element, rect });
  });
  return boxes;
};
const isNear = ({ top, bottom }: DOMRect, height: number) =>
  bottom > -height / 2 && top < height * 1.5;

export const TopReflow = () => {
  useEffect(() => {
    let before = measure();
    let height = innerHeight;
    let frame = 0;
    let isHandled = false;
    let running: Animation[] = [];
    const remember = () => {
      frame = 0;
      before = measure();
      height = innerHeight;
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(remember);
    };
    const change = () => {
      // 一度に 2 つの境目をまたぐと 2 回呼ばれるので、こまごとに 1 回だけ扱う
      if (isHandled) return;
      isHandled = true;
      requestAnimationFrame(() => {
        isHandled = false;
      });
      // 動いている途中なら止め、動きの掛かっていない位置を測る
      running.forEach((animation) => animation.cancel());
      running = [];
      cancelAnimationFrame(frame);
      frame = 0;
      const old = before;
      const after = measure();
      const middle = ({ top, bottom }: DOMRect) => (top + bottom) / 2;
      const distance = ([, { rect }]: [string, Box]) => Math.abs(middle(rect) - height / 2);
      const anchor = [...old]
        .filter(([key, { element }]) => !element.dataset.topSide && after.has(key))
        .sort((a, b) => distance(a) - distance(b))[0];
      const moved = anchor && after.get(anchor[0]);
      if (moved && scrollY > 0) {
        const ratio = middle(anchor[1].rect) / height;
        scrollBy({ top: middle(moved.rect) - ratio * innerHeight, behavior: 'instant' });
      }
      const now = measure();
      before = now;
      height = innerHeight;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      now.forEach(({ element, rect }, key) => {
        const from = old.get(key)?.rect;
        if (!from || !(isNear(from, innerHeight) || isNear(rect, innerHeight))) return;
        // zoom の掛かった組の中では、移動の長さも倍率だけ縮むので戻す
        const zoom = element.currentCSSZoom ?? 1;
        const x = (from.left - rect.left) / zoom;
        const y = (from.top - rect.top) / zoom;
        running.push(
          element.animate(
            [
              {
                transformOrigin: '0 0',
                transform: `translate(${x}px, ${y}px) scale(${from.width / rect.width}, ${from.height / rect.height})`,
              },
              { transformOrigin: '0 0', transform: 'none' },
            ],
            { duration: 600, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
          ),
        );
      });
    };
    const queries = EDGES.map((width) => matchMedia(`(min-width: ${width}px)`));
    queries.forEach((query) => query.addEventListener('change', change));
    addEventListener('resize', request);
    addEventListener('scroll', request, { passive: true });
    addEventListener('load', request);
    return () => {
      queries.forEach((query) => query.removeEventListener('change', change));
      removeEventListener('resize', request);
      removeEventListener('scroll', request);
      removeEventListener('load', request);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
};
