'use client';

import { useEffect, useRef } from 'react';

/*
 * unfocus（design/DESIGN.md の Overview）。人の眼の見え方の研究にもとづき、止まっていても視界の端は
 * わずかにぼけ、スクロールで景色が流れるとぼけが強まる。根拠と式は #410 の宣言
 * https://github.com/ksyunnnn/synsk.me/issues/410#issuecomment-7729849022 にある。
 *
 * 画面の中心を見ている点とみなし、中心からの角度 E（度）と景色が流れる速さ v（度/秒）から、
 * ぼけ（ガウスの標準偏差、分角）を決める：
 *   σ(E, v) = 1′ × max(0, E − 7.5) ＋ 1′ × (1 + E / 2.6) × (M(v) − 1)
 *   M(v) = 1（v ≤ 2）、(v / 2)^0.6（v > 2）
 * 第 1 項は Patney et al. 2016 の「ほとんど区別できない」周辺のぼけ（7.5° より外で 1° ごとに 1′）。
 * 第 2 項は、中心の細かさ 1′（Strasburger 2020）に中心からの落ち方（E2 = 2.6°、Strasburger et al. 2011）
 * を掛け、流れによる落ち（Demer & Amjadi 1993）で増えた分。組み合わせ方は Claude が決めた。
 * 角度と画素は、CSS の基準の画素 1px = 0.0213°（W3C、腕の長さ 28 インチ）で換算する。
 *
 * 画面に固定した透明な膜を中心からの角度で輪に分け、輪ごとに後ろをぼかす（backdrop-filter）。
 * 膜は視界の上・左右の文字の下に置く
 *
 * 眼鏡（試し、https://github.com/ksyunnnn/synsk.me/issues/410#issuecomment-7730661976 ）：上の眼の見え方に、
 * レンズを足す。画面に内接する楕円をレンズの縁とし、その外（画面の四隅）は矯正されない視界として一定の強さで
 * ぼかす。縮尺とぼけの量は Claude が置いた仮の値で、論文に無い。基準の距離では画面全体がレンズのぼけない
 * 範囲（目を 30° 回しても非点収差 0、Dürsteler 2016）に入るので、事実どおりでは何も変わらないため
 *
 * レンズの中心は、訪問者の視線についていく（https://github.com/ksyunnnn/synsk.me/issues/410#issuecomment-7731275509 ）。
 * 眼鏡をかけた人は、読みたい所へ頭を向け、レンズの中心を通して見る（Dürsteler 2016：左右 30° ほどより外は
 * 「the majority of persons have already rotated the head」）。ページの上のほうでは画面の上寄り、いちばん下では
 * 下寄り、その間はまん中に、眼の輪とレンズの楕円の中心を置く。ページの上端と下端も読めるようにするため
 */

/** CSS の基準の画素 1px の視角（度） */
const DEG_PER_PX = 0.0213;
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

/** 輪の境目（度）。画面いっぱいのぼかしは重いので、輪は少なくする（13 枚でスクロールがカクついた、#410）。
    ぼけが 0 の輪は描かない */
const RING_EDGES = [0, 7.5, 10.5, 14, 18, 90];
/** 輪の境目をにじませる幅（度）。輪が少なく段差が大きいので、広めににじませる */
const FEATHER = 1;

/** レンズの外のぼけ（標準偏差、px）。近視 −2D・瞳孔 4mm と仮に置き、ぼけの円 ≈ 瞳孔の径 × 度数 ≈ 27.5′（直径）
    を、1px = 0.0213° で直径約 21.5px とし、その 1/4 を標準偏差とした。Claude が置いた仮の値 */
const UNCORRECTED_BLUR = 5.4;
/** レンズの縁のにじみの幅（px）。眼の近くのフレームはピントが合わないので線にしない。Claude が置いた仮の値 */
const LENS_EDGE = 40;

/** ページの上端・下端でのレンズの中心の高さ（画面の高さに対する割合）。Claude が置いた仮の値 */
const LENS_TOP = 0.3;
const LENS_BOTTOM = 0.7;
/** 上端・下端から、通常の見え方（レンズの中心がまん中、係数 1、縁のぼけ 0）へ移り終えるまでのスクロールの長さ（px）。
    スクロールし始めたらすぐ移るように（オーナー、#410）。上の余白 80px が画面の外へ出て、最初のカードが上端に来るあたり */
