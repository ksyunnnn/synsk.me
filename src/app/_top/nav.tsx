import { ContactEntry } from '@/features/contact/components/contact-entry';
import { routes } from '@/shared/routes';

/** 狭い幅では、カードの上でも読めるよう、文字の幅だけに紙を敷く。上下のリンクの間は、最も細い線の太さだけ空ける。
    左右の余裕 3px は右の余白から引き、文字の端をサイト名と同じ余白に揃える */
const LINK =
  'text-text-secondary hover:text-text max-lg:bg-surface/92 max-lg:px-[3px] max-lg:py-[8px] max-lg:rounded-paper';

/**
 * 左右のバー。サイト名は、トップがサイトそのもののページなので h1 にする。
 * 画面の両端に置き、スクロールについてくる（オーナーのスケッチの説明「両サイドは
 * スクロール追従のイメージ」、#410）。ページの高さいっぱいの列の中で、v9 の位置の高さに貼り付ける。
 * 画面の幅が 976px より狭いときは、サイト名を左上、ナビを右下に貼り付ける（layout.css）。列はカードに重なるので、
 * 押せるのはリンクだけにする。置いた箱は `relative` にする。詳細へのつなぎで後ろの視界がぼけても、左右の文字はぼけの上に
 * 乗るように、それぞれに view-transition-name を付けて別の層として写す
 */
export const TopNav = () => (
  <>
    <div className="pointer-events-none absolute inset-y-0 left-[var(--top-edge)] pt-[var(--top-name-y)] lg:pt-[380px]">
      <h1
        data-top-side="name"
        className="sticky top-[var(--top-name-stuck)] lg:top-[380px] [view-transition-name:top-nav-left] font-site-name text-site-name text-text-secondary"
      >
        synsk.me
      </h1>
    </div>
    <div className="pointer-events-none absolute inset-y-0 right-[calc(var(--top-edge)-3px)] flex items-end pb-[var(--top-nav-bottom)] lg:right-[clamp(24px,24px+(100vw-976px)*40/464,64px)] lg:items-start lg:pt-[340px] lg:pb-0">
      <nav
        aria-label="ページ"
        data-top-side="nav"
        className="pointer-events-auto sticky bottom-[var(--top-nav-bottom)] max-lg:gap-[0.0625rem] lg:top-[340px] lg:bottom-auto [view-transition-name:top-nav-right] flex flex-col items-end gap-[6px] font-nav text-nav-narrow lg:text-nav"
      >
        <a href={routes.about} className={LINK}>
          ABOUT
        </a>
        <ContactEntry page={routes.home} className={LINK}>
          CONTACT
        </ContactEntry>
      </nav>
    </div>
  </>
);
