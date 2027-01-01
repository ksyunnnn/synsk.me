import { respondToNoteClap, respondWithClapCount } from '@/features/note/server/clap';

type Context = { params: Promise<{ slug: string }> };

/** 拍手の数。note のページはキャッシュから返るため、ページを開いた後に読む */
export const GET = async (_request: Request, { params }: Context) =>
  respondWithClapCount((await params).slug);

/**
 * 訪問者が note に拍手を送る（specs/003-note の FR-035〜FR-037、contracts/visitor-note.md）。
 * ログインを求めない。送り手ごとの上限と、公開で削除していない note かは `respondToNoteClap` が確かめる
 */
export const POST = async (request: Request, { params }: Context) =>
  respondToNoteClap((await params).slug, request);
