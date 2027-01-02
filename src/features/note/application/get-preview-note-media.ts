import type { NoteId } from '@/features/note/domain/note';
import type { NoteRepository } from '@/features/note/domain/note-repository';
import type { Author } from '@/shared/domain/author';
import type { MediaAccess } from '@/shared/domain/media';

/**
 * 見た目の確認の画面（`/dash/notes/{uid}/preview`）と編集の画面で、note の画像を見せてよいか
 * （docs/REQUIREMENTS.md の FR-13、specs/003-note/research.md の R15）。オーナーにだけ、確認している
 * 版（最も新しい版）の本文が指す画像・代表画像・その note に足した画像を `restricted`（どのキャッシュにも
 * 残さない、NFR-09）で見せる。それ以外は `hidden`。訪問者の経路の確かめ（get-visitor-note-media.ts）は変えない
 */
export const getPreviewNoteMedia = async (
  notes: NoteRepository,
  author: Author | null,
  id: NoteId,
  storageKey: string,
): Promise<MediaAccess> => {
  if (!author) return 'hidden';
  const preview = await notes.findPreview(id);
  if (!preview) return 'hidden';
  if (preview.media.includes(storageKey)) return 'restricted';
  if (preview.cardImage.kind === 'media' && preview.cardImage.storageKey === storageKey)
    return 'restricted';
  // 編集の画面は、足したばかりでまだ保存した本文に無い画像も出す
  const note = await notes.findForEdit(id);
  return note?.mediaStorageKeys.includes(storageKey) ? 'restricted' : 'hidden';
};
