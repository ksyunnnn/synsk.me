import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardKind,
  META_LATIN,
  PRINT,
  VERTICAL,
  verticalMetaSize,
} from '@/features/activity/components/top-card-parts';
import { withMonoEmoji } from '@/features/activity/components/mono-emoji';

/** Column の Portrait のカード。左に縦組みの題と添え書き、右に縦長の画像 */
export const TopCardColumnPortrait = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="relative block h-[300px] w-[225px] overflow-hidden">
      <span
        data-top-card-title
        className={`absolute top-0 left-0 h-[300px] text-[18px] leading-[1.8] ${VERTICAL}`}
      >
        {withMonoEmoji(view.title)}
      </span>
      <span
        className={`absolute top-0 left-[36px] ${META_LATIN} ${VERTICAL}`}
        style={{ fontSize: verticalMetaSize(view, 300) }}
      >
        <CardKind view={view} />　{view.date}
      </span>
      <span className="absolute top-0 right-0 h-[300px] w-[150px] overflow-hidden bg-surface-secondary">
        {view.image !== null && (
          <CardImage
            src={view.image}
            className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
          />
        )}
      </span>
    </span>
  </CardFrame>
);
