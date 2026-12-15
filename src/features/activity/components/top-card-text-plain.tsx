import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardExternal,
  META_LATIN,
  withMonoEmoji,
} from '@/features/activity/components/top-card-parts';

/**
 * Text の Plain のカード。罫を引かず、題と説明文を縦に積む。外部の activity は題の上に 1 文を添える。高さは
 * 中身で決まる。幅は枠の幅（474 か 225）
 */
export const TopCardTextPlain = ({ view, width }: { view: TopCardView; width: number }) => (
  <CardFrame view={view}>
    <span className="flex flex-col gap-[10px] pt-[12px]" style={{ width }}>
      <CardExternal view={view} className={META_LATIN} />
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
