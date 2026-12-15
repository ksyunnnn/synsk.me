/*
 * トップの視界のぼけ（unfocus）の計算。描画は unfocus.tsx が持ち、ここは数だけを扱う。
 *
 * ぼけるのは物ではなく視界（design/DESIGN.md の Overview の「ピントを外したときのぼやけた視界」）。
 * 人の眼の見え方の研究にもとづき、止まっていても視界の端はわずかにぼけ、スクロールで景色が流れると
 * ぼけがわずかに強まる。根拠と式は #410 のコメントにある
 * （https://github.com/ksyunnnn/synsk.me/issues/410#issuecomment-7729849022 ）。
 *
 * 画面の中心からの角度 E（度）と、流れによる見え方の落ち M から、ぼけ（ガウスの標準偏差、分角）を決める：
 *   σ(E, M) = 1′ × max(0, E − 7.5) ＋ min(0.2 × 1′ × (1 + E / 2.6) × (M − 1), 1px)
 *   M(v) = 1（v ≤ 2°/秒）、(v / 2)^0.6（v > 2°/秒）
 * 第 1 項は Patney et al. 2016 の「ほとんど区別できない」周辺のぼけ。第 2 項は、中心の細かさ 1′（Strasburger
 * 2020）に中心からの落ち方（E2 = 2.6°、Strasburger et al. 2011）を掛け、流れによる落ち（Demer & Amjadi 1993）で
 * 増えた分を、ギリギリ気づくくらいに弱めたもの。組み合わせ方と弱め方は、Claude が置き、オーナーが画面で確かめて
 * 承認した（2026-12-15）。角度と画素は、CSS の基準の画素 1px = 0.0213°（W3C、腕の長さ 28 インチ）で換算する。
 *
 * 眼鏡：画面に内接する楕円をレンズの縁とし、その外は矯正されない視界として一定の強さでぼかす。レンズの中心は
 * 訪問者の視線についていき、ページの上端では画面の上寄り、下端では下寄りにある（眼鏡をかけた人は、読みたい所へ
 * 頭を向けてレンズの中心で見る。Dürsteler 2016）。値は Claude が置き、オーナーが画面で確かめて承認した（2026-12-15）
 */

/** CSS の基準の画素 1px の視角（度）。W3C CSS Values and Units Level 4 の reference pixel */
export const DEG_PER_PX = 0.0213;
/** 周辺のぼけが始まる角度（度）。Patney et al. 2016 の desktop の central foveal radius */
const FOVEAL_RADIUS = 7.5;
/** 中心の外で、1° ごとに増える周辺のぼけ（分角）。Patney et al. 2016 */
const PERIPHERAL_RATE = 1;
/** 中心の見分けられる細かさ（分角）。Strasburger 2020 の S0 = 1′ */
const MAR0 = 1;
/** 見分けられる細かさが中心の 2 倍になる角度（度）。grating acuity、Strasburger et al. 2011 の Table 4 */
const E2 = 2.6;
/** これ以下の流れでは見え方が落ちない（度/秒）。Demer & Amjadi 1993 */
const SLIP_TOLERANCE = 2;
/** 流れの速さに対する見え方の落ち方の指数。Demer & Amjadi 1993 */
const SLIP_EXPONENT = 0.6;
/** 流れによるぼけを、ギリギリ気づくくらいに弱める係数 */
const SLIP_SCALE = 0.2;
/** 流れによって足されるぼけの上限（分角）。1px 相当。止まっているときの見え方は変えず、足される分だけを抑える */
const SLIP_MAX = 1 * 60 * DEG_PER_PX;

/** 輪の境目（度）。画面いっぱいのぼかしは重いので、輪は少なくする（13 枚でスクロールがカクついた） */
const RING_EDGES = [0, 7.5, 10.5, 14, 18, 90];
/** 輪の境目をにじませる幅（度）。輪が少なく段差が大きいので、広めににじませる */
const FEATHER = 1;

