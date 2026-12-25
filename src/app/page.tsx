// トップ（#410）。配置の決まりは src/features/activity/components/top-layout.ts にある
import { cacheLife } from 'next/cache';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import { TopGrain } from '@/app/_top/grain';
import { TopName } from '@/app/_top/name';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { layoutTop } from '@/features/activity/components/top-layout';
import { TopPage } from '@/features/activity/components/top-page';
import { TopRecent } from '@/features/activity/components/top-recent';
import { toTopCardView } from '@/features/activity/domain/top-card-view';
import { FEED_PAGE_CACHE_LIFE } from '@/features/activity/domain/limits';
import { listFeaturedFeedItems, listFeedItems } from '@/features/activity/server/queries';
import { notoSansJp } from '@/lib/fonts';
import '@/app/_top/layout.css';
import '@/app/_top/motion.css';
import '@/app/_top/detail-transition.css';
import { DetailTransition } from '@/app/_top/detail-transition';
import { TopUnfocus } from '@/app/_top/unfocus';
import { TopReflow } from '@/app/_top/reflow';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す。D1 から読めない
// ときに 500 を返すため、`loading.tsx` を置かない。エッジのキャッシュに載せる（specs/005-feed/research.md の R9）
export const instant = false;

// 端を越えて引っ張った所の色（Safari 15〜18）
export const viewport = PUBLIC_VIEWPORT;

const Page = async () => {
  'use cache';
  cacheLife(FEED_PAGE_CACHE_LIFE);
  const [featured, { items: recent, hasNextPage: hasMore }] = await Promise.all([
    listFeaturedFeedItems(),
    listFeedItems(1),
  ]);
  const { areaA, areaB, narrowA, narrowB } = layoutTop(featured.map(toTopCardView));
  return (
    // 境目の動きで、カードやナビが一瞬だけ画面の外から来る。ページが横に広がると、iOS の Safari が全体を縮めて収めようと
    // するので、はみ出した分は切り取る
    <div
      className={`${notoSansJp.className} relative min-h-screen overflow-x-clip bg-surface font-light text-text`}
    >
      <DetailTransition />
      {/* 地のざらつきは中身の後ろに置き、地にだけかける。カードは自分の紙とざらつきを持つ */}
      <TopGrain />
      {/* 視界の層。その上に unfocus のぼけの膜（TopUnfocus）を重ね、左右の文字（SiteNav）は膜の上に置く */}
      <div className="top-view relative min-h-screen">
        <div className="relative">
          {/* 2 列と 3 列は組み方が違うので両方を出し、画面の幅で片方だけを見せる（layout.css） */}
          <main className="top-field mx-auto w-[min(var(--spacing-sm-sheet),100%-2*var(--top-gutter))] pt-[var(--top-pad)] md:w-[min(var(--spacing-md-sheet),100%-2*var(--top-gutter))]">
            <div className="top-wide hidden md:block">
              <TopPage arrangement={areaA} name={<TopName />} />
            </div>
            <div className="top-narrow md:hidden">
              <TopPage arrangement={narrowA} name={<TopName />} />
            </div>

            <div className="mt-stack-lg">
              <TopRecent items={recent} hasMore={hasMore} />
            </div>

            <div className="mt-stack-lg">
              <div className="top-wide hidden md:block">
                <TopPage arrangement={areaB} name={<TopName />} />
              </div>
              <div className="top-narrow md:hidden">
                <TopPage arrangement={narrowB} name={<TopName />} />
              </div>
            </div>

            {/* フッターとの間の余白 */}
            <div aria-hidden className="pt-[120px] pb-[120px]" />
          </main>
        </div>
      </div>
      <TopUnfocus />
      {/* 画面の端に置く字は、ぼけの膜の手前に出す。ナビはフッターより前に置く。フッターの ABOUT・CONTACT は、ページの
          終わりに着くまで隠れているので、後に置くと Tab でどちらの ABOUT・CONTACT も通らない */}
      <SiteNav />
      <SiteFooter />
      <TopReflow />
    </div>
  );
};

export default Page;
