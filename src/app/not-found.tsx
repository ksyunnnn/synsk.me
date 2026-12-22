import { SmileyXEyes } from '@phosphor-icons/react/dist/ssr/SmileyXEyes';
import { TopGrain } from '@/app/_top/grain';
import { TopNav } from '@/app/_top/nav';
import { TopUnfocus } from '@/app/_top/unfocus';
import { notoSansJp, sourceSans } from '@/lib/fonts';
import { BackToTopLink } from '@/shared/components/back-to-top-link';
import '@/app/_top/layout.css';
import '@/app/_top/detail-transition.css';
import '@/app/not-found.css';

// 訪問者のページで `notFound()` が呼ばれたときと、URL に当たるページが無いときの表示。無い識別子の要求は、
// `src/proxy.ts` が `/{種類}/{slug}/missing` へ rewrite し、そこで呼ぶ。何も読まない。
// 地・ぼけ・サイト名・ナビはトップと同じものを使う
const NotFound = () => (
  <div
    className={`${notoSansJp.className} relative min-h-dvh overflow-x-clip bg-surface font-light text-text`}
  >
    <div className="top-view relative flex min-h-dvh items-center">
      <TopGrain />
      <main className="relative mx-auto w-[min(var(--spacing-sm-sheet),100%-2*var(--top-gutter))] py-stack-md">
        {/* 地に押した形。名前（_top/name.tsx）の空押しと同じ影。顔は、0 と 4 の足元の空きに転がす。字の枠は下の見出しに
            重なるので、見出しを選べるように、クリックを受けない */}
        <p
          aria-hidden
          className={`${sourceSans.className} pointer-events-none relative -ml-[0.01em] w-fit text-[min(240px,50vw,36dvh)] leading-none font-bold tracking-[0.02em] text-surface-secondary select-none [text-shadow:1px_1px_0_rgba(250,246,236,.7),-1px_-1px_0_color-mix(in_srgb,var(--color-text)_38%,transparent)]`}
        >
          404
          <SmileyXEyes
            weight="bold"
            className="not-found-face absolute bottom-[0.175em] left-[1.06em] size-[0.17em] text-separator"
          />
        </p>
        <h1 className="mt-stack-md text-headline-sm font-light leading-headline-sm">
          ここには何もないみたいです。
        </h1>
        <p className="mt-stack-sm mb-stack-md text-body-sm leading-body-sm text-text-secondary">
          URL が違うか、公開をやめたページなのかも。
          <br />
          よかったら、トップから見ていってください。
        </p>
        <div className="text-body-sm leading-body-sm">
          <BackToTopLink />
        </div>
      </main>
    </div>
    <TopUnfocus />
    <TopNav siteName="link" />
  </div>
);

export default NotFound;
