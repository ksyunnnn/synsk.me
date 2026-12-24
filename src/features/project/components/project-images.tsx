'use client';

import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { isPortrait } from '@/features/project/domain/showcase-layout';

/**
 * 実績の画像の組（issue #519）。1 枚の紙面に置く。押すと、画面全体のピントを外し、
 * その画像だけにピントを合わせる
 *
 * 縦横比が分かる画像は、読み込む前に置き場所を空ける。分からない画像（外の URL の画像と、大きさを
 * 記録する前に足した画像）は、読み込んだ後に測る
 */
type SheetImage = {
  src: string;
  alt: string;
  caption: ReactNode;
  /** 書式を除いたキャプション。ボタンの名前に使う */
  captionText: string | null;
  /** ホバーで出す文 */
  title?: string | null;
  ratio?: number;
  /** 外の URL の画像 */
  isExternal?: boolean;
};

/** 外の URL の画像は、遅れて読み、参照元のページの URL を送らない（ADR-0054） */
const EXTERNAL_IMAGE = {
  loading: 'lazy',
  decoding: 'async',
  referrerPolicy: 'no-referrer',
} as const;

const DEFAULT_RATIO = 16 / 9;

const useRatios = (images: SheetImage[]) => {
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const measure = (img: HTMLImageElement | null, src: string) => {
    if (!img?.naturalWidth) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    setRatios((prev) => (prev[src] === ratio ? prev : { ...prev, [src]: ratio }));
  };
  return {
    ratioOf: (i: number) => images[i].ratio ?? ratios[images[i].src] ?? DEFAULT_RATIO,
    measure,
  };
};

const styleOf = (ratio: number) => ({ '--r': ratio }) as CSSProperties;

const QUIET_BUTTON =
  'min-h-[44px] px-[12px] text-label-sm text-text-secondary hover:text-text disabled:invisible focus-visible:outline-2 focus-visible:outline-focus';

export const ProjectImageSheet = ({ images }: { images: SheetImage[] }) => {
  const { ratioOf, measure } = useRatios(images);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [current, setCurrent] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const isPortraitSet = images.every((_, i) => isPortrait(ratioOf(i)));
  const shown = images[current];
  const move = (step: number) => {
    const next = Math.min(images.length - 1, Math.max(0, current + step));
    setCurrent(next);
    // 端では「前へ」か「次へ」が押せなくなる。押せないボタンはフォーカスを失い、キーが届かなくなる
    if (next === 0 || next === images.length - 1) closeButton.current?.focus();
  };
  return (
    <>
      <ul className="pj-images" data-portrait-set={isPortraitSet || undefined}>
        {images.map((image, i) => (
          <li
            key={image.src}
            style={styleOf(ratioOf(i))}
            data-portrait={isPortrait(ratioOf(i)) || undefined}
          >
            <figure>
              <button
                type="button"
                className="pj-image-button"
                aria-label={`${image.captionText ?? (image.alt || `画像 ${i + 1}`)}を大きく見る`}
                onClick={() => {
                  setCurrent(i);
                  setIsOpen(true);
                  dialog.current?.showModal();
                  closeButton.current?.focus();
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={(img) => measure(img, image.src)}
                  onLoad={(e) => measure(e.currentTarget, image.src)}
                  src={image.src}
                  alt={image.alt}
                  title={image.title ?? undefined}
                  {...(image.isExternal && EXTERNAL_IMAGE)}
                />
              </button>
              {image.caption && <figcaption>{image.caption}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
      {/* 閉じるのは、閉じるボタン・Esc・まわりを押す、のどれでもできる */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <dialog
        ref={dialog}
        className="pj-focus"
        aria-label="画像を大きく見る"
        onClose={() => setIsOpen(false)}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1);
          if (e.key === 'ArrowLeft') move(-1);
        }}
      >
        {/* 閉じている間も img を置くと、隠れていても画像を読みに行く */}
        {isOpen && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={shown.src}
            src={shown.src}
            alt={shown.alt}
            {...(shown.isExternal && EXTERNAL_IMAGE)}
          />
        )}
        <div aria-live="polite">
          {shown.caption}
          {images.length > 1 && (
            <span className="ml-[1em] text-text-secondary">
              {current + 1} / {images.length}
            </span>
          )}
        </div>
        <div className="flex justify-center">
          <button
            type="button"
            className={QUIET_BUTTON}
            disabled={current === 0}
            onClick={() => move(-1)}
          >
            前へ
          </button>
          <button
            ref={closeButton}
            type="button"
            className={QUIET_BUTTON}
            onClick={() => dialog.current?.close()}
          >
            閉じる
          </button>
          <button
            type="button"
            className={QUIET_BUTTON}
            disabled={current === images.length - 1}
            onClick={() => move(1)}
          >
            次へ
          </button>
        </div>
      </dialog>
    </>
  );
};
