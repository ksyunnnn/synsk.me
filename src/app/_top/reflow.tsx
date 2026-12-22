'use client';

import { useEffect } from 'react';

/*
 * 画面の幅が境目をまたいで配置が変わるとき、カード・サイト名・ナビを前の位置から新しい位置へ動かして繋ぐ（#410）。
 * 2 列と 3 列は別の要素なので、行き先（リンク）か中身で同じカードを見分ける。画面の真ん中に見えていたカードが、
 * 変わった後も同じ高さに来るようにスクロールを合わせる。動きを減らす設定では、スクロールだけを合わせる。
 *
 * 位置はページの先頭からの値で覚える。スクロールしても変わらないので、測るのは開いたときと、幅かページの高さが
 * 変わったときだけで済む。スクロール中は、スクロールの量だけを控える
 */

/** 配置が変わる幅。design/DESIGN.md の spacing.md.breakpoint・spacing.lg.breakpoint の写し */
const EDGES = [744, 976];
const CARDS = '.top-field [data-top-card], .top-field [data-top-name]';
const SIDES = '[data-top-side]';
/** 動きの長さ（ms）。緩急とあわせて design/DESIGN.md の motion.reflow */
const DURATION = 300;

type Box = { left: number; top: number; width: number; height: number };
/** zoom は、要素に掛かっている倍率。動かす長さも倍率だけ縮むので、割り戻すのに使う */
type Placed = { element: HTMLElement; box: Box; zoom: number };

const keyOf = (element: HTMLElement) =>
  element.dataset.topSide ?? element.getAttribute('href') ?? element.textContent ?? '';

/** カードの、ページの先頭からの位置 */
const measureCards = () => {
  const cards = new Map<string, Placed>();
  document.querySelectorAll<HTMLElement>('.top-narrow, .top-wide').forEach((group) => {
    const groupWidth = group.getBoundingClientRect().width;
    if (groupWidth === 0) return;
    const zoom = parseFloat(getComputedStyle(group).zoom) || 1;
    // 倍率を掛ける前の長さで返すブラウザでは、画面の上の長さに直す。組の幅は、倍率を掛けると親の幅と同じになる
    const parentWidth = group.parentElement?.getBoundingClientRect().width ?? groupWidth;
    const isUnscaled = zoom < 1 && Math.abs(groupWidth * zoom - parentWidth) < 1;
    const scale = isUnscaled ? zoom : 1;
    group.querySelectorAll<HTMLElement>(CARDS).forEach((element) => {
      const rect = element.getBoundingClientRect();
      const box = {
        left: rect.left * scale,
        top: rect.top * scale + scrollY,
        width: rect.width * scale,
        height: rect.height * scale,
      };
      cards.set(keyOf(element), { element, box, zoom });
    });
  });
  return cards;
};

/** サイト名とナビの、画面の上での位置。rise は、サイト名が留まるまでに登る長さ */
const measureSides = () => {
  const sides = new Map<string, Placed & { rise: number }>();
  document.querySelectorAll<HTMLElement>(SIDES).forEach((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const stuck = parseFloat(getComputedStyle(element).top);
    const column = element.parentElement;
    const isFromTop = !Number.isNaN(stuck) && column !== null;
    const rise = isFromTop ? parseFloat(getComputedStyle(column).paddingTop) - stuck : 0;
    const box = { left, top: isFromTop ? stuck : top, width, height };
    sides.set(keyOf(element), { element, box, zoom: 1, rise: Math.max(rise, 0) });
  });
  return sides;
};

/** 並べ終わった画面の幅。回転の直後の iOS の Safari は、innerWidth に変わる前の値を返すことがある */
const viewportWidth = () => document.documentElement.clientWidth;

const measure = () => ({
  width: viewportWidth(),
  height: innerHeight,
  cards: measureCards(),
  sides: measureSides(),
});

