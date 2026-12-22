import { useId } from 'react';
import { sourceSans } from '@/lib/fonts';

/** 2024.synsk.me のメガネのアイコン（glasses.svg）の形 */
const GLASSES =
  'M158.745 75.1472C159.013 76.4901 159.282 77.833 159.282 79.1759V98.2451C159.282 115.166 145.316 128.595 128.127 128.595H118.189C102.074 128.595 88.6454 116.508 87.3025 100.394L86.4968 89.9191H77.0965L76.2908 100.394C74.9479 116.508 61.5189 128.595 45.4041 128.595H35.4667C18.2776 128.595 4.58008 115.166 4.58008 98.2451V79.1759C4.58008 77.833 4.58008 76.4901 4.84866 75.1472L17.2033 26.2658C18.8148 19.8199 22.8435 14.4483 28.7522 11.2254C34.3924 8.27098 41.3755 7.46525 47.5528 9.61388L51.5815 10.9568C53.9987 11.7625 55.073 14.1797 54.2673 16.3284L52.9244 20.6256C52.1186 22.7743 49.7014 23.8486 47.5528 23.3114L44.0612 21.9685C41.1069 21.1628 37.8839 21.1628 35.1981 22.5057C32.2438 23.8486 30.3637 26.5344 29.558 29.4888L19.3519 70.85C25.2607 68.9699 32.7809 67.3584 41.1069 67.3584C50.5071 67.3584 60.9817 69.2385 71.9935 74.6101H91.5998C102.612 69.2385 113.086 67.3584 122.486 67.3584C130.812 67.3584 138.333 68.9699 144.241 70.85L134.035 29.4888C133.23 26.5344 131.35 23.8486 128.395 22.5057C125.709 21.1628 122.486 21.1628 119.532 21.9685L116.041 23.3114C113.892 23.8486 111.475 22.7743 110.669 20.6256L109.326 16.3284C108.52 14.1797 109.595 11.7625 112.012 10.9568L116.041 9.61388C122.218 7.46525 129.201 8.27098 134.841 11.2254C140.75 14.4483 144.779 19.8199 146.39 26.2658L158.745 75.1472ZM59.1017 99.0508L59.9074 88.0391C53.7301 85.6218 47.5528 84.5475 41.1069 84.5475C33.3181 84.5475 26.6036 86.4276 21.7692 88.0391V98.2451C21.7692 105.497 27.6779 111.405 35.4667 111.405H45.4041C52.3872 111.405 58.5645 106.034 59.1017 99.0508ZM142.093 98.2451H141.824V88.0391C136.99 86.4276 130.275 84.5475 122.486 84.5475C116.041 84.5475 109.863 85.6218 103.686 88.0391L104.492 99.0508C105.029 106.034 111.206 111.405 118.189 111.405H128.127C135.915 111.405 142.093 105.497 142.093 98.2451Z';

/**
 * 版画のように刷ったメガネ。縁をわずかに揺らし、インクの乗らなかった所を抜いて、乗算で地に刷る。
 * 大きさは 2024.synsk.me と同じ。トップは 2 列と 3 列の両方を出すので、フィルタの id は部品ごとに分ける
 */
const PrintedGlasses = () => {
  const id = useId();
  return (
    <svg
      aria-hidden
      viewBox="4.58 8.3 154.7 120.3"
      className="absolute right-0 bottom-0 w-[48px] overflow-visible fill-text mix-blend-multiply"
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
    <PrintedGlasses />
  </div>
);
