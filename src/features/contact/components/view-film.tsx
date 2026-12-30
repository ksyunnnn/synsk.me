'use client';

import { useEffect, useState, type CSSProperties } from 'react';

type Sight = { x: number; y: number; rx: number; ry: number; atHand: boolean };

/** 欄を選んでいないときは、画面の真ん中の広い楕円にピントが合う */
const restingSight = (): Sight => {
  const [w, h] = [document.documentElement.clientWidth, window.innerHeight];
  return { x: w / 2, y: h / 2, rx: Math.max(w * 0.68, 420), ry: h * 0.62, atHand: false };
};

/** 書いている紙と、そろっていれば「送る」を囲む楕円。ボタンかリンクに触れている間は、送る前に見渡せるようフォーム全体を囲む */
const sightOf = (ready: boolean, isPointing: boolean): Sight => {
  const focused = document.activeElement?.closest('[data-see]');
  const send = document.querySelector('[data-see="send"]');
  const form = send?.closest('form');
  const isSurveying = form && (isPointing || form.querySelector(':is(a, button):focus-visible'));
  if (!focused && !isSurveying) return restingSight();
  const seen = isSurveying ? [form] : [focused, ready ? send : null];
  const boxes = seen.flatMap((el) => (el ? [el.getBoundingClientRect()] : []));
  const left = Math.min(...boxes.map((box) => box.left));
  const right = Math.max(...boxes.map((box) => box.right));
  const top = Math.min(...boxes.map((box) => box.top));
  const bottom = Math.max(...boxes.map((box) => box.bottom));
  // 楕円の内側 70% がはっきりした範囲（contact.css）。箱の角まで入る大きさにする
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    rx: (right - left) * 0.5 * 1.95 + 50,
    ry: (bottom - top) * 0.5 * 1.95 + 50,
    atHand: Boolean(focused),
  };
};

/**
 * 訪れた人の視界。画面に 1 枚だけ重ねるぼけの膜で、欄を選ぶとピントがそこへ移る。物はぼかさない。
 * 必須の欄がそろうと、視界が「送る」まで広がる。ピントを合わせる箱は `data-see`、「送る」は `data-see="send"`
 */
export const ViewFilm = ({ ready }: { ready: boolean }) => {
  const [sight, setSight] = useState<Sight | null>(null);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    let frame = 0;
    let timer = 0;
    let isPointing = false;
    const form = document.querySelector('[data-see="send"]')?.closest('form');
    const isPressable = (target: EventTarget | null) =>
      target instanceof Element && target.closest('a, button') !== null;
    const request = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setSight(sightOf(ready, isPointing));
      });
    };
    // 視線が移る間だけゆっくり動かす。スクロールの間は、欄に遅れずに付いていく
    const move = () => {
      setMoving(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMoving(false), 700);
      request();
    };
    const point = (next: boolean) => {
      if (next === isPointing) return;
      isPointing = next;
      move();
    };
    const focus = (event: FocusEvent) => {
      if (!isPressable(event.target)) isPointing = false;
      move();
    };
    const over = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') point(isPressable(event.target));
    };
    const leave = () => point(false);
    move();
    form?.addEventListener('pointerover', over);
    form?.addEventListener('pointerleave', leave);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', move);
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    const sizes = new ResizeObserver(request);
    sizes.observe(document.body);
    return () => {
      form?.removeEventListener('pointerover', over);
      form?.removeEventListener('pointerleave', leave);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', move);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      sizes.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [ready]);

  if (!sight) return null;
  const px = (value: number) => `${Math.round(value)}px`;
  return (
    <div
      aria-hidden
      data-at={sight.atHand ? 'hand' : 'rest'}
      data-moving={moving ? '' : undefined}
      style={
        {
          '--see-x': px(sight.x),
          '--see-y': px(sight.y),
          '--see-rx': px(sight.rx),
          '--see-ry': px(sight.ry),
        } as CSSProperties
      }
      className="ct-film pointer-events-none fixed inset-x-0 top-0 h-lvh"
    />
  );
};
