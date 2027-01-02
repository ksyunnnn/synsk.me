import { activityPhraseOf } from '@/features/activity/domain/activity-phrase';
import type { FeedItem } from '@/features/activity/domain/feed';
import { linkOf, titleOf, type TopLink } from '@/features/activity/domain/top-card-view';

/**
 * activity 1 件の文に出す値。ページを開いた後に読む応答（`GET /activities/recent`）も、この値だけを
 * 返す。秘匿化した職歴・実績は、秘匿化した値で届く（`FeedItem` の決まりをそのまま写す）
 */
export type ActivitySentenceView = {
  before: string;
  title: string;
  after: string;
  link: TopLink | null;
  /** 実績か。題を罫で囲む */
  isProject: boolean;
};

export const toActivitySentence = (item: FeedItem): ActivitySentenceView => {
  const [before, after] = activityPhraseOf(item);
  return {
    before,
    title: titleOf(item),
    after,
    link: linkOf(item),
    isProject: item.type === 'project',
  };
};
