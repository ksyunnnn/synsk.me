import 'server-only';

import { toActivitySentence } from '@/features/activity/domain/activity-sentence';
import { listFeedItems } from '@/features/activity/server/queries';

/**
 * 直近のアクティビティを、文に出す値だけで返す（`GET /activities/recent`）。詳細ページが、開いた後に読む。
 * 秘匿化の切り替えが次の要求から効くよう、どのキャッシュにも残さない（#569）
 */
export const respondWithRecentActivities = async (): Promise<Response> => {
  const { items } = await listFeedItems(1);
  return Response.json(
    { sentences: items.map(toActivitySentence) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
};
