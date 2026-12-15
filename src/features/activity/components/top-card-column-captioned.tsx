import type { TopCardView } from '@/features/activity/domain/top-card-view';
import {
  CardFrame,
  CardImage,
  CardExternal,
  META_LATIN,
  PRINT,
  VERTICAL,
  withMonoEmoji,
} from '@/features/activity/components/top-card-parts';

/**
 * Column の Captioned のカード。左に縦組みの題、右に画像。外部の activity は画像の下に 1 文を添え、
 * ほかの種類は画像を下端まで伸ばす
 */
export const TopCardColumnCaptioned = ({ view }: { view: TopCardView }) => (
  <CardFrame view={view}>
    <span className="relative block h-[300px] w-[225px] overflow-hidden">
      <span className={`absolute top-0 left-0 h-[300px] text-[24px] leading-[1.4] ${VERTICAL}`}>
        {withMonoEmoji(view.title)}
      </span>
      <span
        className="absolute top-0 right-0 w-[170px] overflow-hidden bg-[var(--pressed-dust)]"
        style={{ height: view.external === null ? 300 : 227 }}
      >
        {view.image !== null && (
          <CardImage
            src={view.image}
            className={`absolute inset-0 h-full w-full object-cover ${PRINT}`}
          />
        )}
      </span>
      <CardExternal
        view={view}
        className={`absolute top-[239px] right-0 left-[55px] ${META_LATIN}`}
      />
    </span>
  </CardFrame>
);
