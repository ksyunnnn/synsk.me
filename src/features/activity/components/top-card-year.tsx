import type { TopCardView } from '@/features/activity/domain/top-card-view';
import { CardFrame, CardKind, META, VERTICAL } from '@/features/activity/components/top-card-parts';
import { withMonoEmoji } from '@/features/activity/components/mono-emoji';
import { sourceSans } from '@/lib/fonts';

/** 丈ごとの高さと、年の字の大きさ・位置 */
const SIZES = {
  short: { height: 380, year: { fontSize: 112, top: -8, left: -6 } },
  tall: { height: 520, year: { fontSize: 154, top: -12, left: -10 } },
} as const;

/** Year のカード。丈は `short` と `tall` の 2 つ。左上に年を大きく、右端に縦組みの題、左下に添え書き */
export const TopCardYear = ({ view, size }: { view: TopCardView; size: keyof typeof SIZES }) => (
  <CardFrame view={view}>
    <span
      className="relative block w-[225px] overflow-hidden"
      style={{ height: SIZES[size].height }}
    >
      <span
        className={`${sourceSans.className} absolute leading-none tracking-[0.02em] text-surface-secondary ${VERTICAL}`}
        style={SIZES[size].year}
      >
        {view.date.slice(0, 4)}
      </span>
      <span
        data-top-card-title
        className={`absolute inset-y-0 right-0 text-[24px] leading-[1.4] ${VERTICAL}`}
      >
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
