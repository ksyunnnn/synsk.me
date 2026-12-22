import type { Metadata } from 'next';
import { Fragment } from 'react';
import '@/app/_top/layout.css';
import '@/app/activities/activities.css';
import { SiteNav } from '@/app/_site-nav';
import { TopGrain } from '@/app/_top/grain';
import { TopUnfocus } from '@/app/_top/unfocus';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import {
  ActivitySentence,
  SentenceSeparator,
} from '@/features/activity/components/activity-sentence';
import { groupByYear } from '@/features/activity/domain/feed';
import { listAllFeedItems } from '@/features/activity/server/queries';
import { notoSansJp } from '@/lib/fonts';

// 要求時のデータ（D1）を `<Suspense>` の外で読む。トップと同じくキャッシュしない
export const instant = false;

// 開発中のページは検索エンジンに載せない
export const metadata: Metadata = {
  title: 'activity | synsk.me',
  robots: { index: false, follow: false },
};

export const viewport = PUBLIC_VIEWPORT;

/** すべての activity の一覧（#503）。トップの段落と同じ文を、年を挟みながら 1 つの段落に流し込む */
const Page = async () => {
  const years = groupByYear(await listAllFeedItems());
  return (
    <div
      lang="ja"
      className={`${notoSansJp.className} relative min-h-svh overflow-x-clip bg-surface font-light text-text`}
    >
      <TopGrain />
      <main className="activities relative text-justify font-recent text-recent">
        <h1 className="sr-only">アクティビティ</h1>
        {years.map(({ year, items }) => (
          <section key={year} className="inline">
            {/* 年は行の高さを変えない。前の間は空白の字で空け、行の頭に来たときに消えるようにする */}
            <span className="text-[24px] leading-[0]"> </span>
            <h2 className="mr-[8px] inline text-[24px] leading-[0] text-text-secondary">{year}</h2>
            {items.map((item, index) => (
              <Fragment key={index}>
                {index > 0 && <SentenceSeparator />}
                <ActivitySentence item={item} />
              </Fragment>
            ))}
          </section>
        ))}
      </main>
      <TopUnfocus within="var(--activities-unfocus)" />
      <SiteNav section="activity" narrowNav="end" />
    </div>
  );
};

export default Page;
