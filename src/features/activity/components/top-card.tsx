import type { TopCardView } from '@/features/activity/domain/top-card-view';
import { TopCardStrip } from '@/features/activity/components/top-card-strip';
import { TopCardColumnCaptioned } from '@/features/activity/components/top-card-column-captioned';
import { TopCardLead } from '@/features/activity/components/top-card-lead';
import { TopCardDark } from '@/features/activity/components/top-card-dark';
import { TopCardTextFilled } from '@/features/activity/components/top-card-text-filled';
import { TopCardStacked } from '@/features/activity/components/top-card-stacked';
import { TopCardTextPlain } from '@/features/activity/components/top-card-text-plain';
import { TopCardColumnPortrait } from '@/features/activity/components/top-card-column-portrait';
import { TopCardWideBand } from '@/features/activity/components/top-card-wide-band';
import { TopCardWideSpread } from '@/features/activity/components/top-card-wide-spread';
import { TopCardYear } from '@/features/activity/components/top-card-year';

/** カードの形。枠の決まり（top-layout.ts）が枠ごとに選ぶ */
export type TopCardShape =
  | 'stacked'
  | 'shortStrip'
  | 'tallStrip'
  | 'dark'
  | 'tallDark'
  | 'year'
  | 'tallYear'
  | 'lead'
  | 'wideSpread'
  | 'wideBand'
  | 'textPlain'
  | 'textFilled'
  | 'columnPortrait'
  | 'columnCaptioned';

/** 形の名前から、その形のカードを出す。`width` は高さが中身で決まる形（Text の Plain）が使う */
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
    case 'stacked':
      return <TopCardStacked view={view} />;
    case 'shortStrip':
      return <TopCardStrip view={view} size="short" />;
    case 'tallStrip':
      return <TopCardStrip view={view} size="tall" />;
    case 'dark':
      return <TopCardDark view={view} size="short" />;
    case 'tallDark':
      return <TopCardDark view={view} size="tall" />;
    case 'year':
      return <TopCardYear view={view} size="short" />;
    case 'tallYear':
      return <TopCardYear view={view} size="tall" />;
    case 'lead':
      return <TopCardLead view={view} />;
    case 'wideSpread':
      return <TopCardWideSpread view={view} />;
    case 'wideBand':
      return <TopCardWideBand view={view} />;
    case 'textPlain':
      return <TopCardTextPlain view={view} width={width} />;
    case 'textFilled':
      return <TopCardTextFilled view={view} />;
    case 'columnPortrait':
      return <TopCardColumnPortrait view={view} />;
    case 'columnCaptioned':
      return <TopCardColumnCaptioned view={view} />;
  }
};
