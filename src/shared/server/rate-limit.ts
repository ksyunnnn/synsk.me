import 'server-only';

/**
 * 送り手ごとの回数の上限を確かめる関数を、Workers の Rate Limiting の binding から作る
 * （https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/）。上限の値は
 * `wrangler.jsonc` が持つ。binding が無いときと、数えるのに失敗したときは通さない
 * （docs/SOFTWARE_DESIGN.md の設計原則 2）。使い手は note の拍手、問い合わせ、直近のアクティビティ
 */
export const createRateLimiter =
  (binding: RateLimit | undefined) =>
  async (key: string): Promise<boolean> => {
    if (!binding) return false;
    try {
      return (await binding.limit({ key })).success;
    } catch {
      return false;
    }
  };
