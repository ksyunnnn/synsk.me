// トップ（#410）。配置の決まりは src/features/activity/components/top-layout.ts にある
import { TOP_COLORS } from '@/app/_top/colors';
import { TopGrain } from '@/app/_top/grain';
import { TopName } from '@/app/_top/name';
import { TopNav } from '@/app/_top/nav';
import { layoutTop } from '@/features/activity/components/top-layout';
import { TopPage } from '@/features/activity/components/top-page';
import { TopRecent } from '@/features/activity/components/top-recent';
import { toTopCardView } from '@/features/activity/domain/top-card-view';
import { listFeaturedFeedItems, listFeedItems } from '@/features/activity/server/queries';
import { notoSansJp } from '@/lib/fonts';
import '@/app/_top/motion.css';
import '@/app/_top/detail-transition.css';
import { DetailTransition } from '@/app/_top/detail-transition';
import { TopUnfocus } from '@/app/_top/unfocus';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す。D1 から読めない
// ときに 500 を返すため、`loading.tsx` を置かない。キャッシュしない（specs/005-feed/research.md の R9）
export const instant = false;

const Page = async () => {
  const [featured, { items: recent, hasNextPage: hasMore }] = await Promise.all([
    listFeaturedFeedItems(),
    listFeedItems(1),
  ]);
  const { areaA, areaB } = layoutTop(featured.map(toTopCardView));
  return (
    <div
      style={TOP_COLORS}
      className={`${notoSansJp.className} relative min-h-screen bg-[var(--mineral-dust)] font-light text-[var(--carbon-ink)]`}
    >
      <DetailTransition />
      <TopUnfocus />
      {/* 視界の層：動いている間のぼけ（unfocus.tsx）をこの層全体にかける。左右の文字（TopNav）は外に置き、ぼかさない */}
      <div className="top-view relative min-h-screen">
        {/* 地のざらつきは中身の後ろに置き、地にだけかける。カードは自分の紙とざらつきを持つ */}
        <TopGrain />
        <div className="relative mx-auto w-[1440px]">
          <main className="top-field mx-auto w-[725px] pt-[360px]">
            <TopPage arrangement={areaA} name={<TopName />} />

            <div className="mt-[96px]">
              <TopRecent items={recent} hasMore={hasMore} />
            </div>

            <div className="mt-[96px]">
              <TopPage arrangement={areaB} name={<TopName />} />
            </div>

            <footer className="pt-[120px] pb-[120px] text-[12px] text-[var(--tool-grey)]">
              （フッター：中身は決まっていない）
            </footer>
          </main>
        </div>
      </div>
      <TopNav />
    </div>
  );
};

export default Page;
