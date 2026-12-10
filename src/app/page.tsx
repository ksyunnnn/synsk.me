// トップ（#410）。骨組みは刷り込み v9（https://claude.ai/artifact/DRjLaPyqtPGK1J8P5YrLQd#artboard-Redo9 ）の
// 寸法を写したもの。カードはオーナーが選んだ行（ADR-0057）で、承認したカードの型のカタログの型で出す
import type { CSSProperties } from 'react';
import { titleOf } from '@/features/activity/components/top-card';
import { TopActivityList } from '@/features/activity/components/top-activity-list';
import {
  type CatalogVariant,
  TopCatalogCard,
  catalogHeightOf,
  cardImageOf,
} from '@/features/activity/components/top-catalog-card';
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
 * 枠ごとのカード。枠の位置と幅は刷り込み v9、型はカタログの型。`accepts` はその型で文字が読める行か。
 * `height` は v9 の枠の高さで、F-01・F-02（高さが中身で決まる型）の上限とエリアの高さに使う
 */
type CardSlot = TopSlot & {
  height: number;
  variant: CatalogVariant;
  accepts: (item: FeedItem) => boolean;
};

const lengthOf = (item: FeedItem) => [...titleOf(item)].length;
const hasImage = (item: FeedItem) => cardImageOf(item) !== null;
const isProjectWithImage = (item: FeedItem) => item.type === 'project' && hasImage(item);
const textOnly = (item: FeedItem) => !hasImage(item);
/** 縦組み・横組みの題が、その型の題の欄に収まる字数か */
const fits = (max: number) => (item: FeedItem) => lengthOf(item) <= max;
/** F-01 の高さの見積もり：添え書き 1 行・題 24px（行の高さ 1.45）・間 10px・上の罫と余白 13px */
const fitsF01 = (width: number, height: number) => (item: FeedItem) =>
  textOnly(item) &&
  13 + 18 + 10 + Math.ceil(lengthOf(item) / Math.floor(width / 24)) * 35 <= height;
/** A-01 の題の欄：画像の下 16px から、添え書き 2 行の上まで。横 225px に 18px の字で 12 字 */
const fitsA01 = (item: FeedItem) => {
  if (!hasImage(item)) return false;
  const imageHeight = item.type === 'external_activity' ? 225 : 168;
  const room = (catalogHeightOf('A-01', item) ?? 0) - imageHeight - 16 - 36;
  return Math.ceil(lengthOf(item) / 12) * 32.4 <= room;
};
const all =
  (...tests: ((item: FeedItem) => boolean)[]) =>
  (item: FeedItem) =>
    tests.every((test) => test(item));

const NAME_SLOT: TopSlot = { left: 0, top: 0, width: 225 };
const NAME_CARD_HEIGHT = 474;

/** A エリア（一覧の前）。v9 の A-02〜A-06 */
const AREA_A: readonly CardSlot[] = [
  { left: 249, top: 0, width: 474, height: 198, variant: 'F-01', accepts: fitsF01(474, 198) },
  {
    left: 249,
    top: 222,
    width: 225,
    height: 640,
    variant: 'B-02',
    accepts: all(isProjectWithImage, fits(35)),
  },
  {
    left: 498,
    top: 222,
    width: 225,
    height: 340,
    variant: 'C-01',
    accepts: all(isProjectWithImage, fits(60)),
  },
  { left: 0, top: 498, width: 225, height: 364, variant: 'A-01', accepts: fitsA01 },
  { left: 498, top: 586, width: 225, height: 276, variant: 'A-01', accepts: fitsA01 },
];

/** B エリア（一覧の後ろ）。v9 の B-01〜B-14 */
const AREA_B: readonly CardSlot[] = [
  { left: 0, top: 0, width: 225, height: 380, variant: 'D-01', accepts: all(textOnly, fits(30)) },
  {
    left: 249,
    top: 0,
    width: 474,
    height: 300,
    variant: 'E-01',
    accepts: all(isProjectWithImage, fits(50)),
  },
  { left: 249, top: 324, width: 225, height: 240, variant: 'F-01', accepts: fitsF01(225, 240) },
  { left: 498, top: 324, width: 225, height: 200, variant: 'F-01', accepts: fitsF01(225, 200) },
  { left: 0, top: 404, width: 225, height: 420, variant: 'A-01', accepts: fitsA01 },
  {
    left: 249,
    top: 588,
    width: 474,
    height: 360,
    variant: 'E-01',
    accepts: all(isProjectWithImage, fits(50)),
  },
  {
    left: 0,
    top: 848,
    width: 225,
    height: 300,
    variant: 'H-01',
    accepts: all(isProjectWithImage, fits(16)),
  },
  {
    left: 249,
    top: 972,
    width: 474,
    height: 260,
    variant: 'E-02',
    accepts: all(isProjectWithImage, fits(36)),
  },
  { left: 0, top: 1172, width: 225, height: 260, variant: 'F-01', accepts: fitsF01(225, 260) },
  { left: 249, top: 1256, width: 225, height: 280, variant: 'A-01', accepts: fitsA01 },
  { left: 498, top: 1256, width: 225, height: 160, variant: 'F-01', accepts: fitsF01(225, 160) },
  {
    left: 498,
    top: 1440,
    width: 225,
    height: 320,
    variant: 'C-01',
    accepts: all(isProjectWithImage, fits(60)),
  },
  { left: 0, top: 1456, width: 225, height: 180, variant: 'F-01', accepts: fitsF01(225, 180) },
  { left: 0, top: 1660, width: 474, height: 160, variant: 'F-01', accepts: fitsF01(474, 160) },
];

