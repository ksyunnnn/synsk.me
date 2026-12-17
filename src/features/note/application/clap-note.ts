import type { NoteRepository } from '@/features/note/domain/note-repository';

/**
 * 送り手ごとの拍手の回数の上限を確かめる。上限の内なら真を返し、その 1 回を数える。本番の実装は
 * src/features/note/server/clap.ts にある
 */
export type ClapLimiter = (senderKey: string) => Promise<boolean>;

/**
 * 訪問者が note に拍手を送る（FR-035〜FR-037）。送り手が分からないときと、送り手ごとの上限を
 * 超えたときは、D1 を読まずに止める（docs/SOFTWARE_DESIGN.md の設計原則 2）
 */
export const clapNote = async (
  notes: NoteRepository,
  allowClap: ClapLimiter,
  slug: string,
  senderKey: string | null,
): Promise<{ ok: true; clapCount: number } | { ok: false; reason: 'limited' | 'not-found' }> => {
  if (senderKey === null || !(await allowClap(senderKey))) return { ok: false, reason: 'limited' };
  const result = await notes.addClap(slug);
  return result.ok ? result : { ok: false, reason: 'not-found' };
};
