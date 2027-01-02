import type { NoteDeps } from '@/features/note/application/deps';
import type { NoteId, NotePreview } from '@/features/note/domain/note';
import { xPostIdOf } from '@/features/note/domain/x-post';
import { readMarkdown } from '@/shared/domain/markdown';

/**
 * 公開したときの見た目を確かめる形（REQUIREMENTS.md の FR-13、research.md の R15）。最も新しい版を、
 * 状態と削除に関わらず詰める。無い id なら null。
 *
 * URL だけの段落のうち、参照先の情報（`link_preview`）を持たない URL を、描く前に取って書く
 * （U9 の決定、research.md の R13）。訪問者の表示では取らない（FR-028）。取れなかった URL は
 * 書かず、次に見た目の確認を開いたときに取り直す。書けなかった情報があっても見た目の確認は返す
 * （原則 4）。X の投稿は埋め込みで見せ、参照先の情報を使わないため取らない
 */
export const getNotePreview = async (
  { notes, fetchLinkPreviews }: Pick<NoteDeps, 'notes' | 'fetchLinkPreviews'>,
  id: NoteId,
  now: string,
): Promise<NotePreview | null> => {
  const preview = await notes.findPreview(id);
  if (preview === null) return null;

  const { urlLines } = readMarkdown(preview.body);
  const known = new Map(preview.linkPreviews.map((link) => [link.url, link]));
  const missing = urlLines.filter((url) => !known.has(url) && xPostIdOf(url) === null);
  if (missing.length === 0) return preview;

  const fetched = await fetchLinkPreviews(missing);
  await Promise.allSettled(
    fetched.map((link) => notes.saveLinkPreview({ ...link, fetchedAt: now })),
  );
  for (const link of fetched) known.set(link.url, link);
  return { ...preview, linkPreviews: urlLines.flatMap((url) => known.get(url) ?? []) };
};