const LENS_SHIFT = 120;
/** 上端・下端にいるときに、ぼけの強さに掛ける係数。中ほどは 1。オーナーが 3 案から選んだ「大」（#410） */
const END_BLUR = 0.25;
/** 最上段・最下段で、レンズの中心に近い側の画面の縁に足す帯のぼけ。人の眼の視界は、どの方向でも縁がぼやけるため
    （#410）。幅は上の余白 80px と、カードに 80px ほどかかる分。どちらも Claude が置いた仮の値 */
const EDGE_BAND = 160;
const EDGE_BLUR = 2;
/** 最上段では、上の縁の帯のかわりに、右上の角を中心にした楕円でぼかす（オーナーの指示、#410）。最初のカードの右上に
    かかる大きさ（横の半径は画面の幅の 60%、縦の半径は 320px）。Claude が置いた仮の値 */
const TOP_CORNER = 'radial-gradient(60% 320px at 100% 0, #000 0, transparent 100%)';

/** 流れによるぼけ（第 2 項）を出すか */
const SLIP_ENABLED = true;
/** 流れによるぼけを控えめにする係数（オーナー：「流れによるぼけ、控えめで試してみようか」、#410）。Claude が置いた仮の値 */
const SLIP_SCALE = 0.2;
/** 流れによって足されるぼけの上限（分角）。止まっているときの見え方は変えず、足される分だけを抑える
    （オーナー：「ぼけの上限を設定しましょう」「ギリギリ気づくくらい」、#410）。1px 相当。Claude が置いた仮の値 */
const SLIP_MAX = 1 * 60 * DEG_PER_PX;

/** 速さのならし。スクロールの位置は 1 こまおきにしか変わらないことがあるため。Claude が置いた仮の値 */
const SPEED_DECAY = 0.85;
/** 1 こまで、流れによる落ち M を目標へ寄せる割合。止まってから戻る速さ。Claude が置いた仮の値 */
const EASE = 0.2;
/** 1 こまでこれより大きく動いたら、位置の復元などの飛びとみなす（px） */
const JUMP = 200;

const arcminToPx = (arcmin: number) => arcmin / 60 / DEG_PER_PX;

/** 中心からの角度 E（度）と流れによる落ち M での、ぼけの標準偏差（px） */
const blurAt = (e: number, m: number) =>
  arcminToPx(
    PERIPHERAL_RATE * Math.max(0, e - FOVEAL_RADIUS) + Math.min(SLIP_SCALE * MAR0 * (1 + e / E2) * (m - 1), SLIP_MAX),
  );

/** 流れの速さ v（度/秒）での見え方の落ち（中心の何倍の細かさしか見分けられないか） */
const slipLoss = (v: number) => (v <= SLIP_TOLERANCE ? 1 : (v / SLIP_TOLERANCE) ** SLIP_EXPONENT);

const rings = RING_EDGES.slice(0, -1).map((from, i) => {
  const to = RING_EDGES[i + 1];
  const [a, b] = [from / DEG_PER_PX, to / DEG_PER_PX];
  const f = FEATHER / DEG_PER_PX;
  const inner = i === 0 ? '#000 0' : `transparent ${a - f}px, #000 ${a + f}px`;
  return {
    /** 輪の代表の角度（度）。中ほどの値 */
    e: (from + Math.min(to, 22)) / 2,
    mask: `radial-gradient(circle at 50% var(--lens-y, 50%), ${inner}, #000 ${b - f}px, transparent ${b + f}px)`,
  };
});

/** スクロールの位置での、レンズの中心の高さ（px）と、ぼけの強さに掛ける係数 */
const lensAt = () => {
  const h = innerHeight;
  const max = Math.max(document.documentElement.scrollHeight - h, 0);
  const span = LENS_SHIFT;
  const nearTop = 1 - Math.min(scrollY / span, 1);
  const nearBottom = 1 - Math.min((max - scrollY) / span, 1);
  return {
    y: h * (0.5 - (0.5 - LENS_TOP) * nearTop + (LENS_BOTTOM - 0.5) * nearBottom),
    k: 1 - (1 - END_BLUR) * Math.max(nearTop, nearBottom),
    nearTop,
    nearBottom,
  };
};

