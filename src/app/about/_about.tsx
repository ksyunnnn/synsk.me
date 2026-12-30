import { AI_NOTE, INTRODUCTION, WORKS, WORKS_HEADING } from '@/app/about/_content';
import { DetailTransition } from '@/app/_top/detail-transition';
import { TopGrain } from '@/app/_top/grain';
import { TouchGlass } from '@/app/_touch-glass';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { TopUnfocus } from '@/app/_top/unfocus';
import { notoSansJp } from '@/lib/fonts';
import { routes } from '@/shared/routes';
import '@/app/_top/layout.css';
import '@/app/_top/detail-transition.css';
import './about.css';

const BODY = 'text-body-md leading-body-md [line-break:strict]';

/** About ページ（#488）。自己紹介と仕事の一覧を、1 列に続けて置く */
export const About = () => (
  <div
    className={`${notoSansJp.className} about-view relative min-h-screen overflow-x-clip bg-surface font-light text-text`}
  >
    <DetailTransition />
    <TopGrain />
    <TouchGlass />
    <div className="top-view relative min-h-screen">
      <main lang="ja" className="about-sheet relative">
        <h1 className={BODY}>{INTRODUCTION.name}</h1>
        <p className={`mt-stack-md ${BODY}`}>{INTRODUCTION.text}</p>
        <div className="mt-stack-md grid max-w-[312px] grid-cols-[2fr_1fr] items-end gap-stack-md">
          {/* 白黒にして、乗算で地に刷る（トップのカードの写真と同じ）。黒は文字の色の濃さまで薄める */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/about-photo.jpg"
            alt=""
            width={192}
            height={128}
            className="w-full rounded-paper opacity-85 brightness-[1.04] contrast-125 grayscale mix-blend-multiply"
          />
          {/* 丸く切った紙。地より弱いざらつきの上に、白い地の線画を乗算で刷る */}
          <div className="relative isolate aspect-square overflow-hidden rounded-full bg-surface/92">
            <div className="absolute inset-0 opacity-55">
              <TopGrain />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={INTRODUCTION.imageSrc}
              alt=""
              width={96}
              height={96}
              className="relative w-full mix-blend-multiply"
            />
          </div>
        </div>
        <section className="about-works">
          <h2 className="text-body-sm leading-body-sm text-text-secondary">{WORKS_HEADING}</h2>
          <ul>
            {WORKS.map(({ name, scope }) => (
              <li key={name}>
                <h3 className={`${BODY} [word-break:auto-phrase]`}>{name}</h3>
                <p className="text-body-sm leading-body-sm text-text-secondary [line-break:strict] [text-wrap:balance] [word-break:auto-phrase]">
                  {scope}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-stack-md text-body-sm leading-body-sm text-text-secondary [line-break:strict] [word-break:auto-phrase]">
            {AI_NOTE}
          </p>
        </section>
      </main>
    </div>
    <TopUnfocus touch="sides" within="var(--about-unfocus)" />
    <SiteNav section="about" contactPage={routes.about} />
    <SiteFooter section="about" contactPage={routes.about} />
  </div>
);
