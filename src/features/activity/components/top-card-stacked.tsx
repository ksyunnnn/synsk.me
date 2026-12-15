import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardExternal,
  META_LATIN,
  PRINT,
  withMonoEmoji,
} from '@/features/activity/components/top-card-parts';

/** カードの高さ。正方形の画像（ジャケット）は画像が高いぶん、カードを低くする */
export const stackedCardHeightOf = (view: TopCardView) => (view.isSquareImage ? 330 : 390);
/** 画像の高さ。題は画像から 16px 以上離し、下端にそろえる */
export const stackedCardImageHeightOf = (view: TopCardView) => (view.isSquareImage ? 225 : 168);

/**
 * Stacked のカード。上に画像、下端に横組みの題。画像と題の間は空けておく。外部の activity は題の
 * 下に 1 文を添える
 */
export const TopCardStacked = ({ view }: { view: TopCardView }) => {
  const imageHeight = stackedCardImageHeightOf(view);
  return (
    <CardFrame view={view}>
      <span
        className="relative block w-[225px] overflow-hidden"
        style={{ height: stackedCardHeightOf(view) }}
      >
        {view.image !== null && (
          <span
            className="absolute top-0 left-0 w-[225px] overflow-hidden"
            style={{ height: imageHeight }}
          >
            <CardImage
              src={view.image}
              className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
            />
          </span>
        )}
        <span className="absolute bottom-0 left-0 flex w-[225px] flex-col gap-[4px]">
          <span className="text-[18px] leading-[1.8]">{withMonoEmoji(view.title)}</span>
          <CardExternal view={view} className={META_LATIN} />
        </span>
      </span>
    </CardFrame>
  );
};
