'use client';

import { useEffect, useRef } from 'react';
import { TOUCH_HOLE } from '@/app/_touch-focus';
import '@/app/_top/unfocus.css';
import '@/app/_touch-glass.css';
import {
  DEG_PER_PX,
  EDGE_BAND,
  EDGE_BLUR,
  SIDE_WIDTH,
  TOP_CORNER,
  blurAt,
  lensAt,
  lensOverName,
  lensShape,
  nameLeft,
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
/** サイト名の 1 行の高さ（px） */
const NAME_LINE = 18;
/** 一番上にいるときの、サイト名の上の余白（px）。layout.css の --top-name-y を、サイト名の列の余白として読む */
const nameTop = () => {
  const column = document.querySelector('[data-top-side="name"]')?.parentElement;
  return column ? parseFloat(getComputedStyle(column).paddingTop) : 0;
};

/** 画面の大きさが変わってから、ぼけの形を移し終えるまで（ms）。unfocus.css の 0.3 秒に余裕を足した */
const RESIZE_SETTLE = 350;

/** 履歴の「戻る」で開いたか。詳細ページから戻る動きと重なるので、このときは開いたときの動きを出さない */
const isBack = () =>
  performance
    .getEntriesByType('navigation')
    .some((entry) => (entry as PerformanceNavigationTiming).type === 'back_forward');

/** ぼけ（px）を、上端・下端の係数（`--blur-k`）と、開いたときの出方（`--unfocus-in`）を掛けた backdrop-filter の値にする */
const filterFor = (px: number) =>
  px < 0.05 ? 'none' : `blur(calc(${px.toFixed(2)}px * var(--blur-k, 1) * var(--unfocus-in, 1)))`;

/** 膜の形に、ぼけを残す範囲（`within`）と、触れたものの所に開ける穴（`hole`）を重ねる。すべてに入る所だけがぼける */
const maskOf = (mask: string, within?: string, hole?: string) => {
  const cuts = hole ? [mask, hole] : [mask];
  return within
    ? {
        maskImage: [...cuts, within].join(', '),
        maskComposite: [...cuts.map(() => 'intersect'), 'add'].join(', '),
      }
    : { maskImage: cuts.join(', '), maskComposite: hole && 'intersect' };
};

/**
 * `within` は、ぼけを残す範囲のマスク（mask-image の値）。渡さなければ画面全体。`touch` を渡すと、触れたものの所に
 * 穴を開けてピントを合わせる（_touch-focus.ts）。値は、`within` がぼけを残す所を表す。穴の指定を読めないブラウザでは
 * 膜の切り抜きごと無効になりうる（#548）ので、触れたときの返事を持たないトップには渡さない
 */
export const TopUnfocus = ({
  within,
  touch,
}: { within?: string; touch?: 'everywhere' | 'sides' | 'edges' } = {}) => {
  const hole = touch && TOUCH_HOLE;
  const layer = useRef<HTMLDivElement>(null);
  /** 視線の中心から、画面のいちばん遠い角までの角度（度）。これより外の輪は画面に届かないので描かない */
  const reach = useRef(Infinity);
  const repaintRings = useRef(() => {});

  // レンズの中心とぼけの係数を、スクロールの位置に合わせて動かす
  useEffect(() => {
    let frame = 0;
    let last = '';
    let size = '';
    let settling: ReturnType<typeof setTimeout> | undefined;
    const place = () => {
      frame = 0;
      // 回転の直後の iOS の Safari は、innerWidth に変わる前の値を返すことがあるので、並べ終わった幅を使う
      const [w, h] = [document.documentElement.clientWidth, innerHeight];
      const { y, k, nearTop, nearBottom } = lensAt(
        scrollY,
        h,
        document.documentElement.scrollHeight,
      );
      const isNarrow = w < SIDE_WIDTH;
      const nameY = isNarrow && nearTop > 0 ? nameTop() : 0;
      // 値が変わらない間は書き換えない。書き換えるたびに、膜のぼかしをすべて描き直すため
      const value = `${w} ${h} ${nameY} ${Math.round(y)} ${k.toFixed(2)} ${nearTop.toFixed(2)} ${nearBottom.toFixed(2)}`;
      if (value === last) return;
      last = value;
      const root = layer.current;
      if (!root) return;
      // 最初に置いたときは移さず、大きさが変わったときだけ、前の形から移す
      const nextSize = `${w} ${h}`;
      if (size !== '' && size !== nextSize) {
        root.dataset.resized = '';
        clearTimeout(settling);
        settling = setTimeout(() => delete root.dataset.resized, RESIZE_SETTLE);
      }
      size = nextSize;
      const shape = lensShape(w, h);
      // サイト名が左上に来る幅では、上端でレンズの縁をサイト名に合わせ、レンズの外のぼけは弱めない
      const lens = isNarrow
        ? lensOverName(shape, { x: nameLeft(w), y: nameY + NAME_LINE }, nearTop, w, h)
        : { ry: shape.ry, y: y + shape.shift };
      // 狭い幅では、上端でも視線の中心は画面の真ん中に置く。下端では、広い幅と同じく中心を下へ寄せる
      const centerY = isNarrow ? Math.max(y, h / 2) : y;
      const lensY = isNarrow ? lens.y + centerY - h / 2 : lens.y;
      const set = (name: string, px: number) => root.style.setProperty(name, `${px.toFixed(1)}px`);
      set('--view-h', h);
      set('--lens-y', centerY);
      set('--lens-cy', lensY);
      set('--lens-rx', shape.rx);
      set('--lens-ry', lens.ry);
      set('--lens-shift', shape.shift);
      set('--lens-blur', shape.blur);
      set('--lens-edge', shape.edge);
      const corner = Math.hypot(w / 2, Math.max(centerY, root.offsetHeight - centerY)) * DEG_PER_PX;
      if (corner !== reach.current) {
        reach.current = corner;
        repaintRings.current();
      }
      root.style.setProperty('--blur-k', k.toFixed(2));
      root.style.setProperty('--lens-k', (isNarrow && nearTop > nearBottom ? 1 : k).toFixed(2));
      // 縁のぼけ：中ほど（0）では描かない
      root.querySelectorAll<HTMLElement>('[data-edge]').forEach((band) => {
        const near = band.dataset.edge === 'top' ? (isNarrow ? 0 : nearTop) : nearBottom;
        band.style.display = near > 0.01 ? '' : 'none';
        band.style.backdropFilter = `blur(calc(${(EDGE_BLUR * near).toFixed(2)}px * var(--unfocus-in, 1)))`;
      });
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    // 画面の大きさが resize の知らせより後に落ち着くことがあるので、膜と見えている範囲の大きさも見る
    const observer = new ResizeObserver(request);
    if (layer.current) observer.observe(layer.current);
    visualViewport?.addEventListener('resize', request);
    return () => {
      removeEventListener('scroll', request);
      removeEventListener('resize', request);
      observer.disconnect();
      visualViewport?.removeEventListener('resize', request);
      clearTimeout(settling);
      cancelAnimationFrame(frame);
    };
  }, []);

  // 輪ごとのぼけ。止まっているときの周辺のぼけは動きではないので、動きを減らす設定でも出す。流れによるぼけは、
  // 動きを減らす設定では出さない
  useEffect(() => {
    const elements = [...(layer.current?.querySelectorAll<HTMLElement>('[data-ring]') ?? [])];
    let m = 1;
    const apply = (loss: number) =>
      elements.forEach((element, i) => {
        const filter = rings[i].from > reach.current ? 'none' : filterFor(blurAt(rings[i].e, loss));
        element.style.backdropFilter = filter;
        // ぼけない輪は描かない。マスクの付いた層が残るだけでも描き直しの手間がかかるため
        element.style.display = filter === 'none' ? 'none' : '';
      });
    apply(m);
    repaintRings.current = () => apply(m);
    // 輪もレンズも置き終えたので、ぼけを出し始める
    if (layer.current) layer.current.dataset.ready = isBack() ? 'now' : 'eased';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let lastY = scrollY;
    let lastT = performance.now();
    let speed = 0;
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
    // 高さは、ブラウザのバーが縮んだときの画面の高さ（lvh）にする。iOS の Safari でバーが縮んだとき、広がった下の端に
    // 膜の無い帯が出ないようにするため
    <div
      ref={layer}
      aria-hidden
      data-touchable={touch}
      className="top-unfocus pointer-events-none fixed inset-x-0 top-0 h-lvh"
    >
      {rings.map(({ mask }) => (
        <div key={mask} data-ring className="absolute inset-0" style={maskOf(mask, within, hole)} />
      ))}
      {/* 最上段は右上の角の楕円、最下段は下の縁の帯 */}
      {(['top', 'bottom'] as const).map((edge) => (
        <div
          key={edge}
          data-edge={edge}
          className="absolute inset-x-0 top-0 h-[var(--view-h,100%)]"
          style={{
            display: 'none',
            ...maskOf(
              edge === 'top'
                ? TOP_CORNER
                : `linear-gradient(to top, #000 0, transparent ${EDGE_BAND}px)`,
              within,
              hole,
            ),
          }}
        />
      ))}
      {/* 眼鏡のレンズの外：レンズの楕円（大きさとずれは lensShape）の外を、矯正されない視界としてぼかす */}
      <div
        className="absolute inset-0"
        style={{
          backdropFilter:
            'blur(calc(var(--lens-blur, 0px) * var(--lens-k, 1) * var(--unfocus-in, 1)))',
          ...maskOf(
            'radial-gradient(var(--lens-rx) var(--lens-ry) at calc(50% + var(--lens-shift, 0px)) var(--lens-cy), transparent calc(100% - var(--lens-edge, 0px)), #000 100%)',
            within,
            hole,
          ),
        }}
      />
    </div>
  );
};
