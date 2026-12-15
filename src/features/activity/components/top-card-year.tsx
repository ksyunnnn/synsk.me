import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardExternal,
  META_LATIN,
  VERTICAL,
  withMonoEmoji,
} from '@/features/activity/components/top-card-parts';
import { sourceSans } from '@/lib/fonts';

/** Year のカード。左上に年を大きく、右端に縦組みの題。外部の activity は左下に 1 文を添える */
export const TopCardYear = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="relative block h-[380px] w-[225px] overflow-hidden">
      <span
        className={`${sourceSans.className} absolute top-[-8px] left-[-6px] text-[112px] leading-none tracking-[0.02em] text-[var(--pressed-dust)] ${VERTICAL}`}
      >
        {view.year}
      </span>
      <span className={`absolute top-0 right-0 h-[380px] text-[24px] leading-[1.4] ${VERTICAL}`}>
        {withMonoEmoji(view.title)}
      </span>
      <CardExternal view={view} className={`absolute bottom-0 left-0 w-[150px] ${META_LATIN}`} />
    </span>
  </CardFrame>
);
