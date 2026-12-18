import { sourceSans } from '@/lib/fonts';

/** トップの名前（#410 の刷り込み v9）。空押しの SHUNSUKE KOBASHI と、右下の縦組みの小橋俊介 */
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
    <span className="absolute right-0 bottom-0 text-[18px] leading-[1.1] tracking-[0.08em] whitespace-nowrap text-surface-secondary [text-orientation:mixed] [text-shadow:1px_1px_0_rgba(250,246,236,.7),-1px_-1px_0_color-mix(in_srgb,var(--color-text)_38%,transparent)] [writing-mode:vertical-rl]">
      小橋
      <br />
      俊介
    </span>
  </div>
);
