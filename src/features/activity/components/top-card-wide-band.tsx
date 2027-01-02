import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardKind,
  META_LATIN,
  PRINT,
} from '@/features/activity/components/top-card-parts';
import { withMonoEmoji } from '@/features/activity/components/mono-emoji';

/** Wide の Band のカード。地色の帯の左に画像、右に横組みの題、右下に添え書き */
export const TopCardWideBand = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="relative block h-[168px] w-[474px] bg-surface-secondary">
      <span className="absolute top-0 left-0 h-[168px] w-[224px] overflow-hidden bg-surface">
        {view.image !== null && (
          <CardImage
            src={view.image}
            className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
          />
        )}
      </span>
      <span
        data-top-card-title
        className="absolute top-[12px] left-[240px] w-[218px] text-[18px] leading-[1.6]"
      >
        {withMonoEmoji(view.title)}
      </span>
      <span
        className={`absolute right-[16px] bottom-[12px] left-[240px] flex flex-wrap justify-between gap-x-[12px] ${META_LATIN}`}
      >
        <span>
          <CardKind view={view} />
        </span>
        <span className="whitespace-nowrap">{view.date}</span>
      </span>
    </span>
  </CardFrame>
);
