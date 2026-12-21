import type { ReactNode } from 'react';
import { INTRODUCTION, WORKS } from '@/app/about/_content';
import { DetailTransition } from '@/app/_top/detail-transition';
import { TopGrain } from '@/app/_top/grain';
import { TopNav } from '@/app/_top/nav';
import { TopUnfocus } from '@/app/_top/unfocus';
import { notoSansJp } from '@/lib/fonts';
import '@/app/_top/layout.css';
import '@/app/_top/detail-transition.css';
import './about.css';

const PHRASE = '[word-break:auto-phrase] [line-break:strict]';

const WorkItems = ({ phrase = '' }: { phrase?: string }) =>
  WORKS.map(({ name, scope }) => (
    <li key={name}>
      <h2 className={`text-body-md ${phrase}`}>{name}</h2>
      <p className={`text-body-sm text-text-secondary ${phrase}`}>{scope}</p>
    </li>
  ));

export const VerticalWorks = () => (
  <ul className="about-vertical mt-stack-lg">
    <WorkItems />
  </ul>
);

export const ContinuedWorks = () => (
  <div className="about-continued mt-stack-lg">
    <ul>
      <WorkItems phrase={PHRASE} />
    </ul>
  </div>
);

export const PaperWorks = () => (
  <ul className="about-papers mt-stack-lg">
    {WORKS.map(({ name, scope }) => (
      <li key={name}>
        <TopGrain />
        <h2 className="relative text-body-md [line-break:strict]">{name}</h2>
        <p className="relative mt-stack-sm text-body-sm text-text-secondary [line-break:strict]">
          {scope}
        </p>
      </li>
    ))}
  </ul>
);

/** About ページ（#488）。`works` は仕事の一覧。`hasUnfocus` ならトップと同じ視界のぼけを重ねる */
export const About = ({
  works,
  hasUnfocus = false,
}: {
  works: ReactNode;
  hasUnfocus?: boolean;
}) => (
  <div
    className={`${notoSansJp.className} relative min-h-screen overflow-x-clip bg-surface font-light text-text`}
  >
    <DetailTransition />
    <div className="top-view relative min-h-screen">
      <TopGrain />
      <main lang="ja" className="about-sheet relative">
        <div className="about-introduction">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={INTRODUCTION.imageSrc} alt="" className="about-photo" />
          <div>
            <h1 className="text-headline-sm">{INTRODUCTION.name}</h1>
            <p className="mt-stack-sm text-body-md [line-break:strict]">{INTRODUCTION.text}</p>
          </div>
        </div>
        {works}
      </main>
    </div>
    {hasUnfocus && <TopUnfocus />}
    <TopNav siteName="link" current="about" />
  </div>
);
