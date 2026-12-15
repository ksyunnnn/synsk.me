import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardExternal,
  META_LATIN,
  PRINT,
  VERTICAL,
  withMonoEmoji,
} from '@/features/activity/components/top-card-parts';

/**
 * Wide の Spread のカード。左に正方形の画像、右端に縦組みの題。画像と題の間は空けておき、外部の
 * activity だけ、そこに縦組みの 1 文を添える
 */
export const TopCardWideSpread = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="relative block h-[300px] w-[474px] overflow-hidden">
      <span className="absolute top-0 left-0 h-[300px] w-[300px] overflow-hidden bg-[var(--pressed-dust)]">
        {view.image !== null && (
          <CardImage
            src={view.image}
            className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
          />
        )}
      </span>
      <CardExternal
        view={view}
        className={`absolute top-0 left-[324px] ${META_LATIN} ${VERTICAL}`}
      />
      <span className={`absolute top-0 right-0 h-[300px] text-[18px] leading-[1.8] ${VERTICAL}`}>
        {withMonoEmoji(view.title)}
      </span>
    </span>
  </CardFrame>
);
