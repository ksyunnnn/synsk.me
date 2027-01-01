import { cacheLife } from 'next/cache';
import { notFound } from 'next/navigation';
import { NoteAfterword } from '@/features/note/components/note-afterword';
import { VisitorNoteView } from '@/features/note/components/visitor-note';
import {
  getAdjacentVisitorNotes,
  getVisitorNote,
  noteFeedUrl,
} from '@/features/note/server/queries';
import { PAGE_CACHE_LIFE } from '@/shared/domain/page-cache';
import { routes } from '@/shared/routes';
import { renderNoteEmbed } from '@/app/notes/embeds/render-embed';
import '@/app/_top/layout.css';
import '@/app/_top/detail-transition.css';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { DetailTransition } from '@/app/_top/detail-transition';
import { PrintedGlasses } from '@/app/_top/name';
import { TopGrain } from '@/app/_top/grain';
import { otherFeedItems } from '@/features/activity/domain/feed';
import { TopRecent } from '@/features/activity/components/top-recent';
import { listFeedItems } from '@/features/activity/server/queries';
import { notoSansJp } from '@/lib/fonts';

/** 読み終えた後に並べる、ほかの中身の数。トップの一覧より短くして、読み切れる量に留める */
const OTHER_ITEM_COUNT = 8;

// `'use cache'` は、識別子だけを受け取る部品に付ける。ページに付けると、vinext は検索の値も
// キャッシュの鍵に含め、応答を載せない
export const NoteContent = async ({ slug }: { slug: string }) => {
  'use cache';
  cacheLife(PAGE_CACHE_LIFE);
  // 訪問者に見せない識別子は `src/proxy.ts` が描画の前に 404 の画面へ移す。読み出しの間に
  // 下書きに戻した・削除した note はここで 404 にする
  const note = await getVisitorNote(slug);
  if (!note) notFound();
  // 直近の一覧から、この note を除く（FR-041）
  const [{ items: recent }, adjacent] = await Promise.all([
    listFeedItems(1),
    getAdjacentVisitorNotes(note.slug),
  ]);
  const others = otherFeedItems(recent, { type: 'note', slug: note.slug });

  return (
    // 背景はトップと同じ地の色とざらつき
    <div
      lang="ja"
      className={`${notoSansJp.className} vt-page relative min-h-svh overflow-x-clip bg-surface font-light text-text`}
    >
      <DetailTransition />
      <TopGrain />
      <SiteNav section="note" contactPage={routes.note(note.slug)} narrowNav="end" />
      <main className="relative mx-auto flex min-h-svh w-[min(var(--spacing-measure),100%-2*var(--spacing-margin))] flex-col pb-[200px] text-sm-body-md leading-sm-body-md md:text-body-md lg:pb-[160px]">
        <VisitorNoteView note={note} renderEmbed={renderNoteEmbed} />
        <NoteAfterword
          slug={note.slug}
          title={note.title}
          url={new URL(routes.note(note.slug), noteFeedUrl()).href}
          glasses={<PrintedGlasses className="" />}
          adjacent={adjacent}
          others={<TopRecent items={others.slice(0, OTHER_ITEM_COUNT)} hasMore={false} />}
        />
      </main>
      <SiteFooter section="note" contactPage={routes.note(note.slug)} />
    </div>
  );
};
