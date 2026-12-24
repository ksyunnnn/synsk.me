/**
 * むらのあるガラスの形。ぼけに重ねて、場所によって後ろの溶け方を変える（mask-image の値）。`gain` が大きいほど
 * 境目がはっきりし、`offset` が小さいほど残る所が減る
 */
export const unevenMask = (seed: number, gain: number, offset: number) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='150' height='86'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.035' numOctaves='2' seed='${seed}'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${gain} 0 0 0 ${offset}'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};
