import type { CSSProperties } from 'react';

/** 紙の地の明暗。暗い紙だけ `dark` */
export type PaperTone = 'light' | 'dark';

/** 文字列から 1〜997 の数を決める。紙ごとの模様の種にする（試し） */
export const paperSeed = (text: string) =>
  [...text].reduce((sum, ch) => (sum * 31 + (ch.codePointAt(0) ?? 0)) % 997, 7) + 1;

/**
 * 紙のざらつき（試し）。トップのカードと、問い合わせの書く紙に使う。地の粒（baseFrequency 0.85）より粗い粒にする。粒の縦横の比・模様・
 * タイルの大きさは、紙ごとに種から変える。明るい地は暗い粒を乗算、暗い地は明るい粒を screen で重ねる
 */
export const paperGrain = (seed: number, tone: PaperTone): CSSProperties => {
  const fx = (0.55 + (seed % 7) * 0.03).toFixed(2);
  const fy = (0.55 + (seed % 5) * 0.05).toFixed(2);
  const size = 180 + (seed % 4) * 20;
  const matrix =
    tone === 'light'
      ? '0 0 0 0 0.137  0 0 0 0 0.125  0 0 0 0 0.122  0.9 0 0 0 -0.32'
      : '0 0 0 0 0.937  0 0 0 0 0.929  0 0 0 0 0.918  0.9 0 0 0 -0.38';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='g' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${fx} ${fy}' numOctaves='3' seed='${seed}' stitchTiles='stitch'/><feColorMatrix type='matrix' values='${matrix}'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>`;
  return {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    mixBlendMode: tone === 'light' ? 'multiply' : 'screen',
    opacity: tone === 'light' ? 0.55 : 0.3,
  };
};
