import type { TopCardView } from '@/features/activity/domain/top-card-view';
import { CardFrame, CardImage, CardKind } from '@/features/activity/components/top-card-parts';
import { withMonoEmoji } from '@/features/activity/components/mono-emoji';

/** 丈ごとの高さ */
const HEIGHTS = { short: 340, tall: 420 } as const;

/** Dark のカード。丈は `short` と `tall` の 2 つ。墨の地に画像を明るく重ね、左上に添え書き、左下に題 */
export const TopCardDark = ({ view, size }: { view: TopCardView; size: keyof typeof HEIGHTS }) => (
  <CardFrame view={view} tone="dark">
    <span
      className="relative block w-[225px] overflow-hidden bg-text"
      style={{ height: HEIGHTS[size] }}
    >
      {view.image !== null && (
        <CardImage
          src={view.image}
          className="absolute inset-0 h-full w-full max-w-none object-cover opacity-85 mix-blend-screen grayscale contrast-125 brightness-[1.04]"
        />
      )}
      <span className="absolute top-inset left-inset text-[max(12px,var(--top-text-min,0px))] leading-[1.5] text-surface-secondary">
        <CardKind view={view} />
        <br />
        {view.date}
      </span>
      <span
        data-top-card-title
        className="absolute bottom-inset left-inset w-[193px] text-[18px] leading-[1.6] text-surface"
      >
        {withMonoEmoji(view.title)}
      </span>
    </span>
  </CardFrame>
);
