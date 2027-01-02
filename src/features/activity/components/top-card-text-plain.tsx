import type { TopCardView } from '@/features/activity/domain/top-card-view';
import { CardFrame, CardKind, META_LATIN } from '@/features/activity/components/top-card-parts';
import { withMonoEmoji } from '@/features/activity/components/mono-emoji';

/**
 * Text の Plain のカード。罫を引かず、添え書き・題・説明文を縦に積む。高さは
 * 中身で決まる。幅は枠の幅（474 か 225）
 */
export const TopCardTextPlain = ({ view, width }: { view: TopCardView; width: number }) => (
  <CardFrame view={view}>
    <span className="flex flex-col gap-[10px] pt-[12px]" style={{ width }}>
      <span className={`flex flex-wrap items-center justify-between gap-x-[12px] ${META_LATIN}`}>
        <span>
          <CardKind view={view} />
        </span>
        <span>{view.date}</span>
      </span>
      <span data-top-card-title className="text-[24px] leading-[1.45]">
        {withMonoEmoji(view.title)}
      </span>
      {view.description !== null && (
        <span
          className="text-card-description text-text-secondary"
          style={{ width: Math.min(400, width) }}
        >
          {view.description}
        </span>
      )}
    </span>
  </CardFrame>
);
