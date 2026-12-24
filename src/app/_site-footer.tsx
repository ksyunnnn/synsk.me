import type { CSSProperties, ReactNode } from 'react';
import { ContactEntry } from '@/features/contact/components/contact-entry';
import { SITE_INTRODUCTION, linkTargetOf } from '@/shared/domain/site';
import { routes } from '@/shared/routes';
import '@/app/_site-footer.css';

const PAST_SITES = [
  { year: 2026, host: '2026-interim.synsk.me' },
  { year: 2024, host: '2024.synsk.me' },
  { year: 2019, host: 'syunsukekobashi.co' },
  { year: 2018, host: 'syunsukekobashi.firebaseapp.com' },
];

const QuietLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} {...linkTargetOf(href)} className="block w-fit py-[3px] hover:text-text">
    {children}
  </a>
);

const NAV_LINK =
  'block w-fit rounded-paper bg-surface/92 pt-[0.04em] pr-[0.06em] pl-[0.12em] font-nav hover:text-text';

/** 両脇のナビと入れ替わって現れる、フッターのナビ。主役として、カードと同じ紙に大きく置く */
const LandingNav = () => (
  <ul className="-mr-[0.12em] ml-auto flex flex-col items-end gap-[4px] text-[136px] leading-[1.02] tracking-[0.06em] max-lg:hidden">
    <li data-landing="about">
      <a href={routes.about} className={NAV_LINK}>
        ABOUT
      </a>
    </li>
    <li data-landing="contact">
      <ContactEntry page={routes.home} className={NAV_LINK}>
        CONTACT
      </ContactEntry>
    </li>
  </ul>
);

/** 説明文の途中から右へ抜けて、目線をナビへ送る矢印。空きは埋めず、短いまま置く */
const Arrow = () => (
  <span
    aria-hidden
    data-landing="arrow"
    className="absolute top-[calc(100%+8px)] left-[154px] h-px w-[162px] bg-separator max-lg:hidden"
  >
    <span className="absolute right-0 bottom-0 h-px w-[22px] origin-bottom-right rotate-45 bg-separator" />
  </span>
);

/** むらのある形のマスク。`gain` が大きいほど境目がはっきりし、`offset` が小さいほど残る所が減る */
const unevenMask = (seed: number, gain: number, offset: number) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='150' height='86'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.035' numOctaves='2' seed='${seed}'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${gain} 0 0 0 ${offset}'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};
/** 外へ向かって薄くし、輪郭を出さない */
const FADE = 'radial-gradient(closest-side, #000 35%, transparent)';
const GLASS: CSSProperties[] = [
  { backdropFilter: 'blur(0.6px) brightness(1.01)', maskImage: FADE },
  {
    backdropFilter: 'blur(2px) brightness(1.01)',
    maskImage: `${FADE}, ${unevenMask(3, 5, -2.2)}`,
  },
  {
    backdropFilter: 'blur(6px) brightness(1.01)',
    maskImage: `${FADE}, ${unevenMask(8, 6, -3)}`,
  },
];

/**
 * サイト名の後ろの、むらのあるガラス。強さの違うぼけを重ね、場所によって地の溶け方を変える。
 * 動きの付いた箱の中に置くと後ろの地に届かないので、囲む箱を作らずに並べる
 */
const UnevenGlass = () =>
  GLASS.map((style, index) => (
    <span
      key={index}
      aria-hidden
      data-landing="name-backdrop"
      className="absolute -inset-x-[48px] -inset-y-[34px] mask-intersect"
      style={style}
    />
  ));

const LINK_GROUP = 'flex items-baseline gap-x-[12px]';

/**
 * 公開ページのフッター。広い画面では、両脇のサイト名とナビを引き継ぐ。入れ替わる動きは _site-footer.css が持つ。
 * 狭い画面では、サイト名だけを引き継ぐ。ナビは SiteNav のものがフッターの上にも留まるので、ここには出さない
 */
export const SiteFooter = () => (
  <footer
    lang="ja"
    className="relative flex flex-col gap-stack-md px-[var(--top-edge)] pb-[140px] text-text-secondary lg:gap-[72px] lg:px-[var(--flow-inset)] lg:pb-[48px]"
  >
    <div className="flex">
      <div className="w-[262px] shrink-0 lg:pt-[21px]">
        <div className="relative mb-[12px] w-fit">
          <UnevenGlass />
          <p data-landing="name" className="relative font-site-name text-site-name leading-[18px]">
            synsk.me
          </p>
        </div>
        <p className="relative text-body-sm leading-body-sm">
          {SITE_INTRODUCTION.text} {SITE_INTRODUCTION.call.label}
          <Arrow />
        </p>
      </div>
      <LandingNav />
    </div>
    {/* 仲間どうしは近く、違う仲間とは離す。サイトの情報、中身のページ、過去のサイトの順 */}
    <div className="flex items-baseline gap-x-[32px] gap-y-[8px] text-[12px] max-md:flex-col">
      <div className={LINK_GROUP}>
        <span>© {new Date().getFullYear()} synsk</span>
        <QuietLink href={routes.privacy}>プライバシーポリシー</QuietLink>
        <QuietLink href={routes.noteFeed}>RSS</QuietLink>
      </div>
      <div className={LINK_GROUP}>
        <QuietLink href={routes.activities}>ACTIVITIES</QuietLink>
        <QuietLink href={routes.lab}>LAB</QuietLink>
      </div>
      <ul aria-label="過去のサイト" className={`${LINK_GROUP} lg:ml-auto`}>
        {PAST_SITES.map(({ year, host }) => (
          <li key={host}>
            <QuietLink href={`https://${host}`}>{year}</QuietLink>
          </li>
        ))}
      </ul>
    </div>
  </footer>
);
