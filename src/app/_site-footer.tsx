import type { CSSProperties, ReactNode } from 'react';
import { unevenMask } from '@/app/_site-footer-glass';
import { SiteFooterLinks } from '@/app/_site-footer-links';
import { SiteFooterName } from '@/app/_site-footer-name';
import type { SiteSection } from '@/app/_site-nav';
import { ContactEntry } from '@/features/contact/components/contact-entry';
import { notoSansJp } from '@/lib/fonts';
import { SITE_INTRODUCTION, X_URL, linkTargetOf } from '@/shared/domain/site';
import { routes } from '@/shared/routes';
import '@/app/_top/layout.css';
import '@/app/_site-footer.css';

const PAST_SITES = [
  { year: 2026, host: '2026-interim.synsk.me' },
  { year: 2024, host: '2024.synsk.me' },
  { year: 2019, host: 'syunsukekobashi.co' },
  { year: 2018, host: 'syunsukekobashi.firebaseapp.com' },
];

const QuietLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a
    href={href}
    {...linkTargetOf(href)}
    className="block w-fit py-[3px] hover:text-text max-md:py-[10px] max-md:leading-[24px]"
  >
    {children}
  </a>
);

const LANDING_PAPER = 'rounded-paper bg-surface/92';
const LANDING_LINK = 'block pt-[0.04em] pr-[0.06em] pl-[0.12em] font-nav hover:text-text';

/**
 * 両脇のナビと入れ替わって現れる、フッターのナビ。主役として、カードと同じ紙に大きく置く。読む文字ではなく像として
 * 見せるので、大きさは画面に対して決める。紙は初めから置いてあり、字だけが現れる
 */
const LandingNav = ({ section, contactPage }: { section?: SiteSection; contactPage: string }) => (
  <ul className="-mr-[0.12em] ml-auto flex flex-col items-end gap-[4px] text-[136px] leading-[1.02] tracking-[0.06em] max-lg:hidden">
    <li className={LANDING_PAPER}>
      <a
        href={routes.about}
        aria-current={section === 'about' ? 'page' : undefined}
        data-landing="about"
        className={LANDING_LINK}
      >
        ABOUT
      </a>
    </li>
    <li className={LANDING_PAPER}>
      <ContactEntry
        page={contactPage}
        aria-current={section === 'contact' ? 'page' : undefined}
        data-landing="contact"
        className={LANDING_LINK}
      >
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

/** 外へ向かって薄くし、輪郭を出さない */
const FADE = 'radial-gradient(closest-side, #000 35%, transparent)';
const GLASS_LAYERS: CSSProperties[] = [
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
  GLASS_LAYERS.map((style, index) => (
    <span
      key={index}
      aria-hidden
      data-landing="name-backdrop"
      className="absolute -inset-x-[48px] -inset-y-[34px] mask-intersect"
      style={style}
    />
  ));

/** サイト名と説明文 */
const Introduction = ({ isNameLink }: { isNameLink: boolean }) => (
  <div className="w-[262px] shrink-0 lg:pt-[21px]">
    <div className="relative mb-[12px] w-fit">
      <UnevenGlass />
      <SiteFooterName isLink={isNameLink} />
    </div>
    <p className="relative text-body-sm leading-body-sm">
      {SITE_INTRODUCTION}
      <Arrow />
    </p>
  </div>
);

const Credit = () => (
  <span className="relative z-[2] mr-[12px]">
    © {new Date().getFullYear()}{' '}
    <a
      href={X_URL}
      {...linkTargetOf(X_URL)}
      aria-label="synsk の Twitter"
      className="-my-[13px] inline-block py-[13px] hover:text-text"
    >
      synsk
    </a>
  </span>
);

const LINK_GROUP = 'flex items-baseline gap-x-[12px] max-md:gap-x-[24px]';

/** 仲間どうしは近く、違う仲間とは離す。744px 未満では、右下に留まる CONTACT と同じ高さに置く */
const BottomRow = () => (
  <div className="flex items-baseline text-label-sm max-md:flex-wrap max-md:items-center">
    <Credit />
    <SiteFooterLinks>
      <div className={LINK_GROUP}>
        <QuietLink href={routes.privacy}>プライバシーポリシー</QuietLink>
        <QuietLink href={routes.noteFeed}>RSS</QuietLink>
      </div>
      <div className={`${LINK_GROUP} max-md:-order-1`}>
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
    </SiteFooterLinks>
  </div>
);

/**
 * 公開ページのフッター。広い画面では、両脇のサイト名とナビを引き継ぐ。入れ替わる動きは _site-footer.css が持つ。
 * 狭い画面では、サイト名だけを引き継ぐ。ナビは SiteNav のものがフッターの上にも出るので、ここには出さない。
 * SiteNav と一緒に置き、同じ `section` と `contactPage` を渡す。地とざらつきは、置いた箱が持つ。
 * main は画面 1 枚より低くせず、余った高さは本文が受け取る。引き継ぎは終わりまでの残りのスクロールの量で進むので、
 * 足りないと、開いたときに両脇の字が消えたり、フッターの字と両方出たりする
 */
export const SiteFooter = ({
  section,
  contactPage = routes.home,
}: {
  section?: SiteSection;
  contactPage?: string;
}) => (
  <footer
    lang="ja"
    className={`${notoSansJp.className} relative flex flex-col gap-stack-md px-[var(--top-edge)] pb-[140px] text-text-secondary max-md:gap-[108px] max-md:pb-[var(--top-nav-bottom)] lg:gap-[72px] lg:px-[var(--footer-inset)] lg:pb-[48px] font-light`}
  >
    <div className="flex">
      <Introduction isNameLink={section !== undefined} />
      <LandingNav section={section} contactPage={contactPage} />
    </div>
    <BottomRow />
  </footer>
);
