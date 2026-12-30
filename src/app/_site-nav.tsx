import { ContactEntry } from '@/features/contact/components/contact-entry';
import { routes } from '@/shared/routes';

/** サイトの中の区分。パンくずに、この言葉のまま出す */
export type SiteSection =
  | 'about'
  | 'contact'
  | 'privacy'
  | 'activities'
  | 'note'
  | 'project'
  | 'life event'
  | 'lab'
  | '403'
  | '404'
  | '500';

/** 区分がそのまま 1 つのページであるもの。ほかの区分は、開いているページを含むまとまりを指す */
const SINGLE_PAGE_SECTIONS: ReadonlySet<SiteSection> = new Set([
  'about',
  'contact',
  'privacy',
  'activities',
  'lab',
  '403',
  '404',
  '500',
]);

const SITE_NAME =
  'font-site-name text-site-name text-text-secondary [view-transition-name:top-nav-left]';

/**
 * サイト名。トップではサイトそのもののページなので h1 にし、ほかのページではトップへのリンクにして、
 * 続けて「／ note」のように今いる区分を出す（https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/ ）。
 * サイト名の書体はサイト名だけに使う。
 *
 * 広い画面では 380px の高さに留まる。目次（note-contents.tsx）があるときは、上がってきた目次がサイト名を
 * 240px まで押し上げる。サイト名は囲みの下の端に押され、囲みも途中で留まる。囲みの高さは、目次の始まる高さ
 * （`--contents-top`）から、サイト名（高さ 18px）と目次の頭の差が 52px になるように決める
 */
const SiteName = ({ section, isPinned }: { section?: SiteSection; isPinned: boolean }) => {
  if (section === undefined)
    return (
      <div className="pointer-events-none absolute inset-y-0 left-[var(--top-edge)] pt-[var(--top-name-y)] lg:pt-[380px]">
        <h1
          data-top-side="name"
          data-pinned
          className={`sticky top-[var(--top-name-stuck)] lg:top-[380px] ${SITE_NAME}`}
        >
          synsk.me
        </h1>
      </div>
    );
  return (
    <header className="pointer-events-none absolute inset-y-0 left-[var(--top-edge)] z-10 pt-[var(--top-name-y)] lg:pt-0">
      <div
        data-top-side="name"
        data-pinned={isPinned || undefined}
        className={`lg:sticky lg:top-[calc(292px-var(--contents-top,292px))] lg:h-[calc(var(--contents-top,100%)-34px)] ${isPinned ? 'max-lg:sticky max-lg:top-[var(--top-name-stuck)]' : ''}`}
      >
        <nav aria-label="パンくず" className="lg:sticky lg:top-[380px]">
          <ol className="flex items-baseline">
            <li>
              <a
                href={routes.top}
                data-back-to-top
                className={`pointer-events-auto block hover:text-text ${SITE_NAME}`}
              >
                synsk.me
              </a>
            </li>
            <li className="text-label-sm whitespace-nowrap text-text-secondary">
              <span aria-hidden className="mx-[0.75em] text-separator">
                ／
              </span>
              <span aria-current={SINGLE_PAGE_SECTIONS.has(section) ? 'page' : undefined}>
                {section}
              </span>
            </li>
          </ol>
        </nav>
      </div>
    </header>
  );
};

/**
 * 狭い画面（976px 未満）でのナビの置き方。
 * `pinned`：画面の右下に留める。中身の上でも読めるよう、文字の幅だけに紙を敷く。上下のリンクの間は、最も細い線の
 * 太さだけ空ける。紙の左右の余裕 3px は右の余白から引き、文字の端をサイト名と同じ余白に揃える。
 * `end`：読む文字に重ならないよう、ページの終わりに置く
 */
const NARROW_NAV = {
  pinned: {
    column: 'right-[calc(var(--top-edge)-3px)]',
    list: 'max-lg:sticky max-lg:bottom-[var(--top-nav-bottom)] max-lg:gap-[0.0625rem]',
    link: 'max-lg:rounded-paper max-lg:bg-surface/92 max-lg:px-[3px]',
  },
  end: { column: 'z-10 right-[var(--top-edge)]', list: '', link: '' },
};

/**
 * 公開ページの、画面の両端に置くサイト名とナビ。広い画面では、どのページでも同じ高さで両脇に留まり、スクロールに
 * ついてくる（オーナーのスケッチの説明「両サイドはスクロール追従のイメージ」、#410）。位置の変数は
 * src/app/_top/layout.css が持つ。
 *
 * ページの高さいっぱいの列を中身に重ねるので、押せるのはリンクだけにする。置いた箱は `relative` にする。
 * ページを移る動きの間も同じ物として残るよう、それぞれに view-transition-name を付ける
 */
export const SiteNav = ({
  section,
  contactPage = routes.home,
  narrowNav = 'pinned',
  isNarrowNamePinned = false,
}: {
  /** 今いる区分。トップでは渡さない */
  section?: SiteSection;
  /** 問い合わせ画面に、来たページとして渡す経路 */
  contactPage?: string;
  narrowNav?: keyof typeof NARROW_NAV;
  /** 狭い画面で、スクロールしたときにサイト名を上に留めるか。トップでは常に留める */
  isNarrowNamePinned?: boolean;
}) => {
  const { column, list, link } = NARROW_NAV[narrowNav];
  const linkClass = `text-text-secondary hover:text-text max-lg:py-[8px] ${link}`;
  return (
    <>
      <SiteName section={section} isPinned={isNarrowNamePinned} />
      <div
        className={`pointer-events-none absolute inset-y-0 flex items-end pb-[var(--top-nav-bottom)] lg:right-[clamp(24px,24px+(100vw-976px)*40/464,64px)] lg:items-start lg:pt-[340px] lg:pb-0 ${column}`}
      >
        <nav
          aria-label="ページ"
          data-top-side="nav"
          className={`pointer-events-auto flex flex-col items-end gap-[6px] font-nav text-nav-narrow [view-transition-name:top-nav-right] lg:sticky lg:top-[340px] lg:text-nav ${list}`}
        >
          <a
            href={routes.about}
            aria-current={section === 'about' ? 'page' : undefined}
            className={linkClass}
          >
            ABOUT
          </a>
          <ContactEntry
            page={contactPage}
            aria-current={section === 'contact' ? 'page' : undefined}
            className={linkClass}
          >
            CONTACT
          </ContactEntry>
        </nav>
      </div>
    </>
  );
};
