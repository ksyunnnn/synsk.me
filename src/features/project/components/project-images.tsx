'use client';

import { useRef, useState, type CSSProperties } from 'react';

/**
 * 実績の画像の組（#519 のデザイン提案の仮実装）。1 枚の紙面に置く。押すと、画面全体のピントを外し、
 * その画像だけにピントを合わせる
 *
 * 縦横比は D1 に無いので、読み込んだ後に測る。合意の後は、位置がずれないよう、画像を足すときに測って持つ
 */
export type ProjectImage = { src: string; alt: string; caption: string | null };

const DEFAULT_RATIO = 16 / 9;
const PORTRAIT_MAX = 0.9;

const useRatios = (images: ProjectImage[]) => {
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const measure = (img: HTMLImageElement | null, src: string) => {
    if (!img?.naturalWidth) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    setRatios((prev) => (prev[src] === ratio ? prev : { ...prev, [src]: ratio }));
  };
  return { ratioOf: (i: number) => ratios[images[i].src] ?? DEFAULT_RATIO, measure };
};

const styleOf = (ratio: number) => ({ '--r': ratio }) as CSSProperties;

const QUIET_BUTTON =
  'min-h-[44px] px-[12px] text-label-sm text-text-secondary hover:text-text disabled:invisible focus-visible:outline-2 focus-visible:outline-focus';

export const ProjectImageSheet = ({ images }: { images: ProjectImage[] }) => {
  const { ratioOf, measure } = useRatios(images);
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(0);
  const isPortraitSet = images.every((_, i) => ratioOf(i) < PORTRAIT_MAX);
  const shown = images[current];
  const move = (step: number) =>
    setCurrent((i) => Math.min(images.length - 1, Math.max(0, i + step)));
  return (
    <>
      <ul className="pj-images" data-portrait-set={isPortraitSet || undefined}>
        {images.map((image, i) => (
          <li
            key={image.src}
            style={styleOf(ratioOf(i))}
            data-portrait={ratioOf(i) < PORTRAIT_MAX || undefined}
          >
            <figure>
              <button
                type="button"
                className="pj-image-button"
                aria-label={`${image.caption ?? (image.alt || `画像 ${i + 1}`)}を大きく見る`}
                onClick={() => {
                  setCurrent(i);
                  dialog.current?.showModal();
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={(img) => measure(img, image.src)}
                  onLoad={(e) => measure(e.currentTarget, image.src)}
                  src={image.src}
                  alt={image.alt}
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
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1);
          if (e.key === 'ArrowLeft') move(-1);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={shown.src} src={shown.src} alt={shown.alt} />
        <p aria-live="polite">
          {shown.caption}
          {images.length > 1 && (
            <span className="ml-[1em] text-text-secondary">
              {current + 1} / {images.length}
            </span>
          )}
        </p>
        <div className="flex justify-center">
          <button
            type="button"
            className={QUIET_BUTTON}
            disabled={current === 0}
            onClick={() => move(-1)}
          >
            前へ
          </button>
          <button type="button" className={QUIET_BUTTON} onClick={() => dialog.current?.close()}>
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
