import type { Metadata } from 'next';
import { cacheLife } from 'next/cache';
import type { CSSProperties } from 'react';
import '@/app/_top/layout.css';
import '@/app/activities/activities.css';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { SourceFilter, filterSourceOf } from '@/app/activities/source-filter';
import { TopGrain } from '@/app/_top/grain';
import { TouchGlass } from '@/app/_touch-glass';
import { TopUnfocus } from '@/app/_top/unfocus';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import {
  ActivitySentence,
  SentenceSeparator,
} from '@/features/activity/components/activity-sentence';
import { groupByYear } from '@/features/activity/domain/feed';
import { FEED_PAGE_CACHE_LIFE } from '@/features/activity/domain/limits';
import { listAllFeedItems } from '@/features/activity/server/queries';
import { notoSansJp } from '@/lib/fonts';
import { routes } from '@/shared/routes';

// 要求時のデータ（D1）を `<Suspense>` の外で読む。トップと同じくエッジのキャッシュに載せる
export const instant = false;

// 開発中のページは検索エンジンに載せない
export const metadata: Metadata = {
  title: 'activity | synsk.me',
  robots: { index: false, follow: false },
};

export const viewport = PUBLIC_VIEWPORT;

/** 絞り込みで透ける順をばらす遅れ。0〜216ms を、隣どうしが揃わないように割り振る */
const fadeDelay = (index: number) =>
  ({ '--fade-delay': `${((index * 7) % 10) * 24}ms` }) as CSSProperties;

/** すべての activity の一覧（#503）。トップの段落と同じ文を、年を挟みながら 1 つの段落に流し込む */
const Page = async () => {
  'use cache';
  cacheLife(FEED_PAGE_CACHE_LIFE);
  const items = await listAllFeedItems();
  const years = groupByYear(items);
  return (
    <div
      lang="ja"
      className={`${notoSansJp.className} relative min-h-svh overflow-x-clip bg-surface font-light text-text`}
    >
      <TopGrain />
      <TouchGlass />
      <main className="activities relative min-h-svh text-justify font-recent text-recent">
        <h1 className="sr-only">アクティビティ</h1>
        <SourceFilter items={items} />
        {years.map(({ year, items }) => (
          <section key={year} className="inline">
            {/* 年は行の高さを変えない。前の間は空白の字で空け、行の頭に来たときに消えるようにする。
                上の行の下線と囲みに触れないよう、4px 下げて行の中央に置く */}
            <span className="text-headline-md leading-[0]"> </span>
            <h2 className="relative top-[4px] mr-stack-sm inline text-headline-md leading-[0] text-text-secondary">
              {year}
            </h2>
            {items.map((item, index) => (
              <span key={index} style={fadeDelay(index)}>
                {index > 0 && (
                  <span className="activities-fade is-separator">
                    <SentenceSeparator />
                  </span>
                )}
                <span className="activities-fade" data-source={filterSourceOf(item)}>
                  <ActivitySentence item={item} />
                </span>
              </span>
            ))}
          </section>
        ))}
      </main>
      <TopUnfocus touch="edges" within="var(--activities-unfocus)" />
      <SiteNav section="activity" contactPage={routes.activities} isNarrowNamePinned />
      <SiteFooter section="activity" contactPage={routes.activities} />
    </div>
  );
};

export default Page;
