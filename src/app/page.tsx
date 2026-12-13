// トップ（#410）。配置の決まりは src/features/activity/components/top-layout.ts にある
import { TopActivityList } from '@/features/activity/components/top-activity-list';
import { TopCard } from '@/features/activity/components/top-card';
import { TOP_COLORS } from '@/features/activity/components/top-colors';
import { TopGrain } from '@/features/activity/components/top-grain';
import { NAME_SLOT, type PlacedCard, layoutTop } from '@/features/activity/components/top-layout';
import { TopNameCard } from '@/features/activity/components/top-name-card';
import { TopSideBars } from '@/features/activity/components/top-side-bars';
import { TopSlots } from '@/features/activity/components/top-slots';
import { toTopCardView } from '@/features/activity/domain/top-card-view';
import { listFeaturedFeedItems, listFeedItems } from '@/features/activity/server/queries';
import { notoSansJp } from '@/lib/fonts';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す。D1 から読めない
// ときに 500 を返すため、`loading.tsx` を置かない。キャッシュしない（specs/005-feed/research.md の R9）
export const instant = false;

const cardsOf = (cards: PlacedCard[]) =>
  cards.map(({ slot, shape, view }, index) => (
    <TopCard key={index} shape={shape} view={view} width={slot.width} />
  ));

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
      {/* 地のざらつきは中身の後ろに置き、地にだけかける。カードは自分の紙とざらつきを持つ */}
      <TopGrain />
      <div className="relative mx-auto w-[1440px]">
        <main className="mx-auto w-[725px] pt-[360px]">
          <TopSlots
            height={areaA.height}
            slots={[NAME_SLOT, ...areaA.cards.map((card) => card.slot)]}
          >
            {[<TopNameCard key="name" />, ...cardsOf(areaA.cards)]}
          </TopSlots>

          <div className="mt-[96px]">
            <TopActivityList items={recent} hasMore={hasMore} />
          </div>

          <div className="mt-[96px]">
            <TopSlots height={areaB.height} slots={areaB.cards.map((card) => card.slot)}>
              {cardsOf(areaB.cards)}
            </TopSlots>
          </div>

          <footer className="pt-[120px] pb-[120px] text-[12px] text-[var(--tool-grey)]">
            （フッター：中身は決まっていない）
          </footer>
        </main>
      </div>
      <TopSideBars />
    </div>
  );
};

export default Page;
