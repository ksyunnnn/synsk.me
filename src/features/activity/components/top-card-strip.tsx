import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardKind,
  META,
  PRINT,
  VERTICAL,
} from '@/features/activity/components/top-card-parts';
import { withMonoEmoji } from '@/features/activity/components/mono-emoji';

/** 丈ごとの高さ・帯の幅・添え書きの左の位置（null は右から 40px） */
const SIZES = {
  short: { height: 520, band: 120, metaLeft: 136 },
  tall: { height: 640, band: 140, metaLeft: null },
} as const;

/**
 * Strip のカード。丈は `short` と `tall` の 2 つ。左に縦の帯にした画像、右端に
 * 縦組みの題、下に縦組みの添え書き
 */
export const TopCardStrip = ({ view, size }: { view: TopCardView; size: keyof typeof SIZES }) => {
  const { height, band, metaLeft } = SIZES[size];
  return (
    <CardFrame view={view}>
      <span className="relative block w-[225px] overflow-hidden" style={{ height }}>
        {view.image !== null && (
          <span className="absolute top-0 left-0 overflow-hidden" style={{ width: band, height }}>
            {/* 横長に置いて 90° 回し、縦の帯にする */}
            <CardImage
              src={view.image}
              className={`absolute rotate-90 object-cover ${PRINT}`}
              style={{
                width: height,
                height: band,
                left: -(height - band) / 2,
                top: (height - band) / 2,
              }}
            />
          </span>
        )}
        <span
          data-top-card-title
          className={`absolute top-0 right-0 text-[18px] leading-[1.8] ${VERTICAL}`}
          style={{ height }}
        >
          {withMonoEmoji(view.title)}
        </span>
        <span
          className={`absolute bottom-0 ${META} ${VERTICAL}`}
          style={metaLeft === null ? { right: 40 } : { left: metaLeft }}
        >
          <CardKind view={view} />　{view.date}
        </span>
      </span>
    </CardFrame>
  );
};
