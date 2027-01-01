import { cacheLife } from 'next/cache';
import { notFound } from 'next/navigation';
import { VisitorLifeEventView } from '@/features/activity/components/visitor-life-event';
import { getVisitorLifeEvent } from '@/features/activity/server/queries';
import { PAGE_CACHE_LIFE } from '@/shared/domain/page-cache';
import { routes } from '@/shared/routes';
import '@/app/_top/layout.css';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { TopGrain } from '@/app/_top/grain';

// `'use cache'` は、識別子だけを受け取る部品に付ける。ページに付けると、vinext は検索の値も
// キャッシュの鍵に含め、応答を載せない
export const LifeEventContent = async ({ slug }: { slug: string }) => {
  'use cache';
  cacheLife(PAGE_CACHE_LIFE);
  // 無い識別子は `src/proxy.ts` が描画の前に 404 の画面へ移す。読み出しの間に消えた
  // life event はここで 404 にする
  const lifeEvent = await getVisitorLifeEvent(slug);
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
