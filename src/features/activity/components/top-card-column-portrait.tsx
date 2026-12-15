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

/** Column の Portrait のカード。左に縦組みの題、右に縦長の画像。外部の activity は題の横に 1 文を添える */
export const TopCardColumnPortrait = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="relative block h-[300px] w-[225px] overflow-hidden">
      <span className={`absolute top-0 left-0 h-[300px] text-[18px] leading-[1.8] ${VERTICAL}`}>
        {withMonoEmoji(view.title)}
      </span>
      <CardExternal
        view={view}
        className={`absolute top-0 left-[36px] ${META_LATIN} ${VERTICAL}`}
      />
      <span className="absolute top-0 right-0 h-[300px] w-[150px] overflow-hidden bg-[var(--pressed-dust)]">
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
