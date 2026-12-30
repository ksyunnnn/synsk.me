import type { Metadata, ResolvingMetadata } from 'next';
import { notFound } from 'next/navigation';
import { NoteAfterword } from '@/features/note/components/note-afterword';
import { VisitorNoteView } from '@/features/note/components/visitor-note';
import type { VisitorNote } from '@/features/note/domain/note';
import {
  getAdjacentVisitorNotes,
  getVisitorNote,
  noteFeedUrl,
} from '@/features/note/server/queries';
import { routes } from '@/shared/routes';
import { renderNoteEmbed } from '@/app/notes/embeds/render-embed';
import '@/app/_top/layout.css';
import '@/app/_top/detail-transition.css';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { DetailTransition } from '@/app/_top/detail-transition';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import { PrintedGlasses } from '@/app/_top/name';
import { TopGrain } from '@/app/_top/grain';
import { TouchGlass } from '@/app/_touch-glass';
import { otherFeedItems } from '@/features/activity/domain/feed';
import { TopRecent } from '@/features/activity/components/top-recent';
import { listFeedItems } from '@/features/activity/server/queries';
import { notoSansJp } from '@/lib/fonts';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す
// （https://nextjs.org/docs/messages/blocking-prerender-dynamic）。キャッシュしない
// （specs/003-note/research.md の R9）
export const instant = false;

// 端を越えて引っ張った所の色（Safari 15〜18）
export const viewport = PUBLIC_VIEWPORT;

/** 読み終えた後に並べる、ほかの中身の数。トップの一覧より短くして、読み切れる量に留める */
const OTHER_ITEM_COUNT = 8;

type Props = { params: Promise<{ slug: string }> };

// メタデータは訪問者向けの DTO の題と説明だけから作る（contracts/visitor-note.md の OGP）。
// 説明は、説明文が空なら、本文の最初の段落を使う note だけが段落を使う（FR-034）。説明が無ければ
// 説明のタグを出さない。twitter は書かないと root layout のサイトの題と説明を引き継ぐため、
// note の題と説明で書き直す。書くと root layout の twitter を丸ごと置き換えるため、作者は root
// layout の値を引き継ぐ。カードの種類は、代表画像を選んだ note では大きい画像の
// `summary_large_image`、選ばない note では `summary` にする
export const generateMetadata = async (
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> => {
  const note = await getVisitorNote((await params).slug);
  if (!note) notFound();
  const description = note.summary ?? undefined;
  const images = cardImageUrl(note);
  const creator = (await parent).twitter?.creator ?? undefined;
  return {
    title: `${note.title} | synsk.me`,
    description,
    openGraph: {
      title: note.title,
      description,
      type: 'article',
      images,
    },
    twitter: {
      card: note.cardImage.kind === 'media' ? 'summary_large_image' : 'summary',
      creator,
      title: note.title,
      description,
      images,
    },
    // 開発中のページは検索エンジンに載せない
    // （https://developers.google.com/search/docs/crawling-indexing/block-indexing）
    robots: { index: false },
  };
};

/**
 * 代表画像の URL（research.md の R12）。`media` はその note の画像の配る経路で、縮めずに原本を
 * 出す。`site` の note 用のサイト共通の画像はオーナーが用意するまで出さず、画像の無いカードにする
 * （plan.md の U8）。空の並びを渡し、サイト共通の 1200×630 の画像（`src/app/opengraph-image.tsx`）
 * を引き継がない
 */
const cardImageUrl = ({ slug, cardImage }: VisitorNote): string[] =>
  cardImage.kind === 'media'
    ? [`${routes.noteMedia(encodeURIComponent(slug))}/${cardImage.storageKey}`]
    : [];

const Page = async ({ params }: Props) => {
  // 訪問者に見せない識別子は `src/proxy.ts` が描画の前に 404 の画面へ移す。読み出しの間に
  // 下書きに戻した・削除した note はここで 404 にする
  const note = await getVisitorNote((await params).slug);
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
      <TouchGlass />
      <SiteNav section="note" contactPage={routes.note(note.slug)} narrowNav="end" />
      <main className="relative mx-auto flex min-h-svh w-[min(var(--spacing-measure),100%-2*var(--spacing-margin))] flex-col pb-[200px] text-sm-body-md leading-sm-body-md md:text-body-md lg:pb-[160px]">
        <VisitorNoteView note={note} renderEmbed={renderNoteEmbed} />
        <NoteAfterword
          slug={note.slug}
          title={note.title}
          url={new URL(routes.note(note.slug), noteFeedUrl()).href}
          clapCount={note.clapCount}
          glasses={<PrintedGlasses className="" />}
          adjacent={adjacent}
          others={<TopRecent items={others.slice(0, OTHER_ITEM_COUNT)} hasMore={false} />}
        />
      </main>
      <SiteFooter section="note" contactPage={routes.note(note.slug)} />
    </div>
  );
};

export default Page;
