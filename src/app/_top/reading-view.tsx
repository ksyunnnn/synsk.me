'use client';

import { type CSSProperties, useEffect, useRef } from 'react';
import { DEG_PER_PX, slipLoss } from '@/app/_top/unfocus-model';
import { VIEW_BREATH } from '@/shared/view-breath';

/** 止まっているときの、端のぼけ（px） */
const REST = 1;
/** 流れているときと、拍手などで深まるときの、ぼけの上限（px） */
const DEEPEST = 4;
/** 拍手で深まる分（px） */
const BREATH = 2;
/** 1 こまで目標へ寄せる割合。深まるのは速く、戻るのはゆっくり */
const DEEPEN = 0.25;
const SETTLE = 0.06;
/** 1 こまでこれより大きく動いたら、目次での移動などの飛びとみなす（px） */
const JUMP = 200;

/**
 * 詳細ページの視界。読んでいる所ははっきりさせ、画面の上下の端だけをぼかす。景色が流れる間はぼけが深まり、止まると
 * 戻る。深まり方は、トップの視界（unfocus.tsx）と同じ計算による
 */
export const ReadingView = () => {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = layer.current;
    if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let blur = REST;
    let breath = 0;
    let lastY = scrollY;
    let lastT = 0;
    let frame = 0;
    const tick = (now: number) => {
      const dy = Math.abs(scrollY - lastY);
      const speed = dy > JUMP ? 0 : (dy / Math.max(now - lastT, 16)) * 1000;
      lastY = scrollY;
      lastT = now;
      const target = Math.min(REST * slipLoss(speed * DEG_PER_PX) + breath, DEEPEST);
      breath = breath < 0.05 ? 0 : breath * 0.9;
      blur += (target - blur) * (target > blur ? DEEPEN : SETTLE);
      const isSettled = Math.abs(blur - REST) < 0.03 && target - REST < 0.03;
      if (isSettled) blur = REST;
      root.style.setProperty('--view-blur', `${blur.toFixed(2)}px`);
      frame = isSettled ? 0 : requestAnimationFrame(tick);
    };
    const start = () => {
      if (frame) return;
      lastT = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const breathe = () => {
      breath = BREATH;
      start();
    };
    addEventListener('scroll', start, { passive: true });
    addEventListener(VIEW_BREATH, breathe);
    return () => {
      removeEventListener('scroll', start);
      removeEventListener(VIEW_BREATH, breathe);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={layer}
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[5] flex h-lvh flex-col justify-between"
      style={{ '--view-blur': `${REST}px` } as CSSProperties}
    >
      {(['bottom', 'top'] as const).map((side) => (
        <div
          key={side}
          className="h-[14svh]"
          style={{
            backdropFilter: 'blur(var(--view-blur))',
            maskImage: `linear-gradient(to ${side}, #000, transparent)`,
          }}
        />
      ))}
    </div>
  );
};
