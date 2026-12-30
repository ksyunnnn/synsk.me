import { isDashPath } from '@/shared/server/post-limit';

/**
 * エッジのキャッシュに載ったページを、中身が変わりうる操作の後に消す。
 *
 * 消すのは操作ごとではなく Worker の入口で行う。オーナーの書き込みは、どれも `/dash` への POST
 * （Server Action）で届く。Server Action ごとに消す処理を書くと、書き忘れた操作の結果が、
 * 写しの寿命が尽きるまで訪問者に出ない。
 *
 * 写しは vinext の `VinextCachedResponse` が持ち、消せるのも同じ入口だけ
 * （https://developers.cloudflare.com/workers/cache/purge/ の「Tag scope across entrypoints」）。
 */

type PurgeResult = { success: boolean; errors: { code: number; message: string }[] };
type PagesEntrypoint = {
  purge?: (options: { purgeEverything: true }) => Promise<PurgeResult | undefined>;
};
type PagesExports = {
  VinextCachedResponse?: (options: { props: object }) => PagesEntrypoint;
};
type PagesContext = {
  waitUntil: (promise: Promise<unknown>) => void;
  /** vinext が作る入口は、`wrangler types` の型に現れない */
  exports?: object;
};

/** 応答を返した後に、ページの写しを消す要求か */
export const changesPages = (request: Request) =>
  request.method === 'POST' && isDashPath(new URL(request.url).pathname);

/**
 * 消し損ねてからやり直すまでの時間。回数の上限は 1 分に 5 回ずつ戻るので、1 回分が戻る 12 秒より
 * 長くする。応答を返した後に動ける 30 秒に収める
 */
const RETRY_AFTER_MS = 15_000;

const purgeOnce = async (ctx: PagesContext) => {
  // 開発サーバーと単体テストには、ビルドが作る入口が無い
  if (!ctx.exports) return;
  const pages = (ctx.exports as PagesExports).VinextCachedResponse?.({ props: {} });
  // vinext の更新で名前が変わると、写しが消えないまま残る。黙って済ませず、失敗にする
  if (!pages?.purge) throw new Error('写しを持つ入口 VinextCachedResponse が無い');
  const result = await pages.purge({ purgeEverything: true });
  if (result?.success === false) throw new Error(JSON.stringify(result.errors));
};

/**
 * すべてのページの写しを消す。消せなければ、応答を返した後に 1 回だけやり直す。それでも消せなければ
 * 記録に残し、投げない。書き込みは済んでいて、写しは寿命（`FEED_PAGE_CACHE_LIFE`）が尽きれば
 * 返らなくなる。消す回数には上限があり（続けて 25 回、その後は 1 分に 5 回）、超えると失敗する
 */
export const purgePages = async (ctx: PagesContext): Promise<void> => {
  try {
    await purgeOnce(ctx);
  } catch {
    ctx.waitUntil(
      new Promise((resolve) => setTimeout(resolve, RETRY_AFTER_MS))
        .then(() => purgeOnce(ctx))
        .catch((error: unknown) => {
          // 消し損ねを Workers Logs に残す
          // eslint-disable-next-line no-console
          console.error('ページの写しを消せなかった', error);
        }),
    );
  }
};
