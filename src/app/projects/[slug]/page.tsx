import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContactEntry } from '@/features/contact/components/contact-entry';
import { VisitorProjectView } from '@/features/project/components/visitor-project';
import { getAdjacentVisitorProjects, getVisitorProject } from '@/features/project/server/queries';
import { otherFeedItems } from '@/features/activity/domain/feed';
import { listFeaturedFeedItems, listFeedItems } from '@/features/activity/server/queries';
import { ConsoleJson } from '@/shared/components/console-json';
import { routes } from '@/shared/routes';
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
  // トップに表示するアクティビティと直近の一覧から、この実績を除く（FR-050）
  const self = { type: 'project', slug: project.slug } as const;
  const [featured, { items: recent }, adjacent] = await Promise.all([
    listFeaturedFeedItems(),
    listFeedItems(1),
    getAdjacentVisitorProjects(project.slug),
  ]);

  return (
    // 背景はトップと同じ地の色とざらつき
    <div className="vt-page relative min-h-svh bg-surface">
      <DetailTransition />
      <TopGrain />
      <main className="relative mx-auto max-w-2xl px-4 py-12 flex flex-col gap-6">
        <BackToTopLink />
        <VisitorProjectView project={project} />
        <ContactEntry
          page={routes.project(project.slug)}
          className="self-start underline underline-offset-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          この実績について相談する
        </ContactEntry>
        {/* 見せ方を決めるまで、画面に描かずにコンソールへ出す（#473・#475） */}
        <ConsoleJson
          label="実績のページに添える情報"
          value={{
            kinds: project.kinds,
            responsibilities: project.responsibilities,
            adjacent,
            featuredItems: otherFeedItems(featured, self),
            recentItems: otherFeedItems(recent, self),
          }}
        />
      </main>
    </div>
  );
};

export default Page;
