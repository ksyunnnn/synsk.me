import type { TopCardView } from '@/features/activity/domain/top-card-view';
import type { TopCardShape } from '@/features/activity/components/top-card';
import {
  stackedCardHeightOf,
  stackedCardImageHeightOf,
} from '@/features/activity/components/top-card-stacked';
import type { TopSlot } from '@/features/activity/components/top-page';

/**
 * トップの配置の計算（#410）。骨組みは刷り込み v9（https://claude.ai/artifact/DRjLaPyqtPGK1J8P5YrLQd#artboard-Redo9 ）
 * の寸法を写したもの。カードはオーナーが選んだ行（ADR-0057）で、カードの形（top-card.tsx の `TopCardShape`）で出す。
 * 読み書きをしない計算だけを置き、ページは読んだ行を渡して結果を描く
 */

/**
 * 枠ごとのカード。枠の位置と幅は刷り込み v9、形は `TopCardShape`。`accepts` はその形で文字が読める行か。
 * `height` は v9 の枠の高さで、高さが中身で決まる形の上限とエリアの高さに使う
 */
type CardSlot = TopSlot & {
  height: number;
  shape: TopCardShape;
  accepts: (view: TopCardView) => boolean;
};

const lengthOf = (view: TopCardView) => [...view.title].length;
const hasImage = (view: TopCardView) => view.image !== null;
const isProjectWithImage = (view: TopCardView) => view.type === 'project' && hasImage(view);
const textOnly = (view: TopCardView) => !hasImage(view);
/** 縦組み・横組みの題が、その形の題の欄に収まる字数か。404 のカードも同じ判定を使う（src/app/not-found.tsx） */
export const fits = (max: number) => (view: TopCardView) => lengthOf(view) <= max;
/** Text の Plain の高さの見積もり：添え書き 1 行・題 24px（行の高さ 1.45）・間 10px・上の余白 13px（余白は 12px。消した罫の 1px が残っている） */
const fitsTextPlain = (width: number, height: number) => (view: TopCardView) =>
  textOnly(view) &&
  13 + 18 + 10 + Math.ceil(lengthOf(view) / Math.floor(width / 24)) * 35 <= height;
/**
 * Stacked の題の欄：画像の下 16px から、添え書き 2 行の上まで。横 225px に 18px の字で 12 字。
 * 404 のカードも同じ判定を使う（src/app/not-found.tsx）
 */
export const fitsStacked = (view: TopCardView) => {
  if (!hasImage(view)) return false;
  const room = stackedCardHeightOf(view) - stackedCardImageHeightOf(view) - 16 - 36;
  return Math.ceil(lengthOf(view) / 12) * 32.4 <= room;
};
const all =
  (...tests: ((view: TopCardView) => boolean)[]) =>
  (view: TopCardView) =>
    tests.every((test) => test(view));

/** A エリア（一覧の前）。v9 の A-02〜A-06 */
const AREA_A: readonly CardSlot[] = [
  {
    left: 249,
    top: 0,
    width: 474,
    height: 198,
    shape: 'textPlain',
    accepts: fitsTextPlain(474, 198),
  },
  {
    left: 249,
    top: 222,
    width: 225,
    height: 640,
    shape: 'tallStrip',
    accepts: all(isProjectWithImage, fits(35)),
  },
  {
    left: 498,
    top: 222,
    width: 225,
    height: 340,
    shape: 'dark',
    accepts: all(isProjectWithImage, fits(60)),
  },
  { left: 0, top: 498, width: 225, height: 364, shape: 'stacked', accepts: fitsStacked },
  { left: 498, top: 586, width: 225, height: 276, shape: 'stacked', accepts: fitsStacked },
];

