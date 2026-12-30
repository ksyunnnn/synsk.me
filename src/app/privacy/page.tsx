import type { Metadata } from 'next';
import { TopGrain } from '@/app/_top/grain';
import { TouchGlass } from '@/app/_touch-glass';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import { notoSansJp } from '@/lib/fonts';
import { routes } from '@/shared/routes';

// 開発中のページは検索エンジンに載せない
export const metadata: Metadata = {
  title: 'privacy | synsk.me',
  robots: { index: false, follow: false },
};

export const viewport = PUBLIC_VIEWPORT;

/**
 * プライバシー方針（specs/006-contact の FR-032）。要件や画面が変わっても通じるよう、欄の名前や
 * 届け方の仕組みではなく、受け取るものの種類と約束で書く。根拠は #410 の調べ
 * （https://github.com/ksyunnnn/synsk.me/issues/410#issuecomment-7920794976）
 */
const SECTIONS: { title: string; body: React.ReactNode }[] = [
  { title: '運営者', body: 'こばしゅん' },
  {
    title: '受け取るもの',
    body: '問い合わせで送ってもらったもの。名前や連絡先など、書いてもらったことです。',
  },
  { title: '使い道', body: '返事のためだけに使います。' },
  {
    title: '扱い方',
    body: '送ってもらったものは、運営者だけが見られる所で受け取ります。法令で求められたときのほかは、ほかの人に渡しません。',
  },
  {
    title: '見せてほしい・直してほしい・消してほしいとき',
    body: (
      <>
        <a href={routes.contact} className="pv-link">
          問い合わせの画面
        </a>
        か DM で知らせてください。困ったことの相談も、同じ所で受け付けます。
      </>
    ),
  },
];

const Page = async () => {
  'use cache';
  return (
    <div
      className={`${notoSansJp.className} relative min-h-dvh overflow-x-clip bg-surface font-light text-text`}
    >
      <TopGrain />
      <TouchGlass />
      <main className="pv-page relative min-h-dvh">
        <article className="pv-sheet">
          <h1 className="pv-title">プライバシー方針</h1>
          {SECTIONS.map(({ title, body }) => (
            <section key={title} className="pv-section">
              <h2 className="pv-heading">{title}</h2>
              <p>{body}</p>
            </section>
          ))}
          <p className="pv-date">2026-12-22 から</p>
        </article>
      </main>
      <SiteNav section="privacy" />
      <SiteFooter section="privacy" />
    </div>
  );
};

export default Page;
