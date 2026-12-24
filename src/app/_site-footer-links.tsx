'use client';

import { Dialog } from '@base-ui/react/dialog';
import { SquaresFourIcon } from '@phosphor-icons/react/dist/csr/SquaresFour';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { unevenMask } from '@/app/_site-footer-glass';

/** 開いてからこれより大きくスクロールしたら閉じる（px） */
const SCROLL_TOLERANCE = 24;

/** 上の端を薄くし、輪郭を出さない */
const FADE = 'linear-gradient(transparent, #000 72px)';
const GLASS = 'footer-links-layer absolute inset-0 mask-intersect';

const subscribeNothing = () => () => {};
/** ボタンが動くか。JavaScript を読み込めていない間は false */
const useIsInteractive = () =>
  useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );

/**
 * フッターのリンク。744px 以上では、そのまま横に並べる。それより狭い画面では閉じておき、ボタンを押すと、フッターの
 * ピントが外れて、その手前でリンクにピントが合う。JavaScript が動かないときは、狭い画面でも並べたまま出す。
 * 開いた面は、`relative` にした親（フッター）を覆う
 */
export const SiteFooterLinks = ({ children }: { children: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const isInteractive = useIsInteractive();
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const openedAt = scrollY;
    const onScroll = () => {
      if (Math.abs(scrollY - openedAt) > SCROLL_TOLERANCE) setIsOpen(false);
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, [isOpen]);

  return (
    <>
      <div
        className={`flex grow max-md:flex-col md:items-baseline md:gap-x-[32px] ${isInteractive ? 'max-md:hidden' : 'max-md:basis-full max-md:pb-[96px]'}`}
      >
        {children}
      </div>
      <Dialog.Root open={isOpen} onOpenChange={setIsOpen} modal={false}>
        <Dialog.Trigger
          aria-label={isOpen ? '閉じる' : 'もっと'}
          className={`relative z-[2] -ml-[8px] grid size-[44px] cursor-pointer place-items-center hover:text-text focus-visible:-outline-offset-2 md:hidden ${isInteractive ? '' : 'hidden'}`}
        >
          <SquaresFourIcon
            aria-hidden
            size={20}
            className="footer-links-icon col-start-1 row-start-1"
          />
          <XIcon aria-hidden size={20} className="footer-links-icon col-start-1 row-start-1" />
        </Dialog.Trigger>
        <Dialog.Portal container={container}>
          <Dialog.Popup
            aria-label="サイトのリンク"
            className="footer-links-panel absolute inset-x-0 -top-[112px] bottom-0 z-[1] outline-none md:hidden"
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
            <div className="footer-links-layer footer-links-text absolute bottom-[calc(var(--top-nav-bottom)+96px)] left-[var(--top-edge)] flex flex-col text-sm-body-md text-text">
              {children}
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <div ref={container} />
    </>
  );
};
