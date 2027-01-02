import { cacheLife } from 'next/cache';
import { notFound } from 'next/navigation';
import { getAdjacentVisitorNotes, getVisitorNote } from '@/features/note/server/queries';
import { PAGE_CACHE_LIFE } from '@/shared/domain/page-cache';
import { NotePage } from '@/app/notes/_note-page';

// `'use cache'` は、識別子だけを受け取る部品に付ける。ページに付けると、vinext は検索の値も
// キャッシュの鍵に含め、応答を載せない
export const NoteContent = async ({ slug }: { slug: string }) => {
  'use cache';
  cacheLife(PAGE_CACHE_LIFE);
  // 訪問者に見せない識別子は `src/proxy.ts` が描画の前に 404 の画面へ移す。読み出しの間に
  // 下書きに戻した・削除した note はここで 404 にする
  const note = await getVisitorNote(slug);
  if (!note) notFound();
  return <NotePage note={note} adjacent={await getAdjacentVisitorNotes(note.slug)} />;
};
