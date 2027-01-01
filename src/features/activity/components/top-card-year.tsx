import type { TopCardView } from '@/features/activity/domain/top-card-view';
import { CardFrame, CardKind, META, VERTICAL } from '@/features/activity/components/top-card-parts';
import { withMonoEmoji } from '@/features/activity/components/mono-emoji';
import { sourceSans } from '@/lib/fonts';

/** Year のカード。左上に年を大きく、右端に縦組みの題、左下に添え書き */
export const TopCardYear = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="relative block h-[380px] w-[225px] overflow-hidden">
      <span
        className={`${sourceSans.className} absolute top-[-8px] left-[-6px] text-[112px] leading-none tracking-[0.02em] text-surface-secondary ${VERTICAL}`}
      >
        {view.date.slice(0, 4)}
      </span>
      <span className={`absolute top-0 right-0 h-[380px] text-[24px] leading-[1.4] ${VERTICAL}`}>
        {withMonoEmoji(view.title)}
      </span>
      <span className={`absolute bottom-0 left-0 ${META}`}>
        <CardKind view={view} />
        <br />
        {view.date}
      </span>
    </span>
  </CardFrame>
);
