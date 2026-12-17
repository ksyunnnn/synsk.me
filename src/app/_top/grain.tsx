/**
 * 紙のざらつき（刷り込み v9 の grain）。細かい粒と大きなむらを重ね、乗算で地に刷る。
 * 置いた箱いっぱいに広がる。箱は `relative` にする
 */
export const TopGrain = () => (
  <svg
    aria-hidden
    className="pointer-events-none absolute inset-0 h-full w-full mix-blend-multiply"
  >
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} seed={7} result="n" />
      <feColorMatrix
        in="n"
        type="matrix"
        values="0 0 0 0 0.137  0 0 0 0 0.125  0 0 0 0 0.122  0.75 0 0 0 -0.3"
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
);
