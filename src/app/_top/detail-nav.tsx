import { ContactEntry } from '@/features/contact/components/contact-entry';
import { routes } from '@/shared/routes';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const LINK = `text-text-secondary hover:text-text max-lg:py-[8px] ${FOCUS}`;

/**
 * 詳細ページのサイト名とナビ。広い画面では、トップ（nav.tsx）と同じ位置で両脇に留まる。976px より狭い画面では、
 * 読む文字に重ならないよう留めず、サイト名をページの始まり、ナビをページの終わりに置く。
 * 切り替えの間に同じ物として残るよう、view-transition-name はトップと揃える。
 * `section` を渡すと、サイト名に続けて「／ note」のように、そのページの区分を出す（パンくず）。
 * サイト名の書体はサイト名だけに使う。`page` は、CONTACT から問い合わせ画面へ移るときに、来たページとして渡す。
 *
 * 広い画面で目次（note-contents.tsx）があるときは、上がってきた目次がサイト名を 380px から 240px まで
 * 押し上げる。サイト名は囲みの下の端に押され、囲みも途中で留まる。囲みの高さは、目次の始まる高さ
 * （`--contents-top`）から、サイト名（高さ 18px）と目次の頭の差が 52px になるように決める。無ければ 380px に留まる
 */
export const DetailNav = ({ section, page }: { section?: string; page: string }) => (
  <>
    <header className="pointer-events-none absolute inset-y-0 left-[var(--top-edge)] z-10 pt-[var(--top-name-y)] lg:pt-0">
      <div className="lg:sticky lg:top-[calc(292px-var(--contents-top,292px))] lg:h-[calc(var(--contents-top,100%)-34px)]">
        <p className="flex items-baseline lg:sticky lg:top-[380px]">
          <a
            href={routes.top}
            data-back-to-top
            className={`pointer-events-auto block font-site-name text-site-name text-text-secondary hover:text-text [view-transition-name:top-nav-left] ${FOCUS}`}
          >
            synsk.me
          </a>
          {section && (
            <span className="text-label-sm text-text-secondary">
              <span aria-hidden className="mx-[0.75em] text-separator">
                ／
              </span>
              {section}
            </span>
          )}
        </p>
      </div>
    </header>
    <div className="pointer-events-none absolute inset-y-0 right-[var(--top-edge)] z-10 flex items-end pb-[var(--top-nav-bottom)] lg:right-[clamp(24px,24px+(100vw-976px)*40/464,64px)] lg:items-start lg:pt-[340px] lg:pb-0">
      <nav
        aria-label="ページ"
        className="pointer-events-auto flex flex-col items-end gap-[6px] font-nav text-nav-narrow [view-transition-name:top-nav-right] lg:sticky lg:top-[340px] lg:text-nav"
      >
        <a href={routes.about} className={LINK}>
          ABOUT
        </a>
        <ContactEntry page={page} className={LINK}>
          CONTACT
        </ContactEntry>
      </nav>
    </div>
  </>
);
