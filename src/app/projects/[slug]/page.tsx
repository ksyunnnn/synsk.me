import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { VisitorProjectView } from '@/features/project/components/visitor-project';
import { getVisitorProject } from '@/features/project/server/queries';
import { ConsoleJson } from '@/shared/components/console-json';
import { BackToTopLink } from '@/shared/components/back-to-top-link';
import '@/app/_top/detail-transition.css';
import { DetailTransition } from '@/app/_top/detail-transition';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import { TopGrain } from '@/app/_top/grain';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す
// （https://nextjs.org/docs/messages/blocking-prerender-dynamic）。キャッシュしない
// （specs/001-career-and-project/research.md の R12）
export const instant = false;

// 端を越えて引っ張った所の色（Safari 15〜18）
export const viewport = PUBLIC_VIEWPORT;

type Props = { params: Promise<{ slug: string }> };

// メタデータは訪問者向けの DTO の値だけから作る。秘匿化した実績では秘匿化した題になる。
// 開発中のページは検索エンジンに載せない（https://developers.google.com/search/docs/crawling-indexing/block-indexing）
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const project = await getVisitorProject((await params).slug);
  if (!project) notFound();
  return {
    title: `${project.title} | synsk.me`,
    openGraph: { title: project.title },
    robots: { index: false },
  };
};

const Page = async ({ params }: Props) => {
  // 無い識別子は `src/proxy.ts` が描画の前に 404 の画面へ移す。読み出しの間に消えた
  // 実績はここで 404 にする
  const project = await getVisitorProject((await params).slug);
  if (!project) notFound();

  return (
    // 背景はトップと同じ地の色とざらつき
    <div className="vt-page relative min-h-svh bg-surface">
      <DetailTransition />
      <TopGrain />
      <main className="relative mx-auto max-w-2xl px-4 py-12 flex flex-col gap-6">
        <BackToTopLink />
        <VisitorProjectView project={project} />
        {/* 見せ方を決めるまで、画面に描かずにコンソールへ出す（#473） */}
        <ConsoleJson
          label="実績のページに添える情報"
          value={{ responsibilities: project.responsibilities }}
        />
      </main>
    </div>
  );
};

export default Page;
