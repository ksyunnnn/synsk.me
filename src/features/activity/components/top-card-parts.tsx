import { Fragment, type CSSProperties, type ReactNode } from 'react';
import type { TopCardView } from '@/features/activity/domain/top-card-view';
import { sourceSans } from '@/lib/fonts';

/** トップのカードが共有する部品と組みの指定（#410） */

/** 画像を刷る：白黒にして、乗算で地に重ねる */
export const PRINT = 'max-w-none grayscale contrast-125 brightness-[1.04] mix-blend-multiply';
export const VERTICAL = '[writing-mode:vertical-rl] [text-orientation:mixed]';
/** 欧文の書体の添え書き */
export const META_LATIN = `${sourceSans.className} text-[12px] leading-[1.5] tracking-[0.06em] text-[var(--soft-carbon)]`;

/** 絵文字だけを白黒にする（刷り込み v15 の `.emo`） */
export const withMonoEmoji = (text: string): ReactNode =>
  text.split(/(\p{Extended_Pictographic}️?)/u).map((part, index) =>
    /\p{Extended_Pictographic}/u.test(part) ? (
      <span key={index} className="grayscale-100 contrast-[1.2]">
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );

export const CardImage = ({
  src,
  className,
  style,
}: {
  src: string;
  className: string;
  style?: CSSProperties;
}) => (
  // eslint-disable-next-line @next/next/no-img-element -- 外部の取得元の画像も同じ要素で出すため
  <img src={src} alt="" className={className} style={style} />
);

/**
 * 外部の activity に添える 1 文（例：Published a post on zenn.dev）。カードの添え書きはこの 1 文だけで、
 * ほかの種類のカードでは何も出さない。取得元のアイコンと ↗ は付けない
 */
export const CardExternal = ({
  view,
  className,
  style,
}: {
  view: TopCardView;
  className: string;
  style?: CSSProperties;
}) =>
  view.external === null ? null : (
    <span className={className} style={style}>
      {view.external}
    </span>
  );

/** 題から 1〜997 の数を決める。カードごとの紙の模様の種にする（試し） */
const seedOf = (text: string) =>
  [...text].reduce((sum, ch) => (sum * 31 + (ch.codePointAt(0) ?? 0)) % 997, 7) + 1;

/**
 * カードの紙のざらつき（試し）。地の粒（baseFrequency 0.85）より粗い粒にする。粒の縦横の比・模様・
 * タイルの大きさは、カードごとに種から変える。明るい地は暗い粒を乗算、暗い地は明るい粒を screen で重ねる
 */
const grainOf = (seed: number, tone: CardTone): CSSProperties => {
  const fx = (0.55 + (seed % 7) * 0.03).toFixed(2);
  const fy = (0.55 + (seed % 5) * 0.05).toFixed(2);
  const size = 180 + (seed % 4) * 20;
  const matrix =
    tone === 'light'
      ? '0 0 0 0 0.15  0 0 0 0 0.16  0 0 0 0 0.14  0.9 0 0 0 -0.32'
      : '0 0 0 0 0.86  0 0 0 0 0.83  0 0 0 0 0.77  0.9 0 0 0 -0.38';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='g' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${fx} ${fy}' numOctaves='3' seed='${seed}' stitchTiles='stitch'/><feColorMatrix type='matrix' values='${matrix}'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>`;
  return {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    mixBlendMode: tone === 'light' ? 'multiply' : 'screen',
    opacity: tone === 'light' ? 0.55 : 0.3,
  };
};

/** カードの地の明暗。Dark のカードだけ `dark` */
export type CardTone = 'light' | 'dark';

/**
 * カードの外枠。カード全体を 1 枚の紙にし、画像も文字もこの紙に刷る。紙のざらつきはカード全体に
 * 1 枚だけかけ、外の影は付けない（試し）。行き先があればリンクにする
 */
export const CardFrame = ({
  view,
  tone = 'light',
  children,
}: {
  view: TopCardView;
  tone?: CardTone;
  children: ReactNode;
}) => {
  const { link } = view;
  const className =
    'relative isolate block bg-[var(--mineral-dust)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--deep-petrol)]';
  const card = (
    <>
      {children}
      {link?.isExternal === true && <span className="sr-only">（新しいタブで開きます）</span>}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={grainOf(seedOf(view.title), tone)}
      />
    </>
  );
  if (link === null) return <div className={className}>{card}</div>;
  return (
    <a
      href={link.href}
      {...(link.isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
      className={className}
    >
      {card}
    </a>
  );
};
