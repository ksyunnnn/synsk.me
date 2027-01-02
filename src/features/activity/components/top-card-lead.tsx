import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardKind,
  META_LATIN,
  PRINT,
} from '@/features/activity/components/top-card-parts';
import { withMonoEmoji } from '@/features/activity/components/mono-emoji';

/**
 * Lead のカード。トップの 1 番目に置く、2 列幅の低い帯。左に添え書きと題、右に画像。画像の幅は、下に並ぶ
 * 1 列（225px）のカードと端が揃わない 200px にする。題が長いと、そのぶん高くなる
 */
export const TopCardLead = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="flex min-h-[110px] w-[474px] gap-[24px]">
      <span className="flex min-w-0 grow flex-col gap-[10px] pt-[12px]">
        <span className={`flex flex-wrap justify-between gap-x-[12px] ${META_LATIN}`}>
          <span>
            <CardKind view={view} />
          </span>
          <span>{view.date}</span>
        </span>
        <span data-top-card-title className="text-[18px] leading-[1.6]">
          {withMonoEmoji(view.title)}
        </span>
      </span>
      <span className="relative w-[200px] shrink-0 overflow-hidden bg-surface-secondary">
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
