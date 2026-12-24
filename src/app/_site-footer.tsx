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

/** リンクに添える言葉。左の字から順に現れるよう、1 字ずつに分ける。読み上げには、リンクの中の続いた文を使う */
const Note = ({ text }: { text: string }) => {
  const letters = Array.from(`${text} ─`);
  return (
    <span aria-hidden className="text-body-sm leading-body-sm tracking-normal whitespace-pre">
      {letters.map((letter, index) => (
        <span
          key={index}
          data-landing="letter"
          className="inline-block"
          style={{ '--flow-order': index / (letters.length - 1) } as CSSProperties}
        >
          {letter}
        </span>
      ))}
    </span>
  );
};

const ABOUT_NOTE = '自己紹介とかできる仕事のこととか';
const CONTACT_NOTE = '連絡先とか';
const NAV_ROW = 'col-span-2 grid grid-cols-subgrid items-center justify-items-end';
const NAV_LINK = 'relative font-nav hover:text-text';

/**
 * 両脇のナビと入れ替わって現れる、フッターのナビ。フッターの主役として大きく置く。
 * 上と右の負の余白は、字のまわりの隙間の分。字の上端をサイト名に、右端を中身の端に揃える
 */
const LandingNav = () => (
  <ul className="-mt-[0.12em] -mr-[0.02em] ml-auto grid grid-cols-[auto_auto] gap-x-[28px] text-[length:var(--flow-nav-size)] leading-[1.02] tracking-[-0.01em] max-lg:hidden">
    <li className={NAV_ROW}>
      <Note text={ABOUT_NOTE} />
      <a href={routes.about} data-landing="about" className={NAV_LINK}>
        ABOUT<span className="sr-only"> {ABOUT_NOTE}</span>
      </a>
    </li>
    <li className={NAV_ROW}>
      <Note text={CONTACT_NOTE} />
      <span data-landing="contact">
        <ContactEntry page={routes.home} className={`block ${NAV_LINK}`}>
          CONTACT<span className="sr-only"> {CONTACT_NOTE}</span>
        </ContactEntry>
      </span>
    </li>
  </ul>
);

/**
 * 公開ページのフッター。広い画面では、両脇のサイト名とナビを引き継ぐ。入れ替わる動きは _site-footer.css が持つ。
 * 狭い画面では、SiteNav のサイト名とナビがフッターの上にも留まるので、ここには出さない
 */
export const SiteFooter = () => (
  <footer
    lang="ja"
    className="relative flex flex-col gap-stack-md px-[var(--top-edge)] pb-[140px] text-text-secondary lg:gap-[72px] lg:px-[var(--flow-inset)] lg:pb-[48px]"
  >
    <div className="flex">
      <div className="w-[262px] shrink-0">
        <p
          data-landing="name"
          className="mb-[12px] font-site-name text-site-name leading-[18px] max-lg:hidden"
        >
          synsk.me
        </p>
        <p className="text-body-sm leading-body-sm">
          {SITE_INTRODUCTION.text} {SITE_INTRODUCTION.call.label}
        </p>
      </div>
      <LandingNav />
    </div>
    <div className="flex flex-wrap items-baseline gap-x-[24px] gap-y-[8px] text-[12px] lg:justify-between">
      <div className="flex items-baseline gap-x-[24px]">
        <span>© {new Date().getFullYear()} synsk</span>
        <QuietLink href={routes.privacy}>プライバシーポリシー</QuietLink>
        <QuietLink href={routes.noteFeed}>RSS</QuietLink>
      </div>
      <ul aria-label="過去のサイト" className="flex gap-x-[20px]">
        {PAST_SITES.map(({ year, host }) => (
          <li key={host}>
            <QuietLink href={`https://${host}`}>{year}</QuietLink>
          </li>
        ))}
      </ul>
    </div>
  </footer>
);
