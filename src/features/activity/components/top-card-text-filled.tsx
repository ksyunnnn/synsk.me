import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardExternal,
  META_LATIN,
  withMonoEmoji,
} from '@/features/activity/components/top-card-parts';

/** Text の Filled のカード。地色の箱に、題と説明文を縦に積む。外部の activity は題の上に 1 文を添える */
export const TopCardTextFilled = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="flex w-[474px] flex-col gap-[10px] bg-[var(--pressed-dust)] p-[20px]">
      <CardExternal view={view} className={META_LATIN} />
      <span className="text-[24px] leading-[1.45]">{withMonoEmoji(view.title)}</span>
      {view.description !== null && (
        <span className="text-[13px] leading-[1.8] text-[var(--soft-carbon)]">
          {view.description}
        </span>
      )}
    </span>
  </CardFrame>
);
