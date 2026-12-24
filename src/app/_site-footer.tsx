import type { ReactNode } from 'react';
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
          <span aria-hidden data-landing="name-backdrop" />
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
