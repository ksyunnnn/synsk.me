import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardKind,
  META_LATIN,
  PRINT,
  VERTICAL,
} from '@/features/activity/components/top-card-parts';
import { withMonoEmoji } from '@/features/activity/components/mono-emoji';

/** Column の Captioned のカード。左に縦組みの題、右上に画像、その下に添え書き */
export const TopCardColumnCaptioned = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="relative block h-[300px] w-[225px] overflow-hidden">
      <span
        data-top-card-title
        className={`absolute top-0 left-0 h-[300px] text-[24px] leading-[1.4] ${VERTICAL}`}
      >
        {withMonoEmoji(view.title)}
      </span>
      <span className="absolute top-0 right-0 h-[227px] w-[170px] overflow-hidden bg-surface-secondary">
        {view.image !== null && (
          <CardImage
            src={view.image}
            className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
          />
        )}
      </span>
      <span
        className={`absolute top-[239px] right-0 left-[55px] flex justify-between ${META_LATIN}`}
      >
        <span>
          <CardKind view={view} />
        </span>
        <span>{view.date}</span>
      </span>
    </span>
  </CardFrame>
);