export const TopReflow = () => {
  useEffect(() => {
    let before = measure();
    let scrolled = scrollY;
    let frame = 0;
    let running: Animation[] = [];
    /** 前に合わせたカード。ratio は画面の高さに対する割合。そこからスクロールしていなければ、次も同じカードに合わせる */
    let pinned: { key: string; ratio: number; scroll: number } | null = null;

    const remember = () => {
      frame = 0;
      // 動いている間は、途中の位置を測ってしまうので待つ
      if (running.length > 0) return;
      before = measure();
      scrolled = scrollY;
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(remember);
    };
    const onScroll = () => {
      // 幅が変わったときにブラウザが動かした分は、変わる前のスクロールの量として控えない
      if (viewportWidth() === before.width) scrolled = scrollY;
    };

    const change = () => {
      // 一度に 2 つの境目をまたぐと 2 回呼ばれるので、同じ幅では 1 回だけ扱う
      if (viewportWidth() === before.width) return;
      running.forEach((animation) => animation.cancel());
      running = [];
      const old = before;
      const oldScroll = scrolled;
      const now = measure();

      const middle = ({ box }: Placed) => box.top + box.height / 2;
      const distance = (card: Placed) => Math.abs(middle(card) - oldScroll - old.height / 2);
      const isUntouched = pinned !== null && Math.abs(pinned.scroll - oldScroll) < 2;
      if (!isUntouched) {
        const [nearest] = [...old.cards]
          .filter(([key]) => now.cards.has(key))
          .sort(([, a], [, b]) => distance(a) - distance(b));
        pinned = nearest && {
          key: nearest[0],
          ratio: (middle(nearest[1]) - oldScroll) / old.height,
          scroll: oldScroll,
        };
      }
      const target = pinned && now.cards.get(pinned.key);
      if (pinned && target && oldScroll > 0) {
        scrollTo({ top: middle(target) - pinned.ratio * now.height, behavior: 'instant' });
        pinned.scroll = scrollY;
      }
      before = now;
      scrolled = scrollY;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const isNear = (top: number, height: number) =>
        top + height > -now.height / 2 && top < now.height * 1.5;
      const move = ({ element, box, zoom }: Placed, from: Box, y: number) => {
        const x = (from.left - box.left) / zoom;
        const scale = `scale(${from.width / box.width}, ${from.height / box.height})`;
        running.push(
          element.animate(
            [
              {
                transformOrigin: '0 0',
                transform: `translate(${x}px, ${y / zoom}px) ${scale}`,
              },
              { transformOrigin: '0 0', transform: 'none' },
            ],
            { duration: DURATION, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
          ),
        );
      };
      now.cards.forEach((card, key) => {
        const from = old.cards.get(key)?.box;
        if (!from) return;
        const [oldTop, top] = [from.top - oldScroll, card.box.top - scrolled];
        if (isNear(oldTop, from.height) || isNear(top, card.box.height))
          move(card, from, oldTop - top);
      });
      now.sides.forEach((side, key) => {
        const from = old.sides.get(key);
        if (!from) return;
        const oldTop = from.box.top + Math.max(from.rise - oldScroll, 0);
        const top = side.box.top + Math.max(side.rise - scrolled, 0);
        move(side, from.box, oldTop - top);
      });
      const started = running;
      Promise.allSettled(started.map((animation) => animation.finished)).then(() => {
        // 途中で次の動きに替わっていたら、そちらに任せる
        if (running !== started) return;
        running = [];
        request();
      });
    };

    const queries = EDGES.map((width) => matchMedia(`(min-width: ${width}px)`));
    queries.forEach((query) => query.addEventListener('change', change));
    addEventListener('resize', request);
    addEventListener('scroll', onScroll, { passive: true });
    // 書体や画像が読み込まれて、ページの高さが変わったとき
    const observer = new ResizeObserver(request);
    document.querySelectorAll('.top-field').forEach((field) => observer.observe(field));
    return () => {
      queries.forEach((query) => query.removeEventListener('change', change));
      removeEventListener('resize', request);
      removeEventListener('scroll', onScroll);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
};
