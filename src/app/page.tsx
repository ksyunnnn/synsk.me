// トップ（#410）。骨組みは刷り込み v9（https://claude.ai/artifact/DRjLaPyqtPGK1J8P5YrLQd#artboard-Redo9 ）の
// 寸法を写した仮のもの。カードはオーナーが選んだ行（ADR-0057）で、一覧の前と後ろに分けて並べる
import type { CSSProperties } from 'react';
import { type AreaAVariant, TopAreaACard } from '@/features/activity/components/top-area-a-card';
import { imageOf } from '@/features/activity/components/top-card';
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

/** A エリア（一覧の前）の枠。刷り込み v9 の A-01〜A-06 の位置と大きさ。A-01 は名前のカード */
const AREA_A_HEIGHT = 862;
const AREA_A_SLOTS: readonly TopSlot[] = [
  { left: 0, top: 0, width: 225, height: 474 },
  { left: 249, top: 0, width: 474, height: 198 },
  { left: 249, top: 222, width: 225, height: 640 },
  { left: 498, top: 222, width: 225, height: 340 },
  { left: 0, top: 498, width: 225, height: 364 },
  { left: 498, top: 586, width: 225, height: 276 },
];
const CARDS_BEFORE_LIST = AREA_A_SLOTS.length - 1;

/**
 * A エリアの A-02〜A-06 に行を割り当てる。A-02 は文字だけの組み方なので、画像の無い行を先に入れる。
 * ほかの枠には、残りの行を並びの順で入れる
 */
const AREA_A_VARIANTS: readonly AreaAVariant[] = ['A-02', 'A-03', 'A-04', 'A-05', 'A-06'];
const assignAreaA = (items: FeedItem[]): FeedItem[] => {
  const textIndex = items.findIndex((item) => imageOf(item) === null);
  if (textIndex <= 0) return items;
  return [items[textIndex], ...items.filter((_, index) => index !== textIndex)];
};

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
  const [featured, { items: recent }] = await Promise.all([
    listFeaturedFeedItems(),
    listFeedItems(1),
  ]);
  const after = intoColumns(featured.slice(CARDS_BEFORE_LIST), Array(COLUMN_COUNT).fill(0));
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
          <TopSlots height={AREA_A_HEIGHT} slots={AREA_A_SLOTS}>
            {[
              <TopNameCard key="name" />,
              ...assignAreaA(featured.slice(0, CARDS_BEFORE_LIST)).map((item, index) => (
                <TopAreaACard key={index} variant={AREA_A_VARIANTS[index]} item={item} />
              )),
            ]}
          </TopSlots>

          {/* 直近のアクティビティ一覧。v15 の見た目は次の段階で入れる */}
          <section aria-label="直近のアクティビティ" className="mt-[96px] text-[13px] leading-[1.9]">
            {recent.map((item, index) => (
              <span key={index}>
                {index > 0 && ' ／ '}
                {item.type === 'external_activity'
                  ? (item.title ?? item.url)
                  : item.type === 'career'
                    ? item.organizationName
                    : item.title}
              </span>
            ))}
          </section>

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