/** ぼけ（px）を、上端・下端の係数（`--blur-k`）を掛けた backdrop-filter の値にする */
const filterFor = (px: number) =>
  px < 0.05 ? 'none' : `blur(calc(${px.toFixed(2)}px * var(--blur-k, 1)))`;

export const TopUnfocus = () => {
  const layer = useRef<HTMLDivElement>(null);

  // レンズの中心を、スクロールの位置に合わせて動かす
  useEffect(() => {
    let frame = 0;
    let last = '';
    const place = () => {
      frame = 0;
      // 値が変わらない間は書き換えない。書き換えるたびに、膜のぼかしをすべて描き直すため
      const { y, k, nearTop, nearBottom } = lensAt();
      const value = `${Math.round(y)}px ${k.toFixed(2)} ${nearTop.toFixed(2)} ${nearBottom.toFixed(2)}`;
      if (value === last) return;
      last = value;
      const root = layer.current;
      if (!root) return;
      root.style.setProperty('--lens-y', `${Math.round(y)}px`);
      root.style.setProperty('--blur-k', k.toFixed(2));
      // 縁の帯：中ほど（0）では描かない
      root.querySelectorAll<HTMLElement>('[data-edge]').forEach((band) => {
        const near = band.dataset.edge === 'top' ? nearTop : nearBottom;
        band.style.display = near > 0.01 ? '' : 'none';
        band.style.backdropFilter = `blur(${(EDGE_BLUR * near).toFixed(2)}px)`;
      });
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    return () => {
      removeEventListener('scroll', request);
      removeEventListener('resize', request);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const elements = [...(layer.current?.querySelectorAll<HTMLElement>('[data-ring]') ?? [])];
    const apply = (m: number) =>
      elements.forEach((element, i) => {
        const filter = filterFor(blurAt(rings[i].e, m));
        element.style.backdropFilter = filter;
        // ぼけない輪は描かない。マスクの付いた層が残るだけでも描き直しの手間がかかるため
        element.style.display = filter === 'none' ? 'none' : '';
      });
    // 止まっているときの周辺のぼけ（第 1 項）は、動きではないので、動きを減らす設定でも出す
    apply(1);
    if (!SLIP_ENABLED) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let lastY = scrollY;
    let lastT = performance.now();
    let speed = 0;
    let m = 1;
    let frame = 0;
    const tick = (now: number) => {
      const dy = Math.abs(scrollY - lastY);
      // 止まった後の最初のこまは、スクロールの知らせからの時間が短く測られるので、1 こま分（16ms）を下限にする
      const dt = Math.max(now - lastT, 16);
      lastY = scrollY;
      lastT = now;
      speed = dy > JUMP ? 0 : Math.max(dy / dt, speed * SPEED_DECAY);
      const target = slipLoss(speed * 1000 * DEG_PER_PX);
      m += (target - m) * EASE;
      if (m - 1 < 0.01 && target - 1 < 0.01) {
        m = 1;
        speed = 0;
        apply(1);
        frame = 0;
        return;
      }
      apply(m);
      frame = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      if (frame) return;
      lastT = performance.now();
      frame = requestAnimationFrame(tick);
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={layer} aria-hidden className="pointer-events-none fixed inset-0">
      {rings.map(({ mask }) => (
        <div key={mask} data-ring className="absolute inset-0" style={{ maskImage: mask }} />
      ))}
      {(['top', 'bottom'] as const).map((edge) => (
        <div
          key={edge}
          data-edge={edge}
          className="absolute inset-0"
          style={{
            display: 'none',
            maskImage:
              edge === 'top' ? TOP_CORNER : `linear-gradient(to top, #000 0, transparent ${EDGE_BAND}px)`,
          }}
        />
      ))}
      {/* 眼鏡のレンズの外：画面の幅と高さの楕円（中心はレンズの中心）の外を、矯正されない視界としてぼかす */}
      <div
        className="absolute inset-0"
        style={{
          backdropFilter: filterFor(UNCORRECTED_BLUR),
          maskImage: `radial-gradient(50% 50% at 50% var(--lens-y, 50%), transparent calc(100% - ${LENS_EDGE}px), #000 100%)`,
        }}
      />
    </div>
  );
};
