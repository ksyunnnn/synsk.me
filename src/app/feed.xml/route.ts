import { respondWithNoteFeed } from '@/features/note/server/queries';

/** note の RSS（specs/003-note の FR-043）。公開で削除していない note を載せる */
export const GET = async () => respondWithNoteFeed();
