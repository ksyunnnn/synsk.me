import { Fragment } from 'react';
import {
  ActivitySentence,
  SentenceSeparator,
} from '@/features/activity/components/activity-sentence';
import type { FeedItem } from '@/features/activity/domain/feed';
import { routes } from '@/shared/routes';

/**
 * トップの直近のアクティビティ一覧（#410 の刷り込み v15 の一覧、
 * https://github.com/ksyunnnn/synsk.me/issues/410#issuecomment-7550739771 ）。1 段落に流し、両端を揃える
 */

/** 上下の印：中央に、24px の短い罫を文字から 18px 離して置く */
const MARKS =
  'before:absolute before:-top-[18px] before:left-[calc(50%-12px)] before:h-px before:w-[24px] before:bg-separator after:absolute after:-bottom-[18px] after:left-[calc(50%-12px)] after:h-px after:w-[24px] after:bg-separator';

export const TopRecent = ({ items, hasMore }: { items: FeedItem[]; hasMore: boolean }) => (
  <section
    aria-label="直近のアクティビティ"
    className={`relative text-justify font-recent text-recent ${MARKS}`}
  >
    {items.map((item, index) => (
      <Fragment key={index}>
        {index > 0 && <SentenceSeparator />}
        <ActivitySentence item={item} />
      </Fragment>
    ))}
    {hasMore && (
      <a
        href={routes.activities}
        className="ml-[4px] text-label-sm whitespace-nowrap text-text-secondary hover:text-text"
      >
        … もっと見る
      </a>
    )}
  </section>
);
