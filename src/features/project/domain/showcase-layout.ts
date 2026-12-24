import type { MarkdownSegment } from '@/shared/domain/markdown';

/** 縦長として並べる縦横比の上限 */
const PORTRAIT_MAX = 0.9;
export const isPortrait = (ratio: number) => ratio < PORTRAIT_MAX;

/**
 * 公開の実績の詳細で、言葉を画像の傍らに置く（`beside`）か、1 列に積む（`stacked`）かを決める
 * （issue #519）。言葉が画像よりずっと長いと、傍らに置いたときに画像の下が大きく空くため、1 列に積む。
 * 配置を読み込みの後に変えないよう、描く前に見積もる。値は project-showcase.css の 2 列の寸法に合わせる
 */
const WORDS_WIDTH = 300;
const IMAGES_WIDTH = 724;
/** 画像の下に空いてよい高さ。およそ文章 1 段落と見出し 1 つの分 */
const ALLOWED_GAP = 320;

const LINE_HEIGHT = 30;
const CHARS_PER_LINE = 18;
const BLOCK_GAP = 32;

/** 画像の組の並べ方（project-showcase.css の .pj-images）。幅は、行を折り返すときの元の幅 */
const COLUMN_GAP = 24;
const PORTRAIT_BASIS = 150;
const PORTRAIT_MAX_WIDTH = 280;
/** 横長の 2 枚目からの、組の幅に対する割合 */
const LANDSCAPE_BASIS_RATE = 0.4;
/** 代表画像の高さの上限は 80svh。高さ 900px の画面で見積もる */
const COVER_MAX_HEIGHT = 720;

const TITLE_LINE_HEIGHT = 40;
const TITLE_CHARS_PER_LINE = 12;

/** 半角の文字は、全角の半分の幅で数える */
const widthOf = (text: string) =>
  Array.from(text).reduce((sum, char) => sum + (/[ -~]/.test(char) ? 0.5 : 1), 0);

const textHeight = (body: string) =>
  body
    .split(/\n+/)
    .filter((line) => line.trim() !== '')
    .reduce(
      (sum, line) => sum + Math.ceil(widthOf(line) / CHARS_PER_LINE) * LINE_HEIGHT + BLOCK_GAP,
      0,
    );

/** 1 行に並べた画像の高さ。横長は縦横比に、縦長は同じ割合で広げる */
const rowHeight = (ratios: number[], width: number) => {
  const room = width - COLUMN_GAP * (ratios.length - 1);
  const total = ratios.reduce((sum, ratio) => sum + (isPortrait(ratio) ? 1 : ratio), 0);
  return Math.max(
    ...ratios.map((ratio) =>
      isPortrait(ratio) ? Math.min(room / total, PORTRAIT_MAX_WIDTH) / ratio : room / total,
    ),
  );
};

/** 画像の組の高さ。1 枚目の横長は全幅、続きは 2 枚ずつ、縦長は入るだけ横に並ぶ */
const imagesHeight = (ratios: number[], width: number) => {
  const rows: number[][] = [];
  let used = Infinity;
  ratios.forEach((ratio, i) => {
    const basis = isPortrait(ratio)
      ? PORTRAIT_BASIS
      : i === 0
        ? width
        : width * LANDSCAPE_BASIS_RATE;
    if (used + COLUMN_GAP + basis > width) {
      rows.push([ratio]);
      used = basis;
    } else {
      rows[rows.length - 1].push(ratio);
      used += COLUMN_GAP + basis;
    }
  });
  return rows.reduce((sum, row) => sum + rowHeight(row, width) + BLOCK_GAP, 0);
};

export const showcaseLayoutOf = ({
  title,
  segments,
  ratioOf,
  coverRatio,
  imageRatios,
}: {
  title: string;
  segments: MarkdownSegment[];
  /** 本文の画像の縦横比 */
  ratioOf: (image: Extract<MarkdownSegment, { kind: 'images' }>['images'][number]) => number;
  /** 代表画像の縦横比。無ければ null */
  coverRatio: number | null;
  /** 並べる画像の縦横比 */
  imageRatios: number[];
}): 'beside' | 'stacked' => {
  if (coverRatio === null && imageRatios.length === 0) return 'stacked';
  const words = segments.reduce(
    (sum, segment) =>
      sum +
      (segment.kind === 'text'
        ? textHeight(segment.body)
        : imagesHeight(segment.images.map(ratioOf), WORDS_WIDTH)),
    Math.ceil(widthOf(title) / TITLE_CHARS_PER_LINE) * TITLE_LINE_HEIGHT,
  );
  const cover =
    coverRatio === null ? 0 : Math.min(IMAGES_WIDTH / coverRatio, COVER_MAX_HEIGHT) + BLOCK_GAP;
  const images = cover + imagesHeight(imageRatios, IMAGES_WIDTH);
  return words > images + ALLOWED_GAP ? 'stacked' : 'beside';
};
