import type { ReactNode } from 'react';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { TopGrain } from '@/app/_top/grain';
import { TouchGlass } from '@/app/_touch-glass';
import { TopUnfocus } from '@/app/_top/unfocus';
import { notoSansJp, sourceSans } from '@/lib/fonts';
import '@/app/_top/layout.css';

/** いちばん目立たせる操作の見た目。404（not-found.tsx）の「トップへ戻る」と同じ */
export const ERROR_ACTION =
  'inline-flex min-h-11 items-center rounded-paper bg-surface-secondary px-inset text-body-sm leading-body-sm text-text transition-colors hover:bg-[color-mix(in_srgb,var(--color-surface-secondary),var(--color-text)_8%)]';

/** 控えめに置く操作の見た目 */
export const ERROR_ACTION_QUIET =
  'inline-flex min-h-11 items-center text-body-sm leading-body-sm text-text-secondary transition-colors hover:text-text';

/**
 * 403（forbidden.tsx）と 500（global-error.tsx）の画面。地・ぼけ・空押しの数字は 404（not-found.tsx）と
 * そろえる。遊び（跳ねる動き・方言・絵文字）は 404 だけの例外なので置かない（DESIGN.md の
 * Do's and Don'ts）
 */
export const ErrorPage = ({
  code,
  heading,
  children,
  actions,
}: {
  code: '403' | '500';
  heading: ReactNode;
  /** 見出しの下の説明 */
  children: ReactNode;
  actions: ReactNode;
}) => (
  <div
    className={`${notoSansJp.className} relative min-h-dvh overflow-x-clip bg-surface font-light text-text`}
  >
    <TopGrain />
    <TouchGlass />
    <div className="top-view relative flex min-h-dvh items-center">
      <main className="relative mx-auto w-[min(var(--spacing-sm-sheet),100%-2*var(--top-gutter))] pt-[124px] pb-[170px] lg:pt-stack-md lg:pb-stack-lg">
        <p
          aria-hidden
          className={`${sourceSans.className} pointer-events-none relative -ml-[0.01em] w-fit text-[min(240px,50vw,36dvh)] leading-none font-bold tracking-[0.02em] text-surface-secondary select-none [text-shadow:1px_1px_0_rgba(250,246,236,.7),-1px_-1px_0_color-mix(in_srgb,var(--color-text)_38%,transparent)]`}
        >
          {code}
        </p>
        <h1 className="mt-stack-md flex items-center gap-[0.25em] text-headline-sm font-light leading-headline-sm">
          {heading}
        </h1>
        <p className="mt-stack-sm text-body-sm leading-body-sm text-text-secondary">{children}</p>
        <div className="mt-stack-md flex items-center gap-stack-md">{actions}</div>
      </main>
    </div>
    <TopUnfocus touch="everywhere" />
    <SiteNav section={code} />
    <SiteFooter section={code} />
  </div>
);
