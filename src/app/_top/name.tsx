import { useId } from 'react';
import { GLASSES, GLASSES_VIEW_BOX } from '@/app/_top/glasses';
import { sourceSans } from '@/lib/fonts';

/**
 * 版画のように刷ったメガネ。縁をわずかに揺らし、インクの乗らなかった所を抜いて、乗算で地に刷る。
 * 大きさは 2024.synsk.me と同じ。トップは 2 列と 3 列の両方を出すので、フィルタの id は部品ごとに分ける
 */
export const PrintedGlasses = ({ className }: { className: string }) => {
  const id = useId();
  return (
    <svg
      aria-hidden
      viewBox={GLASSES_VIEW_BOX}
      className={`overflow-visible fill-text mix-blend-multiply ${className}`}
    >
      <filter id={id} colorInterpolationFilters="sRGB">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.11"
          numOctaves="3"
          seed="7"
          result="grain"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="grain"
          scale="5"
          xChannelSelector="R"
          yChannelSelector="G"
          result="edge"
        />
        <feColorMatrix
          in="grain"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 5 0 -1.25"
          result="ink"
        />
        <feComposite in="edge" in2="ink" operator="in" />
      </filter>
      <path d={GLASSES} filter={`url(#${id})`} />
    </svg>
  );
};

/** トップの名前（#410 の刷り込み v9）。空押しの SHUNSUKE KOBASHI と、右下のメガネ */
export const TopName = () => (
  <div data-top-name className="relative h-[474px] w-[225px] overflow-hidden" aria-label="小橋俊介">
    {/* 空押し：地と同じ色の字に、右下の明るい影と左上の暗い影を付ける */}
    <div className="absolute top-[124.5px] left-[-124.5px] h-[225px] w-[474px] rotate-90">
      <span
        className={`${sourceSans.className} absolute bottom-0 left-0 text-[36px] leading-none font-bold tracking-[0.02em] whitespace-nowrap text-surface-secondary [text-shadow:1px_1px_0_rgba(250,246,236,.7),-1px_-1px_0_color-mix(in_srgb,var(--color-text)_38%,transparent)]`}
      >
        SHUNSUKE KOBASHI
      </span>
    </div>
    <PrintedGlasses className="absolute right-0 bottom-0 w-[48px]" />
  </div>
);
