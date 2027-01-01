import { Fragment } from 'react';
import {
  ActivitySentence,
  SentenceSeparator,
} from '@/features/activity/components/activity-sentence';
import { RECENT_SECTION, RECENT_TEXT } from '@/features/activity/components/recent-section';
import { toActivitySentence } from '@/features/activity/domain/activity-sentence';
import type { FeedItem } from '@/features/activity/domain/feed';
import { routes } from '@/shared/routes';

/**
 * トップの直近のアクティビティ一覧（#410 の刷り込み v15 の一覧、
 * https://github.com/ksyunnnn/synsk.me/issues/410#issuecomment-7550739771 ）。1 段落に流し、両端を揃える
 */

export const TopRecent = ({ items, hasMore }: { items: FeedItem[]; hasMore: boolean }) => (
  <section {...RECENT_SECTION} className={`${RECENT_SECTION.className} ${RECENT_TEXT}`}>
    {items.map((item, index) => (
      <Fragment key={index}>
        {index > 0 && <SentenceSeparator />}
        <ActivitySentence sentence={toActivitySentence(item)} />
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
