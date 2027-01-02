import { LinkCard } from '@/features/note/components/link-card';
import { XPost } from '@/features/note/components/x-post';
import type { VisitorLinkPreview } from '@/features/note/domain/note';
import { xPostIdOf } from '@/features/note/domain/x-post';

/** URL だけの段落を描く。X の投稿は埋め込み、ほかの URL は URL カードにする（research.md の R13） */
export const UrlLine = ({ url, preview }: { url: string; preview?: VisitorLinkPreview }) => {
  const postId = xPostIdOf(url);
  return postId === null ? (
    <LinkCard url={url} preview={preview} />
  ) : (
    <XPost key={postId} id={postId} url={url} />
  );
};
