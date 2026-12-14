import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardKind,
  META_LATIN,
  PRINT,
  withMonoEmoji,
} from '@/features/activity/components/top-card-parts';

/** Wide の Band のカード（カタログの E-02）。地色の帯の左に画像、右に横組みの題、右下に添え書き */
export const TopCardWideBand = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="relative block h-[168px] w-[474px] bg-[var(--pressed-dust)]">
      <span className="absolute top-0 left-0 h-[168px] w-[224px] overflow-hidden bg-[var(--mineral-dust)]">
        {view.image !== null && (
          <CardImage
            src={view.image}
            className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
          />
        )}
      </span>
      <span className="absolute top-[12px] left-[240px] w-[218px] text-[18px] leading-[1.6]">
        {withMonoEmoji(view.title)}
      </span>
      <span
        className={`absolute right-[16px] bottom-[12px] left-[240px] flex justify-between ${META_LATIN}`}
      >
        <span>
          <CardKind view={view} />
        </span>
        <span>{view.date}</span>
      </span>
    </span>
  </CardFrame>
);
