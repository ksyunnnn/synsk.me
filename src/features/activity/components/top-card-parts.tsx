import { Fragment, type CSSProperties, type ReactNode } from 'react';
import type { TopCardView } from '@/features/activity/domain/top-card-view';
import { ArrowUpRightIcon } from '@phosphor-icons/react/dist/ssr/ArrowUpRight';
import { SourceIcon } from '@/features/activity/components/source-icon';
import { isExternalSourceName } from '@/features/activity/domain/sources';
import { sourceSans } from '@/lib/fonts';
import { paperGrain, paperSeed, type PaperTone } from '@/shared/components/paper-grain';

/** トップのカードが共有する部品と組みの指定（#410） */

/** 画像を刷る：白黒にして、乗算で地に重ねる */
export const PRINT = 'max-w-none grayscale contrast-125 brightness-[1.04] mix-blend-multiply';
export const VERTICAL = '[writing-mode:vertical-rl] [text-orientation:mixed]';
/** 和文の添え書き */
export const META = 'text-[max(12px,var(--top-text-min,0px))] leading-[1.5] text-text-secondary';
/** 欧文の書体の添え書き */
export const META_LATIN = `${sourceSans.className} text-[max(12px,var(--top-text-min,0px))] leading-[1.5] tracking-[0.06em] text-text-secondary`;

/** META_LATIN の 1 字の幅の見積もり（em、字間 0.06em を含む） */
const advanceOf = (char: string) => {
  if (/[0-9]/.test(char)) return 0.56;
  if (/[ .,·-]/.test(char)) return 0.4;
  return char.charCodeAt(0) < 0x80 ? 0.66 : 1.06;
};
/**
 * 縦組みの添え書きの大きさ。縮めた画面の下限（--top-text-min）まで大きくするが、`height`（px）の 1 行に
 * 収まらなくなる手前で止める。12px でも収まらない長さのときは、12px のまま折り返す
 */
export const verticalMetaSize = (view: TopCardView, height: number) => {
  const length = [...`${view.kind}　${view.date}`].reduce((sum, char) => sum + advanceOf(char), 0);
  return `max(12px, min(var(--top-text-min, 0px), ${(height / length).toFixed(2)}px))`;
};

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
 * 添え書きの種類の欄。外部の activity は、アイコン＋取得元＋↗。アイコンは取得元の共通の部品（source-icon.tsx）で、
 * 添え書きの文字の高さと色にそろえる
 */
export const CardKind = ({ view }: { view: TopCardView }) => {
  if (view.source === null) return view.kind;
  return (
    <span className="inline-flex items-center gap-[5px]">
      {isExternalSourceName(view.source) && <SourceIcon source={view.source} size={13} />}
      <span>
        {view.kind}
        <ArrowUpRightIcon aria-hidden className="inline align-[-0.1em]" />
      </span>
    </span>
  );
};

/** カードの地の明暗。Dark のカードだけ `dark` */
export type CardTone = PaperTone;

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
    'relative isolate block bg-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus';
  const card = (
    <>
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={paperGrain(paperSeed(view.title), tone)}
      />
    </>
  );
  // data-top-card：詳細ページへのつなぎと、指したときの動きが、カードの外枠を見分ける印（src/app/_top/）
  if (link === null)
    return (
      <div data-top-card className={className}>
        {card}
      </div>
    );
  return (
    <a
      data-top-card
      href={link.href}
      {...(link.isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
      className={className}
    >
      {card}
    </a>
  );
};
