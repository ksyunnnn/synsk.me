import { INTRODUCTION, WORKS_ID } from '@/app/about/_content';
import { AboutWorks } from '@/app/about/_works';
import { DetailTransition } from '@/app/_top/detail-transition';
import { TopGrain } from '@/app/_top/grain';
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
        <section id={WORKS_ID} className="about-works">
          <AboutWorks />
        </section>
      </main>
    </div>
    <TopUnfocus within="var(--about-unfocus)" />
    <SiteNav section="about" contactPage={routes.about} />
    <SiteFooter section="about" contactPage={routes.about} />
  </div>
);
