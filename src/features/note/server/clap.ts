import 'server-only';

import { clapNote, type ClapLimiter } from '@/features/note/application/clap-note';
import { createD1NoteRepository } from '@/features/note/server/d1-note-repository';
import { readEnv } from '@/shared/server/env';

/**
 * 訪問者の拍手の経路（`POST /notes/{slug}/clap`、contracts/visitor-note.md）が呼ぶ組み立て用の
 * 関数（ADR-0030）。
 *
 * 送り手は、Cloudflare が要求に付ける接続元の IP アドレス（`CF-Connecting-IP`）で分け、保存しない。
 * 上限は Workers の Rate Limiting の binding（`CLAP_LIMITER`、`wrangler.jsonc`）が持つ
 * （https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/）。binding が無ければ
 * 拍手を受けない（docs/SOFTWARE_DESIGN.md の設計原則 2）。Cloudflare に固有の値は、このファイルの外へ出さない
 */
export const respondToNoteClap = async (slug: string, headers: Headers): Promise<Response> => {
  const env = await readEnv();
  const limiter = env.CLAP_LIMITER;
  const allowClap: ClapLimiter = async (key) =>
    limiter ? (await limiter.limit({ key })).success : false;
  const result = await clapNote(
    createD1NoteRepository(env.DB),
    allowClap,
    slug,
    headers.get('cf-connecting-ip'),
  );
  const init = { headers: { 'Cache-Control': 'no-store' } };
  if (result.ok) return Response.json({ clapCount: result.clapCount }, init);
  return new Response(null, { ...init, status: result.reason === 'limited' ? 429 : 404 });
};
