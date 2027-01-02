import { NoteAfterword } from '@/features/note/components/note-afterword';
import { VisitorNoteView } from '@/features/note/components/visitor-note';
import type { AdjacentNotes, NotePreview, VisitorNote } from '@/features/note/domain/note';
import { noteFeedUrl } from '@/features/note/server/queries';
import { routes } from '@/shared/routes';
import { renderNoteEmbed } from '@/app/notes/embeds/render-embed';
import '@/app/_top/layout.css';
import '@/app/_top/detail-transition.css';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { DetailTransition } from '@/app/_top/detail-transition';
import { PrintedGlasses } from '@/app/_top/name';
import { TopGrain } from '@/app/_top/grain';
import { DeferredRecent } from '@/features/activity/components/deferred-recent';
import { notoSansJp } from '@/lib/fonts';

/**
 * note のページの全体。訪問者のページ（`/notes/{slug}`）と見た目の確認（`/dash/notes/{uid}/preview`）が
 * 同じ部品で描き、公開の前に本番と同じ姿を確かめられるようにする（#575）
 */
export const NotePage = ({
  note,
  adjacent,
  previewMediaBase,
}: {
  note: VisitorNote | NotePreview;
  adjacent: AdjacentNotes;
  /** 見た目の確認だけが渡す、オーナーだけが通る画像の経路。渡すと、拍手と共有を押せなくする */
  previewMediaBase?: string;
}) => (
  // 背景はトップと同じ地の色とざらつき
  <div
    lang="ja"
    className={`${notoSansJp.className} vt-page relative min-h-svh overflow-x-clip bg-surface font-light text-text`}
  >
    {previewMediaBase === undefined && <DetailTransition />}
    <TopGrain />
    <SiteNav section="note" contactPage={routes.note(note.slug)} narrowNav="end" />
    <main className="relative mx-auto flex min-h-svh w-[min(var(--spacing-measure),100%-2*var(--spacing-margin))] flex-col pb-[200px] text-sm-body-md leading-sm-body-md md:text-body-md lg:pb-[160px]">
      <VisitorNoteView note={note} mediaBase={previewMediaBase} renderEmbed={renderNoteEmbed} />
      <NoteAfterword
        slug={note.slug}
        title={note.title}
        url={new URL(routes.note(note.slug), noteFeedUrl()).href}
        glasses={<PrintedGlasses className="" />}
        adjacent={adjacent}
        others={<DeferredRecent excludedHref={routes.note(note.slug)} />}
        areReactionsInert={previewMediaBase !== undefined}
      />
    </main>
    <SiteFooter section="note" contactPage={routes.note(note.slug)} />
  </div>
);