/** レンズの外のぼけ（標準偏差、px）。近視 −2D・瞳孔 4mm から、ぼけの円 ≈ 瞳孔の径 × 度数 ≈ 27.5′（直径、
    約 21.5px）とし、その 1/4 を標準偏差とした */
export const UNCORRECTED_BLUR = 5.4;
/** レンズの縁のにじみの幅（px）。眼の近くのフレームはピントが合わないので線にしない */
export const LENS_EDGE = 40;

/** ページの上端・下端でのレンズの中心の高さ（画面の高さに対する割合） */
const LENS_TOP = 0.3;
const LENS_BOTTOM = 0.7;
/** 上端・下端から、通常の見え方へ移り終えるまでのスクロールの長さ（px）。上の余白 80px が画面の外へ出て、
    最初のカードが上端に来るあたり */
const LENS_SHIFT = 120;
/** 上端・下端にいるときに、ぼけの強さに掛ける係数。中ほどは 1 */
const END_BLUR = 0.25;
/** 最上段の右上の角と、最下段の下の縁に足すぼけ（px）。人の眼の視界は、どの方向でも縁がぼやけるため */
export const EDGE_BLUR = 2;
/** 最下段の下の縁の帯の幅（px） */
export const EDGE_BAND = 160;
/** 最上段の右上の角の楕円。最初のカードの右上にかかる大きさ */
export const TOP_CORNER = 'radial-gradient(60% 320px at 100% 0, #000 0, transparent 100%)';

const arcminToPx = (arcmin: number) => arcmin / 60 / DEG_PER_PX;

/** 中心からの角度 e（度）と、流れによる見え方の落ち m での、ぼけの標準偏差（px） */
export const blurAt = (e: number, m: number) =>
  arcminToPx(
    PERIPHERAL_RATE * Math.max(0, e - FOVEAL_RADIUS) + Math.min(SLIP_SCALE * MAR0 * (1 + e / E2) * (m - 1), SLIP_MAX),
  );

/** 流れの速さ v（度/秒）での見え方の落ち（中心の何倍の細かさしか見分けられないか） */
export const slipLoss = (v: number) => (v <= SLIP_TOLERANCE ? 1 : (v / SLIP_TOLERANCE) ** SLIP_EXPONENT);

/** 中心からの角度で分けた輪。e は輪の代表の角度（度）、mask は輪の形（中心はレンズの中心 `--lens-y`） */
export const rings = RING_EDGES.slice(0, -1).map((from, i) => {
  const to = RING_EDGES[i + 1];
  const [a, b] = [from / DEG_PER_PX, to / DEG_PER_PX];
  const f = FEATHER / DEG_PER_PX;
  const inner = i === 0 ? '#000 0' : `transparent ${a - f}px, #000 ${a + f}px`;
  return {
    e: (from + Math.min(to, 22)) / 2,
    mask: `radial-gradient(circle at 50% var(--lens-y, 50%), ${inner}, #000 ${b - f}px, transparent ${b + f}px)`,
  };
});

/**
 * スクロールの位置 y・画面の高さ h・ページの高さ page での、レンズの中心の高さ（px）、ぼけの強さに掛ける係数 k、
 * 上端・下端への近さ（1 で端、0 で端から LENS_SHIFT 以上離れた）
 */
export const lensAt = (y: number, h: number, page: number) => {
  const max = Math.max(page - h, 0);
  const nearTop = 1 - Math.min(Math.max(y, 0) / LENS_SHIFT, 1);
  const nearBottom = 1 - Math.min(Math.max(max - y, 0) / LENS_SHIFT, 1);
  return {
    y: h * (0.5 - (0.5 - LENS_TOP) * nearTop + (LENS_BOTTOM - 0.5) * nearBottom),
    k: 1 - (1 - END_BLUR) * Math.max(nearTop, nearBottom),
    nearTop,
    nearBottom,
  };
};
