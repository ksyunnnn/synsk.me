import type { TopCardView } from '@/features/activity/domain/top-card-view';
import type { TopCardShape } from '@/features/activity/components/top-card';
import {
  stackedCardHeightOf,
  stackedCardImageHeightOf,
} from '@/features/activity/components/top-card-stacked';

/**
 * トップの配置の計算（#410・#570）。オーナーが選んだ行（ADR-0057）を、渡された順（新しい順）のまま、見る順に並べた枠へ
 * 1 枚ずつ入れる。枠が決めるのは場所と幅だけで、カードの形（top-card.tsx の `TopCardShape`）は、画像の有無と題の
 * 長さで選ぶ。形に合わないことを理由に、行を飛ばしたり、出さなかったりしない。
 * 読み書きをしない計算だけを置き、ページは読んだ行を渡して結果を描く
 */

/** 枠 1 つ。幅（px）と、先に試す形。どれにも合わなければ、同じ幅のほかの形（`SPARE`）で出す */
type Slot = { width: 225 | 474; shapes: readonly TopCardShape[] };

const lengthOf = (view: TopCardView) => [...view.title].length;
const hasImage = (view: TopCardView) => view.image !== null;
/** 縦組み・横組みの題が、その形の題の欄に収まる字数か。404 のカードも同じ判定を使う（src/app/not-found.tsx） */
export const fits = (max: number) => (view: TopCardView) => lengthOf(view) <= max;
/**
 * Stacked の題の欄：画像の下 16px から、添え書き 2 行の上まで。横 225px に 18px の字で 12 字。
 * 404 のカードも同じ判定を使う（src/app/not-found.tsx）
 */
export const fitsStacked = (view: TopCardView) => {
  if (!hasImage(view)) return false;
  const room = stackedCardHeightOf(view) - stackedCardImageHeightOf(view) - 16 - 36;
  return Math.ceil(lengthOf(view) / 12) * 32.4 <= room;
};
/** 画像があり、題がその字数までの行 */
const image = (max: number) => (view: TopCardView) => hasImage(view) && fits(max)(view);
/** 画像のある実績で、題がその字数までの行 */
const projectImage = (max: number) => (view: TopCardView) =>
  view.type === 'project' && image(max)(view);
/** 画像が無く、題がその字数までの行 */
const text = (max: number) => (view: TopCardView) => !hasImage(view) && fits(max)(view);

/** その形で、画像と題が読める行か。ここに無い形は、枠に使わない */
const ACCEPTS: Partial<Record<TopCardShape, (view: TopCardView) => boolean>> = {
  lead: hasImage,
  tallStrip: projectImage(35),
  tallDark: projectImage(60),
  dark: projectImage(60),
  stacked: fitsStacked,
  columnPortrait: image(16),
  wideSpread: image(50),
  wideBand: image(36),
  tallYear: text(42),
  year: text(30),
  textPlain: (view) => !hasImage(view),
};

/** 枠の形に合わない行を出す形。上から試す */
const SPARE: Record<Slot['width'], readonly TopCardShape[]> = {
  225: ['stacked', 'columnPortrait', 'dark', 'year'],
  474: ['wideBand', 'wideSpread', 'lead'],
};

/** 行の形を選ぶ。どの形にも題が収まらない行は、高さが中身で決まる Text の Plain で出す */
const shapeFor = ({ width, shapes }: Slot, view: TopCardView): TopCardShape =>
  [...shapes, ...SPARE[width]].find((shape) => ACCEPTS[shape]?.(view)) ?? 'textPlain';

const one = (...shapes: TopCardShape[]): Slot => ({ width: 225, shapes });
const two = (...shapes: TopCardShape[]): Slot => ({ width: 474, shapes });

/**
 * A エリア（一覧の前）の枠。見る順に並べる。最後の枠は、2 番目が縦の帯（`tallStrip`）でないときに、その下の空きに置く。
 * 5 番目の丈を長くして、3 つの列の下端が揃うのを避ける
 */
const AREA_A: readonly Slot[] = [
  two('lead'),
  one('tallStrip', 'tallYear'),
  one('stacked'),
  one('stacked'),
  one('tallDark'),
  one('stacked'),
];

/** B エリア（一覧の後ろ）の枠。見る順に並べる。行が多ければ、この一組を下に繰り返す */
const AREA_B: readonly Slot[] = [
  one('year'),
  two('wideSpread'),
  one('textPlain'),
  one('textPlain'),
  one('stacked'),
  two('wideSpread'),
  one('columnPortrait'),
  two('wideBand'),
  one('textPlain'),
  one('stacked'),
  one('textPlain'),
  one('dark'),
  one('textPlain'),
  two('textPlain'),
  one('stacked'),
  one('year'),
  one('textPlain'),
  one('stacked'),
  one('columnPortrait'),
];

/** 枠に入ったカード 1 枚 */
type PlacedCard = { width: Slot['width']; shape: TopCardShape; view: TopCardView };

