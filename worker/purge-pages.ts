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
type PagesContext = {
  exports?: { VinextCachedResponse?: (options: { props: object }) => PagesEntrypoint };
};

/** 応答を返した後に、ページの写しを消す要求か */
export const changesPages = (request: Request) =>
  request.method === 'POST' && isDashPath(new URL(request.url).pathname);

/**
 * すべてのページの写しを消す。消せなくても投げない。書き込みは済んでいて、写しは寿命が尽きれば
 * 作り直される。消す回数には上限があり（続けて 25 回、その後は 1 分に 5 回）、超えると失敗する
 */
export const purgePages = async (ctx: unknown): Promise<void> => {
  try {
    const pages = (ctx as PagesContext).exports?.VinextCachedResponse?.({ props: {} });
    const result = await pages?.purge?.({ purgeEverything: true });
    if (result?.success === false) throw new Error(JSON.stringify(result.errors));
  } catch (error) {
    // 消し損ねを Workers Logs に残す
    // eslint-disable-next-line no-console
    console.error('ページの写しを消せなかった', error);
  }
};
