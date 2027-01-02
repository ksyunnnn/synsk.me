import {
  toActivitySentence,
  type ActivitySentenceView,
} from '@/features/activity/domain/activity-sentence';
import type { FeedRepository } from '@/features/activity/domain/feed-repository';

/** 一覧の 1 ページ目を、文に出す値だけにして返す */
export const listRecentSentences = async (deps: {
  feed: Pick<FeedRepository, 'list'>;
}): Promise<ActivitySentenceView[]> => {
  const { items } = await deps.feed.list(1);
  return items.map(toActivitySentence);
};
