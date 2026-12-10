// トップ（#410）。骨組みは刷り込み v9（https://claude.ai/artifact/DRjLaPyqtPGK1J8P5YrLQd#artboard-Redo9 ）の
// 寸法を写した仮のもの。カードはオーナーが選んだ行（ADR-0057）で、一覧の前と後ろに分けて並べる
import type { CSSProperties } from 'react';
import { imageOf } from '@/features/activity/components/top-card';
import { TopActivityList } from '@/features/activity/components/top-activity-list';
import {
  CATALOG_HEIGHTS,
  type CatalogVariant,
  TopCatalogCard,
  hasSourceIcon,
} from '@/features/activity/components/top-catalog-card';
import { TopColumns } from '@/features/activity/components/top-columns';
import { TopNameCard } from '@/features/activity/components/top-name-card';
import { type TopSlot, TopSlots } from '@/features/activity/components/top-slots';
import type { FeedItem } from '@/features/activity/domain/feed';
import { listFeaturedFeedItems, listFeedItems } from '@/features/activity/server/queries';
import { notoSansJp, sourceSans } from '@/lib/fonts';
import { routes } from '@/shared/routes';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す。D1 から読めない
// ときに 500 を返すため、`loading.tsx` を置かない。キャッシュしない（specs/005-feed/research.md の R9）
export const instant = false;

// 色は design/DESIGN.md の colors の名前で置く。値は DESIGN.md の仮の値
const COLORS = {
  '--deep-petrol': '#235350',
  '--mineral-dust': '#D8D1C2',
  '--pressed-dust': '#C9C1B0',
  '--carbon-ink': '#252C29',
  '--soft-carbon': '#465049',
  '--tool-grey': '#65675D',
} as CSSProperties;

/**
 * A エリア（一覧の前）。枠の位置と幅は刷り込み v9 の A-01〜A-06、枠ごとのカードの型はカタログの型。
 * `accepts` はその型で文字が読める行か
 */
type AreaASlot = TopSlot & { variant: CatalogVariant; accepts: (item: FeedItem) => boolean };
const NAME_SLOT: TopSlot = { left: 0, top: 0, width: 225 };
const NAME_CARD_HEIGHT = 474;
const hasImage = (item: FeedItem) => imageOf(item) !== null;
const isProjectWithImage = (item: FeedItem) => item.type === 'project' && hasImage(item);
const AREA_A_SLOTS: readonly AreaASlot[] = [
  { left: 249, top: 0, width: 474, variant: 'F-01', accepts: (item) => !hasImage(item) },
  { left: 249, top: 222, width: 225, variant: 'B-02', accepts: isProjectWithImage },
  { left: 498, top: 222, width: 225, variant: 'C-01', accepts: isProjectWithImage },
  { left: 0, top: 498, width: 225, variant: 'G-03', accepts: hasSourceIcon },
  { left: 498, top: 586, width: 225, variant: 'G-03', accepts: hasSourceIcon },
];
/** F-01 は高さが中身で決まるので、A エリアの高さの計算では v9 の枠の高さを使う */
const F01_HEIGHT = 198;

/**
 * 選ばれた行を、並びの順に見て、受け入れる枠のうち空いている最初の枠に入れる。どの枠にも入らない行は
 * 一覧の後ろに回す
 */
const assignAreaA = (items: FeedItem[]) => {
  const placed: (FeedItem | undefined)[] = AREA_A_SLOTS.map(() => undefined);
  const rest: FeedItem[] = [];
  for (const item of items) {
    const index = AREA_A_SLOTS.findIndex(
      (slot, slotIndex) => placed[slotIndex] === undefined && slot.accepts(item),
    );
    if (index === -1) rest.push(item);
    else placed[index] = item;
  }
  return { placed, rest };
};

const AREA_A_HEIGHT = Math.max(
  NAME_CARD_HEIGHT,
  ...AREA_A_SLOTS.map((slot) => slot.top + (CATALOG_HEIGHTS[slot.variant] ?? F01_HEIGHT)),
);

const COLUMN_COUNT = 3;

/** 列に詰めるときの高さの見積もり（px）。骨組みの仮の型の高さ */
const estimateHeight = (item: FeedItem): number => (imageOf(item) === null ? 150 : 300);

/** いちばん短い列に詰める。`initial` は列ごとの始めの高さ */
const intoColumns = (items: FeedItem[], initial: number[]): FeedItem[][] => {
  const heights = [...initial];
  const columns: FeedItem[][] = heights.map(() => []);
  for (const item of items) {
    const shortest = heights.indexOf(Math.min(...heights));
    columns[shortest].push(item);
    heights[shortest] += estimateHeight(item) + 24;
  }
  return columns;
};

const Page = async () => {
  const [featured, { items: recent, hasNextPage: hasMore }] = await Promise.all([
    listFeaturedFeedItems(),
    listFeedItems(1),
  ]);
  const { placed, rest } = assignAreaA(featured);
  const after = intoColumns(rest, Array(COLUMN_COUNT).fill(0));
  return (
    <div
      style={COLORS}
      className={`${notoSansJp.className} relative min-h-screen bg-[var(--mineral-dust)] font-light text-[var(--carbon-ink)]`}
    >
      <div className="relative mx-auto w-[1440px]">
        <p className="absolute top-[380px] left-[24px] text-[12px] text-[var(--tool-grey)]">
          synsk.me
        </p>
        <nav
          aria-label="ページ"
          className={`${sourceSans.className} absolute top-[340px] right-[64px] flex flex-col items-end gap-[6px] text-[12px] tracking-[0.08em]`}
        >
          <a href={routes.about} className="text-[var(--soft-carbon)] hover:text-[var(--carbon-ink)]">
            ABOUT
          </a>
          <a href={routes.contact} className="text-[var(--soft-carbon)] hover:text-[var(--carbon-ink)]">
            CONTACT
          </a>
        </nav>

        <main className="mx-auto w-[725px] pt-[360px]">
          <TopSlots height={AREA_A_HEIGHT} slots={[NAME_SLOT, ...AREA_A_SLOTS]}>
            {[
              <TopNameCard key="name" />,
              ...placed.map((item, index) =>
                item === undefined ? null : (
                  <TopCatalogCard key={index} variant={AREA_A_SLOTS[index].variant} item={item} />
                ),
              ),
            ]}
          </TopSlots>

          <div className="mt-[96px]">
            <TopActivityList items={recent} hasMore={hasMore} />
          </div>

          <div className="mt-[96px]">
            <TopColumns columns={after} />
          </div>

          <footer className="pt-[120px] pb-[120px] text-[12px] text-[var(--tool-grey)]">
            （フッター：中身は決まっていない）
          </footer>
        </main>
      </div>
      {/* 紙のざらつき（v9 の grain）。細かい粒と大きなむらを重ね、乗算で地に刷る */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full mix-blend-multiply"
      >
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} seed={7} result="n" />
          <feColorMatrix
            in="n"
            type="matrix"
            values="0 0 0 0 0.13  0 0 0 0 0.14  0 0 0 0 0.12  0.75 0 0 0 -0.3"
            result="g"
          />
          <feTurbulence type="fractalNoise" baseFrequency="0.005" numOctaves={3} seed={31} result="m" />
          <feColorMatrix
            in="m"
            type="matrix"
            values="0 0 0 0 0.2  0 0 0 0 0.2  0 0 0 0 0.17  0.22 0 0 0 -0.06"
            result="mm"
          />
          <feMerge>
            <feMergeNode in="mm" />
            <feMergeNode in="g" />
          </feMerge>
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </div>
  );
};

export default Page;