/**
 * 選ばれた行を並びの順に見て、受け入れる枠のうち空いている最初の枠に入れる（A エリアが先）。
 * どの枠にも入らない行は `rest` に返す
 */
const assign = (items: FeedItem[], slots: readonly CardSlot[]) => {
  const placed: (FeedItem | undefined)[] = slots.map(() => undefined);
  const rest: FeedItem[] = [];
  for (const item of items) {
    const index = slots.findIndex(
      (slot, slotIndex) => placed[slotIndex] === undefined && slot.accepts(item),
    );
    if (index === -1) rest.push(item);
    else placed[index] = item;
  }
  return { placed, rest };
};

/** エリアの高さ：カードの下端のうち、いちばん下 */
const areaHeight = (slots: readonly CardSlot[], placed: (FeedItem | undefined)[], min = 0) =>
  Math.max(
    min,
    ...slots.map((slot, index) => {
      const item = placed[index];
      if (item === undefined) return 0;
      return slot.top + (catalogHeightOf(slot.variant, item) ?? slot.height);
    }),
  );

const Page = async () => {
  const [featured, { items: recent, hasNextPage: hasMore }] = await Promise.all([
    listFeaturedFeedItems(),
    listFeedItems(1),
  ]);
  const slots = [...AREA_A, ...AREA_B];
  const { placed } = assign(featured, slots);
  const placedA = placed.slice(0, AREA_A.length);
  const placedB = placed.slice(AREA_A.length);
  const cardsOf = (area: readonly CardSlot[], items: (FeedItem | undefined)[]) =>
    items.map((item, index) =>
      item === undefined ? null : (
        <TopCatalogCard
          key={index}
          variant={area[index].variant}
          item={item}
          width={area[index].width}
        />
      ),
    );
  return (
    <div
      style={COLORS}
      className={`${notoSansJp.className} relative min-h-screen bg-[var(--mineral-dust)] font-light text-[var(--carbon-ink)]`}
    >
      <div className="relative mx-auto w-[1440px]">
        {/* 左右のバーはスクロールについてくる（オーナーのスケッチの説明「両サイドはスクロール追従のイメージ」、
            #410）。ページの高さいっぱいの列の中で、v9 の位置の高さに貼り付ける */}
        <div className="absolute inset-y-0 left-[24px] pt-[380px]">
          <p className="sticky top-[380px] text-[12px] text-[var(--tool-grey)]">synsk.me</p>
        </div>
        <div className="absolute inset-y-0 right-[64px] pt-[340px]">
          <nav
            aria-label="ページ"
            className={`${sourceSans.className} sticky top-[340px] flex flex-col items-end gap-[6px] text-[12px] tracking-[0.08em]`}
          >
            <a
              href={routes.about}
              className="text-[var(--soft-carbon)] hover:text-[var(--carbon-ink)]"
            >
              ABOUT
            </a>
            <a
              href={routes.contact}
              className="text-[var(--soft-carbon)] hover:text-[var(--carbon-ink)]"
            >
              CONTACT
            </a>
          </nav>
        </div>

        <main className="mx-auto w-[725px] pt-[360px]">
          <TopSlots
            height={areaHeight(AREA_A, placedA, NAME_CARD_HEIGHT)}
            slots={[NAME_SLOT, ...AREA_A]}
          >
            {[<TopNameCard key="name" />, ...cardsOf(AREA_A, placedA)]}
          </TopSlots>

          <div className="mt-[96px]">
            <TopActivityList items={recent} hasMore={hasMore} />
          </div>

          <div className="mt-[96px]">
            <TopSlots height={areaHeight(AREA_B, placedB)} slots={AREA_B}>
              {cardsOf(AREA_B, placedB)}
            </TopSlots>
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
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves={3}
            seed={7}
            result="n"
          />
          <feColorMatrix
            in="n"
            type="matrix"
            values="0 0 0 0 0.13  0 0 0 0 0.14  0 0 0 0 0.12  0.75 0 0 0 -0.3"
            result="g"
          />
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.005"
            numOctaves={3}
            seed={31}
            result="m"
          />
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
