import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LinkPreviewRefetchForm } from '@/features/note/components/link-preview-refetch-form';
import { refetchLinkPreview } from '@/features/note/server/actions';
import { xPostIdOf } from '@/features/note/domain/x-post';
import { getNotePreview, getPreviewAdjacentNotes } from '@/features/note/server/queries';
import { SavedNotice } from '@/shared/components/saved-notice';
import { TextLink } from '@/shared/components/text-link';
import { readMarkdown } from '@/shared/domain/markdown';
import { routes } from '@/shared/routes';
import { NotePage } from '@/app/notes/_note-page';

// 要求時のデータ（オーナーの確認と D1）を `<Suspense>` の外で読み、描画を終えてから
// 応答を返す（https://nextjs.org/docs/messages/blocking-prerender-dynamic）
export const instant = false;

export const metadata: Metadata = { title: '本番の見た目 | synsk.me' };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ refetched?: string | string[] }>;
};

/**
 * 公開したときの見た目（REQUIREMENTS.md の FR-13、specs/003-note/research.md の R15）。最も新しい版を、
 * 訪問者のページと同じ部品で、状態と削除に関わらず描く。
 *
 * 管理画面の枠（`src/app/dash/layout.tsx`）の中では幅・背景・書体が訪問者のページと変わるので、Route
 * Groups で枠の外に置く（https://nextjs.org/docs/app/api-reference/file-conventions/route-groups ）。
 * URL は `/dash` の下のままで、オーナーの確認は変わらない。管理の操作は下端の帯にまとめ、ページには
 * 混ぜない
 */
const Page = async ({ params, searchParams }: Props) => {
  const { id } = await params;
  const { refetched } = await searchParams;
  // オーナーでなければ、読む前に 403 になる
  const note = await getNotePreview(id);
  if (!note) notFound();
  const adjacent = await getPreviewAdjacentNotes(id);
  const urls = readMarkdown(note.body).urlLines.filter((url) => xPostIdOf(url) === null);
  const titles = new Map(note.linkPreviews.map(({ url, title }) => [url, title]));

  return (
    <>
      <NotePage
        // 一度も公開していない note には、開いた時点で公開したときの日時を出す
        note={{ ...note, publishedAt: note.publishedAt ?? new Date().toISOString() }}
        adjacent={adjacent}
        previewMediaBase={routes.dash.notes.previewMediaBase(id)}
      />
      {/* ページの終わりが帯に隠れないよう、帯の高さだけ空ける */}
      <div aria-hidden className="h-20 bg-surface" />
      <aside
        aria-label="見た目の確認"
        className="palette-dash fixed inset-x-4 bottom-4 z-50 mx-auto flex max-h-[60dvh] max-w-2xl flex-col gap-2 overflow-y-auto rounded-2xl bg-dash-surface px-5 py-3 text-dash-small shadow-lg ring-1 ring-dash-separator"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <p>最後に保存した内容の、本番の見た目です</p>
          <TextLink href={routes.dash.notes.row(id)}>編集に戻る</TextLink>
        </div>
        {refetched === '1' && (
          <SavedNotice key={JSON.stringify(note.linkPreviews)} flags={['refetched']} keepScroll>
            参照先の情報を取り直しました
          </SavedNotice>
        )}
        {urls.length > 0 && (
          <details>
            <summary className="w-fit cursor-pointer">
              リンクカードの情報（{urls.length} 件）
            </summary>
            <ul className="mt-2 flex flex-col gap-3">
              {urls.map((url) => (
                <li key={url} className="flex flex-col gap-1">
                  <span className="break-all">{titles.get(url) ?? url}</span>
                  <LinkPreviewRefetchForm action={refetchLinkPreview} noteUid={id} url={url} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </aside>
    </>
  );
};

export default Page;
