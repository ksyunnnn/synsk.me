'use client';

import { SquaresFourIcon } from '@phosphor-icons/react/dist/csr/SquaresFour';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { unevenMask } from '@/app/_site-footer-glass';

/** 開いてからこれより大きくスクロールしたら閉じる（px） */
const SCROLL_TOLERANCE = 24;

/** 上の端を薄くし、輪郭を出さない */
const FADE = 'linear-gradient(transparent, #000 72px)';
const GLASS = 'absolute inset-0 mask-intersect more-focus md:hidden';

/**
 * フッターのリンク。744px 未満では閉じておき、4 つの四角のボタンを押すと、フッターのピントが外れて、その手前でリンクに
 * ピントが合う。それより広い画面では、そのまま横に並べる。置いた箱（フッター）は `relative` にする
 */
export const SiteFooterMore = ({ children }: { children: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const links = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const openedAt = scrollY;
    const close = () => setIsOpen(false);
    const onPointerDown = ({ target }: PointerEvent) => {
      const isInside = [button, links].some(({ current }) => current?.contains(target as Node));
      if (!isInside) close();
    };
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key !== 'Escape') return;
      close();
      button.current?.focus();
    };
    const onScroll = () => {
      if (Math.abs(scrollY - openedAt) > SCROLL_TOLERANCE) close();
    };
    addEventListener('pointerdown', onPointerDown);
    addEventListener('keydown', onKeyDown);
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      removeEventListener('pointerdown', onPointerDown);
      removeEventListener('keydown', onKeyDown);
      removeEventListener('scroll', onScroll);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={isOpen ? undefined : 'もっと'}
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => setIsOpen((current) => !current)}
        className="relative z-[2] -ml-[8px] flex h-[44px] min-w-[44px] cursor-pointer items-center px-[12px] hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus md:hidden"
      >
        {isOpen ? '閉じる' : <SquaresFourIcon aria-hidden size={20} />}
      </button>
      <div
        id={id}
        data-open={isOpen || undefined}
        className="more-panel md:grow max-md:absolute max-md:inset-x-0 max-md:-top-[112px] max-md:bottom-0 max-md:z-[1]"
      >
        {/* 強さの違うぼけを重ねる。透明度は箱ごとに動かす。囲む箱を透かすと、後ろの字に届かなくなるため */}
        <span
          aria-hidden
          className={`${GLASS} bg-surface/45 backdrop-blur-[7px]`}
          style={{ maskImage: FADE }}
        />
        <span
          aria-hidden
          className={`${GLASS} backdrop-blur-[16px]`}
          style={{ maskImage: `${FADE}, ${unevenMask(8, 6, -2.6)}` }}
        />
        <div
          ref={links}
          className="flex more-focus max-md:absolute max-md:bottom-[calc(var(--top-nav-bottom)+96px)] max-md:left-[var(--top-edge)] max-md:flex-col max-md:text-[16px] max-md:text-text md:items-baseline md:gap-x-[32px]"
        >
          {children}
        </div>
      </div>
    </>
  );
};
