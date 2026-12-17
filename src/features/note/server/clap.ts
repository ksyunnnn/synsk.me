import 'server-only';

import { clapNote, type ClapLimiter } from '@/features/note/application/clap-note';
import { createD1NoteRepository } from '@/features/note/server/d1-note-repository';
import { readEnv } from '@/shared/server/env';

/**
 * 別のサイトのページが、そのページを開いた人のブラウザから送らせた要求か。ブラウザが付ける
 * `Sec-Fetch-Site` を先に見て、付いていなければ `Origin` を見る。どちらも無い要求（ブラウザの外から
 * 送られたもの）は別のサイトとみなさず、送り手ごとの上限に任せる
 */
const isCrossSite = (request: Request) => {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite !== null) return fetchSite !== 'same-origin';
  const origin = request.headers.get('origin');
  return origin !== null && origin !== new URL(request.url).origin;
};

/**
 * 訪問者の拍手の経路（`POST /notes/{slug}/clap`、contracts/visitor-note.md）が呼ぶ組み立て用の
 * 関数（ADR-0030）。
 *
 * 別のサイトのページから送らせた拍手は、D1 を読まずに 403 で断る。
 *
 * 送り手は、Cloudflare が要求に付ける接続元の IP アドレス（`CF-Connecting-IP`）で分け、保存しない。
 * 上限は Workers の Rate Limiting の binding（`CLAP_LIMITER`、`wrangler.jsonc`）が持つ
 * （https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/）。binding が無いときと、
 * 数えるのに失敗したときは拍手を受けない（docs/SOFTWARE_DESIGN.md の設計原則 2）。Cloudflare に
 * 固有の値は、このファイルの外へ出さない
 */
export const respondToNoteClap = async (slug: string, request: Request): Promise<Response> => {
  const init = { headers: { 'Cache-Control': 'no-store' } };
  if (isCrossSite(request)) return new Response(null, { ...init, status: 403 });

  const env = await readEnv();
  const limiter = env.CLAP_LIMITER;
  const allowClap: ClapLimiter = async (key) => {
    if (!limiter) return false;
    try {
      return (await limiter.limit({ key })).success;
    } catch {
      return false;
    }
  };
  const result = await clapNote(
    createD1NoteRepository(env.DB),
    allowClap,
    slug,
    request.headers.get('cf-connecting-ip'),
  );
  if (result.ok) return Response.json({ clapCount: result.clapCount }, init);
  return new Response(null, { ...init, status: result.reason === 'limited' ? 429 : 404 });
};
