import type { Metadata, ResolvingMetadata } from 'next';
import { notFound } from 'next/navigation';
import { VisitorLifeEventView } from '@/features/activity/components/visitor-life-event';
import { getVisitorLifeEvent } from '@/features/activity/server/queries';
import { routes } from '@/shared/routes';
import '@/app/_top/layout.css';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { TopGrain } from '@/app/_top/grain';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す
// （https://nextjs.org/docs/messages/blocking-prerender-dynamic）。キャッシュしない
// （specs/004-external-activity/research.md の R14）
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

// メタデータは訪問者向けの DTO の値だけから作る。開発中のページは検索エンジンに載せない
// （https://developers.google.com/search/docs/crawling-indexing/block-indexing）
// openGraph は書くと root layout の値を丸ごと置き換えるため、サイト共通の画像を引き継ぐ
export const generateMetadata = async (
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> => {
  const lifeEvent = await getVisitorLifeEvent((await params).slug);
  if (!lifeEvent) notFound();
  return {
    title: `${lifeEvent.title} | synsk.me`,
    openGraph: { title: lifeEvent.title, images: (await parent).openGraph?.images },
    robots: { index: false },
  };
};

const Page = async ({ params }: Props) => {
  // 無い識別子は `src/proxy.ts` が描画の前に 404 の画面へ移す。読み出しの間に消えた
  // life event はここで 404 にする
  const lifeEvent = await getVisitorLifeEvent((await params).slug);
  if (!lifeEvent) notFound();

  return (
    // 背景はトップと同じ地の色とざらつき
    <div lang="ja" className="relative min-h-svh bg-surface">
      <TopGrain />
      <SiteNav
        section="life event"
        contactPage={routes.lifeEvent(lifeEvent.slug)}
        narrowNav="end"
      />
      {/* 広い画面では、文字を大きくしても両脇のサイト名とナビに重ならないよう、両脇の分（170px ずつ）を空ける */}
      <main className="relative mx-auto min-h-svh max-w-2xl px-4 pt-[124px] pb-[200px] flex flex-col gap-6 lg:max-w-[min(42rem,100vw-340px)] lg:pt-stack-lg lg:pb-[160px]">
        <VisitorLifeEventView lifeEvent={lifeEvent} />
      </main>
      <SiteFooter section="life event" contactPage={routes.lifeEvent(lifeEvent.slug)} />
    </div>
  );
};

export default Page;