/** B エリア（一覧の後ろ）。v9 の B-01〜B-14 */
const AREA_B: readonly CardSlot[] = [
  { left: 0, top: 0, width: 225, height: 380, shape: 'year', accepts: all(textOnly, fits(30)) },
  {
    left: 249,
    top: 0,
    width: 474,
    height: 300,
    shape: 'wideSpread',
    accepts: all(isProjectWithImage, fits(50)),
  },
  {
    left: 249,
    top: 324,
    width: 225,
    height: 240,
    shape: 'textPlain',
    accepts: fitsTextPlain(225, 240),
  },
  {
    left: 498,
    top: 324,
    width: 225,
    height: 200,
    shape: 'textPlain',
    accepts: fitsTextPlain(225, 200),
  },
  { left: 0, top: 404, width: 225, height: 420, shape: 'stacked', accepts: fitsStacked },
  {
    left: 249,
    top: 588,
    width: 474,
    height: 360,
    shape: 'wideSpread',
    accepts: all(isProjectWithImage, fits(50)),
  },
  {
    left: 0,
    top: 848,
    width: 225,
    height: 300,
    shape: 'columnPortrait',
    accepts: all(isProjectWithImage, fits(16)),
  },
  {
    left: 249,
    top: 972,
    width: 474,
    height: 260,
    shape: 'wideBand',
    accepts: all(isProjectWithImage, fits(36)),
  },
  {
    left: 0,
    top: 1172,
    width: 225,
    height: 260,
    shape: 'textPlain',
    accepts: fitsTextPlain(225, 260),
  },
  { left: 249, top: 1256, width: 225, height: 280, shape: 'stacked', accepts: fitsStacked },
  {
    left: 498,
    top: 1256,
    width: 225,
    height: 160,
    shape: 'textPlain',
    accepts: fitsTextPlain(225, 160),
  },
  {
    left: 498,
    top: 1440,
    width: 225,
    height: 320,
    shape: 'dark',
    accepts: all(isProjectWithImage, fits(60)),
  },
  {
    left: 0,
    top: 1456,
    width: 225,
    height: 180,
    shape: 'textPlain',
    accepts: fitsTextPlain(225, 180),
  },
  {
    left: 0,
    top: 1660,
    width: 474,
    height: 160,
    shape: 'textPlain',
    accepts: fitsTextPlain(474, 160),
  },
];

/**
 * 選ばれた行を並びの順に見て、受け入れる枠のうち空いている最初の枠に入れる（A エリアが先）。
 * どの枠にも入らない行は出さない
 */
const assign = (views: readonly TopCardView[], slots: readonly CardSlot[]) => {
  const placed: (TopCardView | undefined)[] = slots.map(() => undefined);
  for (const view of views) {
    const index = slots.findIndex(
      (slot, slotIndex) => placed[slotIndex] === undefined && slot.accepts(view),
    );
    if (index !== -1) placed[index] = view;
  }
  return placed;
};

/** 枠に入ったカード 1 枚 */
type PlacedCard = { slot: TopSlot; shape: TopCardShape; view: TopCardView };

/**
 * 積み方（試し）。列ごとの縦の積み（`stack`）と横の並び（`row`）の入れ子で、v9 の枠の並びを表す。
 * 間はどれも 24px で、カードの位置は描画のときに中身の高さで決まる。葉は枠の番号か名前
 */
type Tree<Leaf> = { leaf: Leaf } | { stack: Tree<Leaf>[]; width: number } | { row: Tree<Leaf>[] };
type Spec = Tree<number | 'name'>;
export type TopArrangement = Tree<PlacedCard | 'name'>;

const slot = (index: number): Spec => ({ leaf: index });
const column = (width: number, ...children: Spec[]): Spec => ({ stack: children, width });
const row = (...children: Spec[]): Spec => ({ row: children });

/** A エリア：左の列（名前・A-05）と、右の 2 列（A-02 の下に A-03 と、A-04・A-06 の列） */
const TREE_A: Spec = row(
  column(225, { leaf: 'name' }, slot(3)),
  column(474, slot(0), row(column(225, slot(1)), column(225, slot(2), slot(4)))),
);

/** B エリア：左の列（B-01・05・07・09・13）と右の 2 列を並べ、最後に B-14 を左の 2 列にまたがせる */
const TREE_B: Spec = column(
  723,
  row(
    column(225, slot(0), slot(4), slot(6), slot(8), slot(12)),
    column(
      474,
      slot(1),
      row(column(225, slot(2)), column(225, slot(3))),
      slot(5),
      slot(7),
      row(column(225, slot(9)), column(225, slot(10), slot(11))),
    ),
  ),
  column(474, slot(13)),
);

