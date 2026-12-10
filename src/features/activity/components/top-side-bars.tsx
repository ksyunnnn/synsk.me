import { sourceSans } from '@/lib/fonts';
import { routes } from '@/shared/routes';

/**
 * 左右のバー。画面の両端に置き、スクロールについてくる（オーナーのスケッチの説明「両サイドは
 * スクロール追従のイメージ」、#410）。ページの高さいっぱいの列の中で、v9 の位置の高さに貼り付ける。
 * 置いた箱は `relative` にする
 */
export const TopSideBars = () => (
  <>
    <div className="absolute inset-y-0 left-[24px] pt-[380px]">
      <p className="sticky top-[380px] text-[12px] text-[var(--tool-grey)]">synsk.me</p>
    </div>
    <div className="absolute inset-y-0 right-[64px] pt-[340px]">
      <nav
        aria-label="ページ"
        className={`${sourceSans.className} sticky top-[340px] flex flex-col items-end gap-[6px] text-[12px] tracking-[0.08em]`}
      >
        <a href={routes.about} className="text-[var(--soft-carbon)] hover:text-[var(--carbon-ink)]">
          ABOUT
        </a>
        <a
          href={routes.contact}
          className="text-[var(--soft-carbon)] hover:text-[var(--carbon-ink)]"
        >
          CONTACT
        </a>
      </nav>
    </div>
  </>
);
