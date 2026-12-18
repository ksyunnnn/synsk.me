/*
 * トップの視界のぼけ（unfocus）の計算。描画は unfocus.tsx が持ち、ここは数だけを扱う。
 *
 * ぼけるのは物ではなく視界（design/DESIGN.md の Overview の「ピントを外したときのぼやけた視界」）。
 * 人の眼の見え方の研究にもとづき、止まっていても視界の端はわずかにぼけ、スクロールで景色が流れると
 * ぼけがわずかに強まる。経緯と判断は https://github.com/ksyunnnn/synsk.me/pull/453 にある。
 *
 * 画面の中心からの角度 E（度）と、流れによる見え方の落ち M から、ぼけ（ガウスの標準偏差、分角）を決める：
 *   σ(E, M) = 1′ × max(0, E − 7.5) ＋ min(0.2 × 1′ × (1 + E / 2.6) × (M − 1), 1px)
 *   M(v) = 1（v ≤ 2°/秒）、(v / 2)^0.6（v > 2°/秒）
 * 第 1 項は Patney et al. 2016 の「ほとんど区別できない」周辺のぼけ。第 2 項は、中心の細かさ 1′（Strasburger
 * 2020）に中心からの落ち方（E2 = 2.6°、Strasburger et al. 2011）を掛け、流れによる落ち（Demer & Amjadi 1993）で
 * 増えた分を、ギリギリ気づくくらいに弱めたもの。組み合わせ方と弱め方は、論文には無い。角度と画素は、CSS の基準の画素 1px = 0.0213°（W3C、腕の長さ 28 インチ）で換算する。
 *
 * 眼鏡：画面に内接する楕円をレンズの縁とし、その外は矯正されない視界として一定の強さでぼかす。レンズの中心は
 * 訪問者の視線についていき、ページの上端では画面の上寄り、下端では下寄りにある（眼鏡をかけた人は、読みたい所へ
 * 頭を向けてレンズの中心で見る。Dürsteler 2016）。レンズの大きさとぼけの量は、論文には無い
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

/** 輪の境目（度）。画面いっぱいのぼかしは重いので、輪は少なくする */
const RING_EDGES = [0, 7.5, 10.5, 14, 18, 90];
/** 輪の境目をにじませる幅（度）。輪が少なく段差が大きいので、広めににじませる */
const FEATHER = 1;

/** レンズの外のぼけ（標準偏差、px）。近視 −2D・瞳孔 4mm から、ぼけの円 ≈ 瞳孔の径 × 度数 ≈ 27.5′（直径、
    約 21.5px）とし、その 1/4 を標準偏差とした */
const UNCORRECTED_BLUR = 5.4;
/** レンズの縁のにじみの幅（px）。眼の近くのフレームはピントが合わないので線にしない */
const LENS_EDGE = 40;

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
    PERIPHERAL_RATE * Math.max(0, e - FOVEAL_RADIUS) +
      Math.min(SLIP_SCALE * MAR0 * (1 + e / E2) * (m - 1), SLIP_MAX),
  );

/** 流れの速さ v（度/秒）での見え方の落ち（中心の何倍の細かさしか見分けられないか） */
export const slipLoss = (v: number) =>
  v <= SLIP_TOLERANCE ? 1 : (v / SLIP_TOLERANCE) ** SLIP_EXPONENT;

/** 中心からの角度で分けた輪。from は輪がにじみ始める角度（度）、e は輪の代表の角度（度）、mask は輪の形（中心はレンズの中心 `--lens-y`） */
export const rings = RING_EDGES.slice(0, -1).map((from, i) => {
  const to = RING_EDGES[i + 1];
  const [a, b] = [from / DEG_PER_PX, to / DEG_PER_PX];
  const f = FEATHER / DEG_PER_PX;
  const inner = i === 0 ? '#000 0' : `transparent ${a - f}px, #000 ${a + f}px`;
  return {
    from: Math.max(from - FEATHER, 0),
    e: (from + Math.min(to, 22)) / 2,
    mask: `radial-gradient(circle at 50% var(--lens-y, 50%), ${inner}, #000 ${b - f}px, transparent ${b + f}px)`,
  };
});

/** サイト名が両脇に来る幅（px、layout.css と同じ）。これより狭いと、サイト名は左上に来る */
export const SIDE_WIDTH = 976;
/** サイト名の、画面の左の端からの距離（px、layout.css の --top-edge と同じ） */
export const nameLeft = (w: number) => Math.min(Math.max((w - 725) / 2 - 12, 16), 24);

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

/** スマホで画面を見る距離（cm）。Web ページを見るときの平均、Bababekova et al. 2011 */
const PHONE_DISTANCE = 32.2;
/** デスクトップで画面を見る距離（cm）。W3C の基準の画素の、腕の長さ 28 インチ */
const DESK_DISTANCE = 71.12;
/** 見る距離をスマホからデスクトップへ移す、画面の幅の範囲（px） */
const PHONE_WIDTH = 430;
const DESK_WIDTH = 1440;
/** レンズの中心を右下へずらす長さ（cm） */
const LENS_OFFSET = 0.75;
/** 1440×900 の画面に内接するレンズの、横と縦の半径（px） */
const DESK_LENS = [720, 450];
/** スマホで、レンズの大きさをデスクトップの大きさ（0）から画面に内接する大きさ（1）へ寄せる割合 */
const PHONE_FIT = 0.75;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** 画面の幅 w・高さ h での、レンズの半径（rx・ry）、中心のずれ（右と下へ shift ずつ）、外のぼけ、縁のにじみ（px） */
export const lensShape = (w: number, h: number) => {
  const p = Math.min(Math.max((w - PHONE_WIDTH) / (DESK_WIDTH - PHONE_WIDTH), 0), 1);
  const fit = mix(PHONE_FIT, 1, p);
  // 2 列のカードの組の倍率（layout.css の zoom と同じ）。デスクトップより強くぼかさないよう 1 で止める
  const scale = mix(1, Math.min((w - 56) / 474, 1), fit);
  const angle = (Math.atan(LENS_OFFSET / mix(PHONE_DISTANCE, DESK_DISTANCE, p)) * 180) / Math.PI;
  return {
    rx: mix(DESK_LENS[0], w / 2, fit),
    ry: mix(DESK_LENS[1], h / 2, fit),
    shift: (angle / DEG_PER_PX) * Math.SQRT1_2,
    blur: UNCORRECTED_BLUR * scale,
    edge: LENS_EDGE * scale,
  };
};

/**
 * サイト名が左上に来る幅の、ページの上端でのレンズ。下の縁はそのままに、左上の縁がサイト名の左下 (x, y) を通るよう、
 * 縦の半径と中心の高さを変える。ぼけはサイト名のところまでかかり、その下のカードにはかからない。
 * near は上端への近さ（lensAt の nearTop）、w・h は画面の幅と高さ。返す y は中心の高さ
 */
export const lensOverName = (
  { rx, ry, shift }: { rx: number; ry: number; shift: number },
  name: { x: number; y: number },
  near: number,
  w: number,
  h: number,
) => {
  const center = h / 2 + shift;
  const bottom = center + ry;
  const side = Math.sqrt(Math.max(1 - ((w / 2 + shift - name.x) / rx) ** 2, 0));
  const tall = (bottom - name.y) / (1 + side);
  return { ry: mix(ry, tall, near), y: mix(center, bottom - tall, near) };
};
