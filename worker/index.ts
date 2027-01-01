import handler from 'vinext/server/fetch-handler';
import { rejectLargePublicPost } from '@/shared/server/post-limit';
import { changesPages, purgePages } from './purge-pages';
import { runScheduled } from './scheduled';

/**
 * Worker の入口。要求は vinext の fetch ハンドラに任せる。
 * `/dash` の外への大きい POST は、vinext に渡す前に拒む（src/shared/server/post-limit.ts）。
 * 定期実行（Cron Triggers）は worker/scheduled.ts に任せる。オーナーの操作と定期実行の後に、
 * エッジのキャッシュに載ったページを消す（worker/purge-pages.ts）。
 *
 * vinext は、自前の入口から fetch ハンドラを呼ぶ形を示す
 * （`vinext/dist/server/fetch-handler.js` の注記）。
 */
const worker = {
  ...handler,
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const rejected = rejectLargePublicPost(request);
    // 拒んだ要求の本文は読まずに捨てる。読み残すと、手元の workerd が接続を切ることがある
    if (rejected) await request.body?.cancel();
    try {
      return rejected ?? (await handler.fetch(request, env, ctx));
    } finally {
      // 書き込んだ後に投げた操作でも消す
      if (!rejected && changesPages(request)) await purgePages(ctx);
    }
  },
  async scheduled(controller: ScheduledController, _env: Cloudflare.Env, ctx: ExecutionContext) {
    try {
      await runScheduled(controller.scheduledTime);
    } finally {
      await purgePages(ctx);
    }
  },
};

export default worker;
