'use client';

import { useEffect, useRef } from 'react';
import {
  DEG_PER_PX,
  EDGE_BAND,
  EDGE_BLUR,
  LENS_EDGE,
  TOP_CORNER,
  UNCORRECTED_BLUR,
  blurAt,
  lensAt,
  rings,
  slipLoss,
} from '@/app/_top/unfocus-model';

/*
 * トップの視界のぼけ（unfocus）。計算と根拠は unfocus-model.ts にある。画面に固定した透明な膜を、中心からの
 * 角度で輪に分け、輪ごとに後ろをぼかす（backdrop-filter）。膜は視界の層の上、左右の文字の下に置く
 */

/** 速さのならし。スクロールの位置は 1 こまおきにしか変わらないことがあるため */
const SPEED_DECAY = 0.85;
/** 1 こまで、流れによる見え方の落ちを目標へ寄せる割合。止まってから約 0.7 秒で戻る */
const EASE = 0.2;
/** 1 こまでこれより大きく動いたら、位置の復元などの飛びとみなす（px） */
const JUMP = 200;

/** ぼけ（px）を、上端・下端の係数（`--blur-k`）を掛けた backdrop-filter の値にする */
const filterFor = (px: number) => (px < 0.05 ? 'none' : `blur(calc(${px.toFixed(2)}px * var(--blur-k, 1)))`);

export const TopUnfocus = () => {
  const layer = useRef<HTMLDivElement>(null);

  // レンズの中心とぼけの係数を、スクロールの位置に合わせて動かす
  useEffect(() => {
    let frame = 0;
    let last = '';
    const place = () => {
      frame = 0;
      const { y, k, nearTop, nearBottom } = lensAt(scrollY, innerHeight, document.documentElement.scrollHeight);
      // 値が変わらない間は書き換えない。書き換えるたびに、膜のぼかしをすべて描き直すため
      const value = `${Math.round(y)} ${k.toFixed(2)} ${nearTop.toFixed(2)} ${nearBottom.toFixed(2)}`;
      if (value === last) return;
      last = value;
      const root = layer.current;
      if (!root) return;
      root.style.setProperty('--lens-y', `${Math.round(y)}px`);
      root.style.setProperty('--blur-k', k.toFixed(2));
      // 縁のぼけ：中ほど（0）では描かない
      root.querySelectorAll<HTMLElement>('[data-edge]').forEach((band) => {
        const near = band.dataset.edge === 'top' ? nearTop : nearBottom;
        band.style.display = near > 0.01 ? '' : 'none';
        band.style.backdropFilter = `blur(${(EDGE_BLUR * near).toFixed(2)}px)`;
      });
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    return () => {
      removeEventListener('scroll', request);
      removeEventListener('resize', request);
      cancelAnimationFrame(frame);
    };
  }, []);

  // 輪ごとのぼけ。止まっているときの周辺のぼけは動きではないので、動きを減らす設定でも出す。流れによるぼけは、
  // 動きを減らす設定では出さない
  useEffect(() => {
    const elements = [...(layer.current?.querySelectorAll<HTMLElement>('[data-ring]') ?? [])];
    const apply = (m: number) =>
      elements.forEach((element, i) => {
        const filter = filterFor(blurAt(rings[i].e, m));
        element.style.backdropFilter = filter;
        // ぼけない輪は描かない。マスクの付いた層が残るだけでも描き直しの手間がかかるため
        element.style.display = filter === 'none' ? 'none' : '';
      });
    apply(1);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let lastY = scrollY;
    let lastT = performance.now();
    let speed = 0;
    let m = 1;
    let frame = 0;
    const tick = (now: number) => {
      const dy = Math.abs(scrollY - lastY);
      // 止まった後の最初のこまは、スクロールの知らせからの時間が短く測られるので、1 こま分（16ms）を下限にする
      const dt = Math.max(now - lastT, 16);
      lastY = scrollY;
      lastT = now;
      speed = dy > JUMP ? 0 : Math.max(dy / dt, speed * SPEED_DECAY);
      const target = slipLoss(speed * 1000 * DEG_PER_PX);
      m += (target - m) * EASE;
      if (m - 1 < 0.01 && target - 1 < 0.01) {
        m = 1;
        speed = 0;
        apply(1);
        frame = 0;
        return;
      }
      apply(m);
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
    };
  }, []);

  return (
    <div ref={layer} aria-hidden className="pointer-events-none fixed inset-0">
      {rings.map(({ mask }) => (
        <div key={mask} data-ring className="absolute inset-0" style={{ maskImage: mask }} />
      ))}
      {/* 最上段は右上の角の楕円、最下段は下の縁の帯 */}
      {(['top', 'bottom'] as const).map((edge) => (
        <div
          key={edge}
          data-edge={edge}
          className="absolute inset-0"
          style={{
            display: 'none',
            maskImage: edge === 'top' ? TOP_CORNER : `linear-gradient(to top, #000 0, transparent ${EDGE_BAND}px)`,
          }}
        />
      ))}
      {/* 眼鏡のレンズの外：画面の幅と高さの楕円（中心はレンズの中心）の外を、矯正されない視界としてぼかす */}
      <div
        className="absolute inset-0"
        style={{
          backdropFilter: filterFor(UNCORRECTED_BLUR),
          maskImage: `radial-gradient(50% 50% at 50% var(--lens-y, 50%), transparent calc(100% - ${LENS_EDGE}px), #000 100%)`,
        }}
      />
    </div>
  );
};
