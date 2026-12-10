import type { TopCardView } from '@/features/activity/domain/top-card-view';
import type { TopCardShape } from '@/features/activity/components/top-card';
import {
  photoCardHeightOf,
  photoCardImageHeightOf,
} from '@/features/activity/components/top-photo-card';
import type { TopSlot } from '@/features/activity/components/top-slots';

/**
 * トップの配置の計算（#410）。骨組みは刷り込み v9（https://claude.ai/artifact/DRjLaPyqtPGK1J8P5YrLQd#artboard-Redo9 ）
 * の寸法を写したもの。カードはオーナーが選んだ行（ADR-0057）で、承認したカードの型のカタログの型で出す。
 * 読み書きをしない計算だけを置き、ページは読んだ行を渡して結果を描く
 */

/**
 * 枠ごとのカード。枠の位置と幅は刷り込み v9、形はカタログの型。`accepts` はその形で文字が読める行か。
 * `height` は v9 の枠の高さで、高さが中身で決まる形の上限とエリアの高さに使う
 */
type CardSlot = TopSlot & {
  height: number;
  shape: TopCardShape;
  accepts: (view: TopCardView) => boolean;
};

/** 形ごとの高さ（px）。罫の上の文字・地色の箱の文字は中身で決まるので無い */
const cardHeightOf = (shape: TopCardShape, view: TopCardView): number | null => {
  switch (shape) {
    case 'photo':
      return photoCardHeightOf(view);
    case 'shortBand':
      return 520;
    case 'tallBand':
      return 640;
    case 'dark':
      return 340;
    case 'year':
      return 380;
    case 'wideImage':
      return 300;
    case 'wideBand':
      return 168;
    case 'tallImage':
    case 'captionedImage':
      return 300;
    case 'ruledText':
    case 'filledText':
      return null;
  }
};

const lengthOf = (view: TopCardView) => [...view.title].length;
const hasImage = (view: TopCardView) => view.image !== null;
const isProjectWithImage = (view: TopCardView) => view.type === 'project' && hasImage(view);
const textOnly = (view: TopCardView) => !hasImage(view);
/** 縦組み・横組みの題が、その形の題の欄に収まる字数か */
const fits = (max: number) => (view: TopCardView) => lengthOf(view) <= max;
/** 罫の上の文字の高さの見積もり：添え書き 1 行・題 24px（行の高さ 1.45）・間 10px・上の罫と余白 13px */
const fitsRuledText = (width: number, height: number) => (view: TopCardView) =>
  textOnly(view) &&
  13 + 18 + 10 + Math.ceil(lengthOf(view) / Math.floor(width / 24)) * 35 <= height;
/** 写真が上の題の欄：画像の下 16px から、添え書き 2 行の上まで。横 225px に 18px の字で 12 字 */
const fitsPhoto = (view: TopCardView) => {
  if (!hasImage(view)) return false;
  const room = photoCardHeightOf(view) - photoCardImageHeightOf(view) - 16 - 36;
  return Math.ceil(lengthOf(view) / 12) * 32.4 <= room;
};
const all =
  (...tests: ((view: TopCardView) => boolean)[]) =>
  (view: TopCardView) =>
    tests.every((test) => test(view));

/** 名前のカードの枠。A エリアの左上に固定で置く */
export const NAME_SLOT: TopSlot = { left: 0, top: 0, width: 225 };
const NAME_CARD_HEIGHT = 474;

/** A エリア（一覧の前）。v9 の A-02〜A-06 */
const AREA_A: readonly CardSlot[] = [
  {
    left: 249,
    top: 0,
    width: 474,
    height: 198,
    shape: 'ruledText',
    accepts: fitsRuledText(474, 198),
  },
  {
    left: 249,
    top: 222,
    width: 225,
    height: 640,
    shape: 'tallBand',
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
  { left: 0, top: 498, width: 225, height: 364, shape: 'photo', accepts: fitsPhoto },
  { left: 498, top: 586, width: 225, height: 276, shape: 'photo', accepts: fitsPhoto },
];

/** B エリア（一覧の後ろ）。v9 の B-01〜B-14 */
const AREA_B: readonly CardSlot[] = [
  { left: 0, top: 0, width: 225, height: 380, shape: 'year', accepts: all(textOnly, fits(30)) },
  {
    left: 249,
    top: 0,
    width: 474,
    height: 300,
    shape: 'wideImage',
    accepts: all(isProjectWithImage, fits(50)),
  },
  {
    left: 249,
    top: 324,
    width: 225,
    height: 240,
    shape: 'ruledText',
    accepts: fitsRuledText(225, 240),
  },
  {
    left: 498,
    top: 324,
    width: 225,
    height: 200,
    shape: 'ruledText',
    accepts: fitsRuledText(225, 200),
  },
  { left: 0, top: 404, width: 225, height: 420, shape: 'photo', accepts: fitsPhoto },
  {
    left: 249,
    top: 588,
    width: 474,
    height: 360,
    shape: 'wideImage',
    accepts: all(isProjectWithImage, fits(50)),
  },
  {
    left: 0,
    top: 848,
    width: 225,
    height: 300,
    shape: 'tallImage',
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
    shape: 'ruledText',
    accepts: fitsRuledText(225, 260),
  },
  { left: 249, top: 1256, width: 225, height: 280, shape: 'photo', accepts: fitsPhoto },
  {
    left: 498,
    top: 1256,
    width: 225,
    height: 160,
    shape: 'ruledText',
    accepts: fitsRuledText(225, 160),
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
    shape: 'ruledText',
    accepts: fitsRuledText(225, 180),
  },
  {
    left: 0,
    top: 1660,
    width: 474,
    height: 160,
    shape: 'ruledText',
    accepts: fitsRuledText(474, 160),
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
export type PlacedCard = { slot: TopSlot; shape: TopCardShape; view: TopCardView };

/** エリア 1 つ。高さはカードの下端のうち、いちばん下（`min` より低くしない） */
const areaOf = (slots: readonly CardSlot[], placed: (TopCardView | undefined)[], min = 0) => {
  const cards: PlacedCard[] = [];
  let height = min;
  slots.forEach(({ left, top, width, height: slotHeight, shape }, index) => {
    const view = placed[index];
    if (view === undefined) return;
    cards.push({ slot: { left, top, width }, shape, view });
    height = Math.max(height, top + (cardHeightOf(shape, view) ?? slotHeight));
  });
  return { height, cards };
};

/** 選ばれた行を A・B のエリアの枠に割り当て、エリアごとのカードと高さを返す */
export const layoutTop = (views: readonly TopCardView[]) => {
  const placed = assign(views, [...AREA_A, ...AREA_B]);
  return {
    areaA: areaOf(AREA_A, placed.slice(0, AREA_A.length), NAME_CARD_HEIGHT),
    areaB: areaOf(AREA_B, placed.slice(AREA_A.length)),
  };
};
