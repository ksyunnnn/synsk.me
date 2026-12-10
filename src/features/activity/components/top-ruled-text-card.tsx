import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardKind,
  META_LATIN,
  withMonoEmoji,
} from '@/features/activity/components/top-card-parts';

/**
 * 罫の上の文字のカード（カタログの F-01）。上に罫を引き、添え書き・題・説明文を縦に積む。高さは
 * 中身で決まる。幅は枠の幅（カタログは 474、G-03 の例は 225）
 */
export const TopRuledTextCard = ({ view, width }: { view: TopCardView; width: number }) => (
  <CardFrame link={view.link}>
    <span
      className="flex flex-col gap-[10px] border-t border-[var(--soft-carbon)] pt-[12px]"
      style={{ width }}
    >
      <span className={`flex flex-wrap items-center justify-between gap-x-[12px] ${META_LATIN}`}>
        <span>
          <CardKind view={view} />
        </span>
        <span>{view.date}</span>
      </span>
      <span className="text-[24px] leading-[1.45]">{withMonoEmoji(view.title)}</span>
      {view.description !== null && (
        <span
          className="text-[13px] leading-[1.8] text-[var(--soft-carbon)]"
          style={{ width: Math.min(400, width) }}
        >
          {view.description}
        </span>
      )}
    </span>
  </CardFrame>
);
