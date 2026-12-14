import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardKind,
  META_LATIN,
  withMonoEmoji,
} from '@/features/activity/components/top-card-parts';

/** Text の Filled のカード（カタログの F-02）。地色の箱に、種類・題・説明文・日付を縦に積む */
export const TopCardTextFilled = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="flex w-[474px] flex-col gap-[10px] bg-[var(--pressed-dust)] p-[20px]">
      <span className={META_LATIN}>
        <CardKind view={view} />
      </span>
      <span className="text-[24px] leading-[1.45]">{withMonoEmoji(view.title)}</span>
      {view.description !== null && (
        <span className="text-[13px] leading-[1.8] text-[var(--soft-carbon)]">
          {view.description}
        </span>
      )}
      <span className={`mt-[6px] ${META_LATIN}`}>{view.date}</span>
    </span>
  </CardFrame>
);
