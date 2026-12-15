import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardExternal,
  META_LATIN,
  withMonoEmoji,
} from '@/features/activity/components/top-card-parts';

/** Dark のカード。墨の地に画像を明るく重ね、左下に題。外部の activity は左上に 1 文を添える */
export const TopCardDark = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view} tone="dark">
    <span className="relative block h-[340px] w-[225px] overflow-hidden bg-[var(--carbon-ink)]">
      {view.image !== null && (
        <CardImage
          src={view.image}
          className="absolute inset-0 h-full w-full max-w-none object-cover opacity-85 mix-blend-screen grayscale contrast-125 brightness-[1.04]"
        />
      )}
      <CardExternal
        view={view}
        className={`absolute top-[14px] left-[14px] ${META_LATIN} text-[var(--pressed-dust)]`}
      />
      <span className="absolute bottom-[14px] left-[14px] w-[197px] text-[18px] leading-[1.6] text-[var(--mineral-dust)]">
        {withMonoEmoji(view.title)}
      </span>
    </span>
  </CardFrame>
);
