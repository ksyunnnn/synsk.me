'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { unevenMask } from '@/app/_site-footer-glass';
import { focusFilmsOn, isBlurredAt } from '@/app/_touch-focus';
import '@/app/_touch-glass.css';

/*
 * 触れたもの（マウスで指す・指で押す・キーボードで選ぶ）への返事（DESIGN.md の「触れている」）。後ろの地を、サイト名の
 * 後ろのガラス（_site-footer.tsx の UnevenGlass）と同じ形でぼかす。文字までぼけている所では、逆に視界の膜を開ける
 */

const PRESSABLE = 'a[href], button';
/** 自分の返事を持つもの。問い合わせのフォームは view-film.tsx が返す */
const OWN_REPLY = '[data-top-card], .pj-image-button, .note-clap, form *, dialog *';
/** むらの 1 枚の大きさ（px）。敷き詰めた継ぎ目が、長いリンクの中に出ないようにする */
const NOISE = { width: 900, height: 260 };
const LAYERS = [
  { blur: 0.6, noise: null },
  { blur: 2, noise: unevenMask(3, 5, -1.4, NOISE) },
  { blur: 6, noise: unevenMask(8, 6, -2.2, NOISE) },
];
/** リンクの外へはみ出す広さ（px）。サイト名のガラスと同じ */
const SPREAD = { x: 48, y: 34 };
/** 指を離してから、ぼけを残す長さ（ms）。短く押しても見えるようにする */
const TOUCH_LINGER = 450;
/** 消え終わるまで（ms）。_touch-glass.css の 0.5 秒に余裕を足した */
const LEAVE = 520;

type Patch = { left: number; top: number; width: number; height: number };
type Glass = { id: number; patches: Patch[]; isLeaving: boolean };

/** 折り返したリンクは、行ごとに分ける */
const patchesOf = (target: Element, layer: Element): Patch[] => {
  const origin = layer.getBoundingClientRect();
  return [...target.getClientRects()]
    .filter(({ width, height }) => width > 0 && height > 0)
    .map((rect) => ({
      left: rect.left - origin.left - SPREAD.x,
      top: rect.top - origin.top - SPREAD.y,
      width: rect.width + SPREAD.x * 2,
      height: rect.height + SPREAD.y * 2,
    }));
};

const pressableOf = (target: EventTarget | null) => {
  const found = target instanceof Element ? target.closest(PRESSABLE) : null;
  return found?.matches(OWN_REPLY) ? null : found;
};

const FADE = [
  `linear-gradient(to right, transparent, #000 ${SPREAD.x}px calc(100% - ${SPREAD.x}px), transparent)`,
  `linear-gradient(transparent, #000 ${SPREAD.y}px calc(100% - ${SPREAD.y}px), transparent)`,
];

const styleOf = (patch: Patch, blur: number, noise: string | null) =>
  ({
    ...patch,
    backdropFilter: `blur(${blur}px) brightness(1.025)`,
    maskImage: [...FADE, ...(noise ? [noise] : [])].join(', '),
  }) satisfies CSSProperties;

/**
 * TopGrain のすぐ後に置く。地の上、文字の下に重なるので、隣の行の文字はぼけない。置いた箱は `relative` にする。
 * トップには置かない
 */
export const TouchGlass = () => {
  const layerRef = useRef<HTMLDivElement>(null);
  const [glasses, setGlasses] = useState<Glass[]>([]);

  useEffect(() => {
    let hovered: Element | null = null;
    let pressed: Element | null = null;
    let current: Element | null = null;
    let sharpened: Element | null = null;
    let id = 0;
    let frame = 0;
    let linger = 0;
    const timers = new Set<number>();

    const update = () => {
      const active = document.activeElement;
      const focused = active?.matches(':focus-visible') ? pressableOf(active) : null;
      const next = pressed ?? hovered ?? focused;
      const layer = layerRef.current;
      if (next === current || !layer) return;
      current = next;
      id += 1;
      const isBlurred = next !== null && isBlurredAt(next);
      sharpened = isBlurred ? next : null;
      focusFilmsOn(sharpened);
      const entering = next &&
        !isBlurred && { id, patches: patchesOf(next, layer), isLeaving: false };
      setGlasses((shown) => [
        ...shown.map((glass) => ({ ...glass, isLeaving: true })),
        ...(entering ? [entering] : []),
      ]);
      const last = id;
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        setGlasses((shown) => shown.filter((glass) => !glass.isLeaving || glass.id >= last));
      }, LEAVE);
      timers.add(timer);
    };
    // 画面に留まるナビは、スクロールすると地の上を動くので、付いていく
    const follow = () => {
      if (frame || !current) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const layer = layerRef.current;
        if (!current || !layer) return;
        if (sharpened) return focusFilmsOn(sharpened, true);
        const patches = patchesOf(current, layer);
        setGlasses((shown) =>
          shown.map((glass) => (glass.isLeaving ? glass : { ...glass, patches })),
        );
      });
    };
    const over = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      hovered = pressableOf(event.target);
      update();
    };
    const leave = () => {
      hovered = null;
      update();
    };
    const down = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return;
      window.clearTimeout(linger);
      pressed = pressableOf(event.target);
      update();
    };
    const release = () => {
      pressed = null;
      update();
    };
    const up = () => {
      window.clearTimeout(linger);
      linger = window.setTimeout(release, TOUCH_LINGER);
    };
    const focus = () => requestAnimationFrame(update);

    const { documentElement: root } = document;
    document.addEventListener('pointerover', over);
    root.addEventListener('pointerleave', leave);
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', release);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', focus);
    window.addEventListener('scroll', follow, { passive: true });
    window.addEventListener('resize', follow);
    return () => {
      document.removeEventListener('pointerover', over);
      root.removeEventListener('pointerleave', leave);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', release);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', focus);
      window.removeEventListener('scroll', follow);
      window.removeEventListener('resize', follow);
      cancelAnimationFrame(frame);
      window.clearTimeout(linger);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  return (
    <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 overflow-clip">
      {glasses.flatMap(({ id, patches, isLeaving }) =>
        patches.flatMap((patch, line) =>
          LAYERS.map(({ blur, noise }) => (
            <span
              key={`${id}-${line}-${blur}`}
              data-leaving={isLeaving ? '' : undefined}
              className="touch-glass absolute mask-intersect"
              style={styleOf(patch, blur, noise)}
            />
          )),
        ),
      )}
    </div>
  );
};
