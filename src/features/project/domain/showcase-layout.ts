import type { MarkdownSegment } from '@/shared/domain/markdown';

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

const imagesHeight = (ratios: number[], width: number) =>
  ratios.reduce((sum, ratio) => sum + width / ratio + BLOCK_GAP, 0);

export const showcaseLayoutOf = ({
  title,
  segments,
  ratioOf,
  asideRatios,
}: {
  title: string;
  segments: MarkdownSegment[];
  /** 本文の画像の縦横比 */
  ratioOf: (image: Extract<MarkdownSegment, { kind: 'images' }>['images'][number]) => number;
  /** 代表画像と並べる画像の縦横比 */
  asideRatios: number[];
}): 'beside' | 'stacked' => {
  if (asideRatios.length === 0) return 'stacked';
  const words = segments.reduce(
    (sum, segment) =>
      sum +
      (segment.kind === 'text'
        ? textHeight(segment.body)
        : imagesHeight(segment.images.map(ratioOf), WORDS_WIDTH)),
    Math.ceil(widthOf(title) / TITLE_CHARS_PER_LINE) * TITLE_LINE_HEIGHT,
  );
  return words > imagesHeight(asideRatios, IMAGES_WIDTH) + ALLOWED_GAP ? 'stacked' : 'beside';
};
