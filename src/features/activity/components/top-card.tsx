import type { TopCardView } from '@/features/activity/domain/top-card-view';
import { TopBandCard } from '@/features/activity/components/top-band-card';
import { TopCaptionedImageCard } from '@/features/activity/components/top-captioned-image-card';
import { TopDarkCard } from '@/features/activity/components/top-dark-card';
import { TopFilledTextCard } from '@/features/activity/components/top-filled-text-card';
import { TopPhotoCard } from '@/features/activity/components/top-photo-card';
import { TopRuledTextCard } from '@/features/activity/components/top-ruled-text-card';
import { TopTallImageCard } from '@/features/activity/components/top-tall-image-card';
import { TopWideBandCard } from '@/features/activity/components/top-wide-band-card';
import { TopWideImageCard } from '@/features/activity/components/top-wide-image-card';
import { TopYearCard } from '@/features/activity/components/top-year-card';

/** カードの形。枠の決まり（top-layout.ts）が枠ごとに選ぶ */
export type TopCardShape =
  | 'photo'
  | 'shortBand'
  | 'tallBand'
  | 'dark'
  | 'year'
  | 'wideImage'
  | 'wideBand'
  | 'ruledText'
  | 'filledText'
  | 'tallImage'
  | 'captionedImage';

/** 形の名前から、その形のカードを出す。`width` は高さが中身で決まる形（罫の上の文字）が使う */
export const TopCard = ({
  shape,
  view,
  width,
}: {
  shape: TopCardShape;
  view: TopCardView;
  width: number;
}) => {
  switch (shape) {
    case 'photo':
      return <TopPhotoCard view={view} />;
    case 'shortBand':
      return <TopBandCard view={view} size="short" />;
    case 'tallBand':
      return <TopBandCard view={view} size="tall" />;
    case 'dark':
      return <TopDarkCard view={view} />;
    case 'year':
      return <TopYearCard view={view} />;
    case 'wideImage':
      return <TopWideImageCard view={view} />;
    case 'wideBand':
      return <TopWideBandCard view={view} />;
    case 'ruledText':
      return <TopRuledTextCard view={view} width={width} />;
    case 'filledText':
      return <TopFilledTextCard view={view} />;
    case 'tallImage':
      return <TopTallImageCard view={view} />;
    case 'captionedImage':
      return <TopCaptionedImageCard view={view} />;
  }
};