/** 枠の番号をカードに置き換える。行が入らなかった枠は落とす（列の幅は残る） */
const resolve = (
  spec: Spec,
  slots: readonly CardSlot[],
  placed: (TopCardView | undefined)[],
): TopArrangement | null => {
  if ('leaf' in spec) {
    if (spec.leaf === 'name') return { leaf: 'name' };
    const view = placed[spec.leaf];
    const { left, top, width, shape } = slots[spec.leaf];
    return view === undefined ? null : { leaf: { slot: { left, top, width }, shape, view } };
  }
  const children = ('stack' in spec ? spec.stack : spec.row)
    .map((child) => resolve(child, slots, placed))
    .filter((child) => child !== null);
  return 'stack' in spec ? { stack: children, width: spec.width } : { row: children };
};

/** カードの高さの見積もり。2 列の左右どちらに積むかを決めるためだけに使い、位置は中身の高さで決まる */
const heightOf = ({ shape, view, slot: { width } }: PlacedCard) => {
  switch (shape) {
    case 'tallStrip':
      return 640;
    case 'year':
      return 380;
    case 'dark':
      return 340;
    case 'wideBand':
      return 168;
    case 'stacked':
      return stackedCardHeightOf(view);
    case 'textPlain': {
      const lines = Math.ceil(
        (view.description?.length ?? 0) / Math.floor(Math.min(400, width) / 16),
      );
      return (
        40 + Math.ceil(lengthOf(view) / Math.floor(width / 24)) * 35 + (lines && 10 + lines * 29)
      );
    }
    default:
      return 300;
  }
};

/** 名前の空押しの高さ（src/app/_top/name.tsx） */
const NAME_HEIGHT = 474;

/**
 * 狭い画面の 2 列の積み方。枠の順に、短いほうの列へ積む。2 列の幅のカードは、その手前までで組を締めて全幅に置く。
 * 組に 1 枚しか無いうちは、片側が空かないよう、2 列の幅のカードを先に置く
 */
const narrow = (leaves: (PlacedCard | 'name')[]): TopArrangement | null => {
  const rows: TopArrangement[] = [];
  let columns: TopArrangement[][] = [[], []];
  let heights = [0, 0];
  const flush = () => {
    if (columns[0].length > 0) rows.push({ row: columns.map((stack) => ({ stack, width: 225 })) });
    columns = [[], []];
    heights = [0, 0];
  };
  for (const leaf of leaves) {
    if (leaf !== 'name' && leaf.slot.width > 225) {
      if (columns[1].length > 0) flush();
      rows.push({ leaf });
      continue;
    }
    const side = heights[0] <= heights[1] ? 0 : 1;
    columns[side].push({ leaf });
    heights[side] += (leaf === 'name' ? NAME_HEIGHT : heightOf(leaf)) + 24;
  }
  flush();
  return rows.length === 0 ? null : { stack: rows, width: 474 };
};

/** 枠に入ったカードを、枠の順（上から、左から）に並べる */
const leavesOf = (slots: readonly CardSlot[], placed: (TopCardView | undefined)[]) =>
  slots.flatMap(({ left, top, width, shape }, index): PlacedCard[] => {
    const view = placed[index];
    return view === undefined ? [] : [{ slot: { left, top, width }, shape, view }];
  });

/** 選ばれた行を A・B のエリアの枠に割り当て、エリアごとの積み方（3 列の area と、狭い画面の 2 列の narrow）を返す */
export const layoutTop = (views: readonly TopCardView[]) => {
  const placed = assign(views, [...AREA_A, ...AREA_B]);
  const placedA = placed.slice(0, AREA_A.length);
  const placedB = placed.slice(AREA_A.length);
  return {
    areaA: resolve(TREE_A, AREA_A, placedA),
    areaB: resolve(TREE_B, AREA_B, placedB),
    narrowA: narrow(['name', ...leavesOf(AREA_A, placedA)]),
    narrowB: narrow(leavesOf(AREA_B, placedB)),
  };
};
