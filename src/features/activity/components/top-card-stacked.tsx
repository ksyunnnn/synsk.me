import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardKind,
  META,
  PRINT,
} from '@/features/activity/components/top-card-parts';
import { withMonoEmoji } from '@/features/activity/components/mono-emoji';

/** カードの高さ。正方形の画像（ジャケット）は画像が高いぶん、カードを低くする */
export const stackedCardHeightOf = (view: TopCardView) => (view.isSquareImage ? 330 : 390);
/** 画像の高さ。題は画像の下 16px から置く */
export const stackedCardImageHeightOf = (view: TopCardView) => (view.isSquareImage ? 225 : 168);

/** Stacked のカード。画像の下に横組みの題、下端に添え書き */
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
        <span
          data-top-card-title
          className="absolute left-0 w-[225px] text-[18px] leading-[1.8]"
          style={{ top: imageHeight + 16 }}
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
};