/** 枠の順に、行を 1 枚ずつ入れる。行が足りなければ、残りの枠は空ける */
const place = (slots: readonly Slot[], views: readonly TopCardView[]): PlacedCard[] =>
  views.slice(0, slots.length).map((view, index) => ({
    width: slots[index].width,
    shape: shapeFor(slots[index], view),
    view,
  }));

/**
 * 積み方。列ごとの縦の積み（`stack`）と横の並び（`row`）の入れ子で表す。間はどれも 24px で、カードの位置は描画の
 * ときに中身の高さで決まる。葉は枠の番号（0 から）か名前
 */
type Tree<Leaf> = { leaf: Leaf } | { stack: Tree<Leaf>[]; width: number } | { row: Tree<Leaf>[] };
type Spec = Tree<number | 'name'>;
export type TopArrangement = Tree<PlacedCard | 'name'>;

const slot = (index: number): Spec => ({ leaf: index });
const column = (width: number, ...children: Spec[]): Spec => ({ stack: children, width });
const row = (...children: Spec[]): Spec => ({ row: children });

/** A エリア：左の列（名前・4 番目）と、右の 2 列（1 番目の下に、2・6 番目の列と、3・5 番目の列） */
const TREE_A: Spec = row(
  column(225, { leaf: 'name' }, slot(3)),
  column(474, slot(0), row(column(225, slot(1), slot(5)), column(225, slot(2), slot(4)))),
);

/** B エリア：左の列と右の 2 列を並べ、その下に、左の 2 列にまたがる枠から始まる組を置く */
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
  row(
    column(474, slot(13), row(column(225, slot(15)), column(225, slot(16), slot(18)))),
    column(225, slot(14), slot(17)),
  ),
);

/** カードが 1 枚も無いか */
const isEmpty = (tree: TopArrangement): boolean =>
  !('leaf' in tree) && ('stack' in tree ? tree.stack : tree.row).every(isEmpty);

/** 枠の番号をカードに置き換える。空いた枠は落とす。横に並ぶ列は、片方が空でも幅を残す */
const resolve = (spec: Spec, placed: readonly PlacedCard[]): TopArrangement | null => {
  if ('leaf' in spec) {
    if (spec.leaf === 'name') return { leaf: 'name' };
    const card = placed.at(spec.leaf);
    return card === undefined ? null : { leaf: card };
  }
  const children = ('stack' in spec ? spec.stack : spec.row)
    .map((child) => resolve(child, placed))
    .filter((child) => child !== null);
  if ('stack' in spec) return { stack: children, width: spec.width };
  const tree = { row: children };
  return isEmpty(tree) ? null : tree;
};

/** カードの高さの見積もり。2 列の左右どちらに積むかを決めるためだけに使い、位置は中身の高さで決まる */
const heightOf = ({ shape, view, width }: PlacedCard) => {
  switch (shape) {
    case 'tallStrip':
      return 640;
    case 'tallYear':
      return 520;
    case 'year':
      return 380;
    case 'tallDark':
      return 420;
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
 * 狭い画面で見る順に、枠を並べ替える。PC と積み方が違うので、見る順も違う。1 列の枠が 1 つだけ溜まった所に
 * 2 列幅の枠が来ると、隣が空かないよう 2 列幅を上に置くので、そちらを先に見る
 */
const inNarrowViewingOrder = (slots: readonly Slot[]): Slot[] => {
  const ordered: Slot[] = [];
  let singles = 0;
  for (const slot of slots) {
    if (slot.width === 225) {
      ordered.push(slot);
      singles += 1;
    } else if (singles === 1) {
      ordered.splice(-1, 0, slot);
    } else {
      ordered.push(slot);
      singles = 0;
    }
  }
  return ordered;
};

/** 狭い画面の 2 列の積み方。渡された順に、短いほうの列へ積む。2 列幅のカードは、その手前までで組を締めて全幅に置く */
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
    if (leaf !== 'name' && leaf.width > 225) {
      flush();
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

/** 選ばれた行を、渡された順に A・B のエリアの枠へ入れ、エリアごとの積み方（3 列の area と、狭い画面の 2 列の narrow）を返す */
export const layoutTop = (views: readonly TopCardView[]) => {
  const inA = place(AREA_A, views);
  // 2 番目が縦の帯なら、その下に 6 番目を置く空きが無い
  const placedA = inA.at(1)?.shape === 'tallStrip' ? inA.slice(0, AREA_A.length - 1) : inA;
  const rest = views.slice(placedA.length);
  const blocks = Array.from({ length: Math.ceil(rest.length / AREA_B.length) }, (_, index) =>
    place(AREA_B, rest.slice(index * AREA_B.length)),
  );
  const narrowSlotsB = inNarrowViewingOrder(rest.map((_, index) => AREA_B[index % AREA_B.length]));
  return {
    areaA: resolve(TREE_A, placedA),
    areaB:
      blocks.length === 0
        ? null
        : {
            stack: blocks.map((placed) => resolve(TREE_B, placed)).filter((tree) => tree !== null),
            width: 723,
          },
    narrowA: narrow([...placedA.slice(0, 1), 'name', ...placedA.slice(1)]),
    narrowB: narrow(place(narrowSlotsB, rest)),
  };
};
