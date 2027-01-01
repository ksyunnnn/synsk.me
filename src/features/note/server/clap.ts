import 'server-only';

import { clapNote } from '@/features/note/application/clap-note';
import { createD1NoteRepository } from '@/features/note/server/d1-note-repository';
import { readEnv } from '@/shared/server/env';
import { createRateLimiter } from '@/shared/server/rate-limit';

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

/** どのキャッシュにも残さない。数は拍手のたびに変わる */
const NO_STORE = { headers: { 'Cache-Control': 'no-store' } };

/** 拍手の数を返す（`GET /notes/{slug}/clap`、contracts/visitor-note.md）。見せない note は 404 */
export const respondWithClapCount = async (slug: string): Promise<Response> => {
  const env = await readEnv();
  const clapCount = await createD1NoteRepository(env.DB).findClapCount(slug);
  return clapCount === null
    ? new Response(null, { ...NO_STORE, status: 404 })
    : Response.json({ clapCount }, NO_STORE);
};

/**
 * 訪問者の拍手の経路（`POST /notes/{slug}/clap`、contracts/visitor-note.md）が呼ぶ組み立て用の
 * 関数（ADR-0030）。
 *
 * 別のサイトのページから送らせた拍手は、D1 を読まずに 403 で断る。
 *
 * 送り手は、Cloudflare が要求に付ける接続元の IP アドレス（`CF-Connecting-IP`）で分け、保存しない。
 * 上限は Workers の Rate Limiting の binding（`CLAP_LIMITER`、`wrangler.jsonc`）が持ち、数えられない
 * ときは拍手を受けない（src/shared/server/rate-limit.ts）
 */
export const respondToNoteClap = async (slug: string, request: Request): Promise<Response> => {
  if (isCrossSite(request)) return new Response(null, { ...NO_STORE, status: 403 });

  const env = await readEnv();
  const result = await clapNote(
    createD1NoteRepository(env.DB),
    createRateLimiter(env.CLAP_LIMITER),
    slug,
    request.headers.get('cf-connecting-ip'),
  );
  if (result.ok) return Response.json({ clapCount: result.clapCount }, NO_STORE);
  return new Response(null, { ...NO_STORE, status: result.reason === 'limited' ? 429 : 404 });
};
