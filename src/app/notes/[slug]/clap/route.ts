import { respondToNoteClap } from '@/features/note/server/clap';

/**
 * 訪問者が note に拍手を送る（specs/003-note の FR-035〜FR-037、contracts/visitor-note.md）。
 * ログインを求めない。送り手ごとの上限と、公開で削除していない note かは `respondToNoteClap` が確かめる
 */
export const POST = async (
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) => {
  const { slug } = await params;
  return respondToNoteClap(slug, request.headers);
};
