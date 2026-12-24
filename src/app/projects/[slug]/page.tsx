import type { Metadata, ResolvingMetadata } from 'next';
import { notFound } from 'next/navigation';
import { VisitorProjectView } from '@/features/project/components/visitor-project';
import { getAdjacentVisitorProjects, getVisitorProject } from '@/features/project/server/queries';
import { otherFeedItems } from '@/features/activity/domain/feed';
import { listFeaturedFeedItems, listFeedItems } from '@/features/activity/server/queries';
import { ConsoleJson } from '@/shared/components/console-json';
import { routes } from '@/shared/routes';
import { BackToTopLink } from '@/shared/components/back-to-top-link';
import '@/app/_top/layout.css';
import '@/app/_top/detail-transition.css';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { DetailTransition } from '@/app/_top/detail-transition';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import { TopGrain } from '@/app/_top/grain';
import { PrintedGlasses } from '@/app/_top/name';
import '@/features/note/components/note-body.css';
import { TopRecent } from '@/features/activity/components/top-recent';
import { ContactEntry } from '@/features/contact/components/contact-entry';
import { ProjectShowcase } from '@/features/project/components/project-showcase';
import { notoSansJp } from '@/lib/fonts';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す
// （https://nextjs.org/docs/messages/blocking-prerender-dynamic）。キャッシュしない
// （specs/001-career-and-project/research.md の R12）
export const instant = false;

// 端を越えて引っ張った所の色（Safari 15〜18）
export const viewport = PUBLIC_VIEWPORT;

type Props = { params: Promise<{ slug: string }> };

/** 読み終えた後に並べる、ほかの中身の数。note の詳細ページと同じ */
const OTHER_ITEM_COUNT = 8;

// メタデータは訪問者向けの DTO の値だけから作る。秘匿化した実績では秘匿化した題になる。
// 開発中のページは検索エンジンに載せない（https://developers.google.com/search/docs/crawling-indexing/block-indexing）
// 代表画像がある実績は、共有したときの画像も代表画像にする。無い実績と、秘匿化した実績は、サイト共通の
// 画像（`src/app/opengraph-image.tsx`）を引き継ぐ。twitter は書くと root layout の値を丸ごと
// 置き換えるため、説明と作者を引き継ぐ
export const generateMetadata = async (
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> => {
  const project = await getVisitorProject((await params).slug);
  if (!project) notFound();
  const cover = project.isMasked ? null : project.cardImageKey;
  const image = cover &&
    !project.isMasked && {
      url: routes.projectMedia(project.slug, cover),
      ...project.dimensions[cover],
    };
  const { twitter } = await parent;
  return {
    title: `${project.title} | synsk.me`,
    openGraph: { title: project.title, ...(image && { images: [image] }) },
    ...(image && {
      twitter: {
        card: 'summary_large_image',
        title: project.title,
        description: twitter?.description ?? undefined,
        creator: twitter?.creator ?? undefined,
        images: [image],
      },
    }),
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

  if (!project.isMasked) {
    return (
      <div
        lang="ja"
        className={`${notoSansJp.className} vt-page relative min-h-svh overflow-x-clip bg-surface font-light text-text`}
      >
        <DetailTransition />
        <TopGrain />
        <SiteNav section="project" contactPage={routes.project(project.slug)} narrowNav="end" />
        <main className="relative pb-[200px] text-sm-body-md leading-sm-body-md md:text-body-md lg:pb-[160px]">
          <ProjectShowcase
            project={project}
            adjacent={adjacent}
            call={
              // トップのメガネが話しかける。吹き出しは、トップのカードと同じ紙の面にする
              <div className="pj-call">
                <PrintedGlasses className="" />
                <p className="pj-bubble">
                  気になることや相談があれば
                  <ContactEntry
                    page={routes.project(project.slug)}
                    className="whitespace-nowrap underline decoration-separator decoration-1 underline-offset-4 hover:decoration-current"
                  >
                    気軽にどうぞ
                  </ContactEntry>
                  。 <span className="whitespace-nowrap">シゴトヲクレ…</span>
                </p>
              </div>
            }
            others={
              <>
                <TopRecent
                  items={otherFeedItems(recent, self).slice(0, OTHER_ITEM_COUNT)}
                  hasMore={false}
                />
                <div className="mt-stack-lg text-body-sm text-text-secondary">
                  <BackToTopLink />
                </div>
              </>
            }
          />
        </main>
      </div>
    );
  }

  return (
    // 背景はトップと同じ地の色とざらつき
    <div lang="ja" className="vt-page relative min-h-svh bg-surface">
      <DetailTransition />
      <TopGrain />
      <SiteNav section="project" contactPage={routes.project(project.slug)} narrowNav="end" />
      {/* 広い画面では、文字を大きくしても両脇のサイト名とナビに重ならないよう、両脇の分（170px ずつ）を空ける */}
      <main className="relative mx-auto max-w-2xl px-4 pt-[124px] pb-[200px] flex flex-col gap-6 lg:max-w-[min(42rem,100vw-340px)] lg:pt-stack-lg lg:pb-[160px]">
        <VisitorProjectView project={project} />
        <BackToTopLink />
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
      <SiteFooter section="project" contactPage={routes.project(project.slug)} />
    </div>
  );
};

export default Page;
