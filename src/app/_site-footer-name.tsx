'use client';

import { useEffect, useRef } from 'react';
import { routes } from '@/shared/routes';

const FILTER_ID = 'site-footer-name-breath';
/** ピントが合ってから、息づき始めるまで（ms） */
const PAUSE = 180;
/** 息づいて戻るまで（ms） */
const DURATION = 1100;
/** いちばんぼけるまでの割合。速くぼけ、残りの時間で静かに戻る */
const PEAK = 0.28;
/** いちばんぼけたときの、字のずれの幅とぼけ（px） */
const SHIFT = 11;
const BLUR = 1.3;

/** 時間の割合（0〜1）での、ぼけの強さ（0〜1） */
const strengthAt = (t: number) =>
  t < PEAK
    ? Math.sin(((t / PEAK) * Math.PI) / 2)
    : (1 + Math.cos(((t - PEAK) / (1 - PEAK)) * Math.PI)) / 2;

/**
 * フッターのサイト名。現れてピントが合ったあと、一度だけ揺らぐようにぼけ、元に戻る。現れる動きは _site-footer.css が
 * 持つ。トップのほかでは、引き継ぐサイト名と同じくトップへのリンクにする。スクロールに付いた動きでも、終わりと始まりは animationend・animationstart で知らされる
 */
export const SiteFooterName = ({ isLink }: { isLink: boolean }) => {
  const text = useRef<HTMLSpanElement>(null);
  const shift = useRef<SVGFEDisplacementMapElement>(null);
  const blur = useRef<SVGFEGaussianBlurElement>(null);
  /** 次にピントが合ったときに息づくか。境目を少し行き来しただけでは繰り返さないよう、一度隠れるまで戻さない */
  const isArmed = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const frame = useRef(0);

  const stop = () => {
    clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    text.current?.style.removeProperty('filter');
  };
  useEffect(() => stop, []);

  const breathe = () => {
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(Math.max(now - start, 0) / DURATION, 1);
      if (t === 1) {
        stop();
        return;
      }
      const strength = strengthAt(t);
      shift.current?.setAttribute('scale', (SHIFT * strength).toFixed(2));
      blur.current?.setAttribute('stdDeviation', (BLUR * strength).toFixed(2));
      text.current?.style.setProperty('filter', `url(#${FILTER_ID})`);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const onEnd = (element: HTMLElement) => {
    // 上へ戻して隠れたときも、動きの終わりとして知らされる
    if (getComputedStyle(element).visibility === 'hidden') {
      isArmed.current = true;
      return;
    }
    if (!isArmed.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    isArmed.current = false;
    timer.current = setTimeout(breathe, PAUSE);
  };

  return (
    <>
      <p
        data-landing="name"
        onAnimationStart={stop}
        onAnimationEnd={(event) => onEnd(event.currentTarget)}
        className="relative font-site-name text-site-name leading-[18px]"
      >
        <span ref={text} className="block">
          {isLink ? (
            <a href={routes.top} data-back-to-top className="block hover:text-text">
              synsk.me
            </a>
          ) : (
            'synsk.me'
          )}
        </span>
      </p>
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter
          id={FILTER_ID}
          x="-30%"
          y="-100%"
          width="160%"
          height="300%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.09" numOctaves="1" seed="4" />
          <feDisplacementMap
            ref={shift}
            in="SourceGraphic"
            scale="0"
            xChannelSelector="R"
            yChannelSelector="G"
          />
          <feGaussianBlur ref={blur} stdDeviation="0" />
        </filter>
      </svg>
    </>
  );
};
