import type { CSSProperties } from 'react';

/** 粒と濃さを決めて、継ぎ目なく敷き詰められる 1 枚の模様にする */
const tile = (size: number, frequency: number, seed: number, matrix: string) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='g' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='3' seed='${seed}' stitchTiles='stitch'/><feColorMatrix type='matrix' values='${matrix}'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

/** 細かい粒 */
const FINE = tile(256, 0.85, 7, '0 0 0 0 0.137  0 0 0 0 0.125  0 0 0 0 0.122  0.75 0 0 0 -0.3');
/** 大きなむら。同じ形の繰り返しが目につかないよう、1 枚を大きくする */
const UNEVEN = tile(1200, 0.005, 31, '0 0 0 0 0.2  0 0 0 0 0.2  0 0 0 0 0.17  0.22 0 0 0 -0.06');
const PAPER: CSSProperties = { backgroundImage: `${FINE}, ${UNEVEN}` };

/**
 * 紙のざらつき（刷り込み v9 の grain）。細かい粒と大きなむらを重ね、乗算で地に刷る。
 * 置いた箱いっぱいに広がる。箱は `relative` にする。
 * 小さな模様を敷き詰める。ページの大きさの 1 枚にフィルターを掛けると、Safari の描ける大きさを超えたときに、
 * ざらつきが丸ごと消えるため
 */
export const TopGrain = () => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-0 mix-blend-multiply"
    style={PAPER}
  />
);
