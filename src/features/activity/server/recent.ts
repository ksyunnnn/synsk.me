import 'server-only';

import { listRecentSentences } from '@/features/activity/application/list-recent-sentences';
import { createActivityDeps } from '@/features/activity/server/queries';
import { readEnv } from '@/shared/server/env';
import { createRateLimiter } from '@/shared/server/rate-limit';

const NO_STORE = { headers: { 'Cache-Control': 'no-store' } };

/**
 * 直近のアクティビティを、文に出す値だけで返す（`GET /activities/recent`）。詳細ページが、開いた後に読む。
 * 秘匿化の切り替えが次の要求から効くよう、どのキャッシュにも残さない（#569）。要求のたびに一覧の全行を読むので、
 * 送り手ごとに回数の上限を設ける
 */
export const respondWithRecentActivities = async (request: Request): Promise<Response> => {
  const { RECENT_ACTIVITIES_LIMITER } = await readEnv();
  const isWithinLimit = createRateLimiter(RECENT_ACTIVITIES_LIMITER);
  const sender = request.headers.get('cf-connecting-ip');
  if (sender === null || !(await isWithinLimit(sender)))
    return new Response(null, { ...NO_STORE, status: 429 });

  const sentences = await listRecentSentences(await createActivityDeps());
  return Response.json({ sentences }, NO_STORE);
};
