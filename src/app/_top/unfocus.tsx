'use client';

import { useEffect } from 'react';

/** ぼけの上限（px）。提案 A の仮の値（#410） */
const MAX_BLUR = 3.4;
/*
 * 速さは「1 秒に何画面分動いたか」で測る。トップは 4 画面分ほど（1440×900 で 3574px）あり、5〜8 秒で
 * 見て回ると 1 秒に 0.5〜0.8 画面分になる。読みながら少し送る動きではぼかさず、見て回る速さで上限にする。
 * どちらも Claude が置いた仮の値（#410）
 */
/** これより遅いとぼかさない（画面/秒） */
const START_SPEED = 0.15;
/** この速さでぼけが上限になる（画面/秒） */
const FULL_SPEED = 0.6;
/** 1 こまで、今のぼけを目標へ寄せる割合。止まってからピントが戻る速さになる。Claude が置いた仮の値 */
const EASE = 0.2;
/** 測った速さを、1 こまごとにこの割合でならす。スクロールの位置は 1 こまおきにしか変わらないことがあり、
    そのままでは速さが 0 と大きな値を行き来するため。Claude が置いた仮の値 */
const SPEED_DECAY = 0.85;
/** 1 こまでこれより大きく動いたら、位置の復元などの飛びとみなし、ぼかさない */
const JUMP = 200;

/**
 * unfocus（design/DESIGN.md の Overview）。スクロールで動いている間は、視界の層（`.top-view`）の
 * ピントが外れ、立ち止まるとピントが合う。ぼけは動く速さに応じて深くなる。左右の文字は層の外にあり、
 * ぼけない（#410 の試し。宣言 https://github.com/ksyunnnn/synsk.me/issues/410#issuecomment-7728989750 ）
 */
export const TopUnfocus = () => {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const view = document.querySelector<HTMLElement>('.top-view');
    if (!view) return;

    let lastY = scrollY;
    let lastT = performance.now();
    let speed = 0;
    let blur = 0;
    let frame = 0;
    const tick = (now: number) => {
      const dy = Math.abs(scrollY - lastY);
      // 止まった後の最初のこまは、スクロールの知らせからの時間が短く測られるので、1 こま分（16ms）を下限にする
      const dt = Math.max(now - lastT, 16);
      lastY = scrollY;
      lastT = now;
      speed = dy > JUMP ? 0 : Math.max(dy / dt, speed * SPEED_DECAY);
      const screensPerSecond = (speed * 1000) / innerHeight;
      const target =
        MAX_BLUR * Math.min(Math.max((screensPerSecond - START_SPEED) / (FULL_SPEED - START_SPEED), 0), 1);
      blur += (target - blur) * EASE;
      if (blur < 0.05 && target < 0.05) {
        blur = 0;
        speed = 0;
        view.style.filter = '';
        frame = 0;
        return;
      }
      view.style.filter = `blur(${blur.toFixed(2)}px)`;
      frame = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      if (frame) return;
      lastT = performance.now();
      frame = requestAnimationFrame(tick);
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      view.style.filter = '';
    };
  }, []);

  return null;
};
