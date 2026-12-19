import type { Metadata, ResolvingMetadata } from 'next';
import { notFound } from 'next/navigation';
import { ContactEntry } from '@/features/contact/components/contact-entry';
import { VisitorNoteView } from '@/features/note/components/visitor-note';
import type { VisitorNote } from '@/features/note/domain/note';
import {
  getAdjacentVisitorNotes,
  getVisitorNote,
  noteFeedUrl,
} from '@/features/note/server/queries';
import { routes } from '@/shared/routes';
import { BackToTopLink } from '@/shared/components/back-to-top-link';
import { renderNoteEmbed } from '@/app/notes/embeds/render-embed';
import '@/app/_top/detail-transition.css';
import { DetailTransition } from '@/app/_top/detail-transition';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import { TopGrain } from '@/app/_top/grain';
import { otherFeedItems } from '@/features/activity/domain/feed';
import { listFeaturedFeedItems, listFeedItems } from '@/features/activity/server/queries';
import { ConsoleJson } from '@/shared/components/console-json';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す
// （https://nextjs.org/docs/messages/blocking-prerender-dynamic）。キャッシュしない
// （specs/003-note/research.md の R9）
export const instant = false;

// 端を越えて引っ張った所の色（Safari 15〜18）
export const viewport = PUBLIC_VIEWPORT;

type Props = { params: Promise<{ slug: string }> };

// メタデータは訪問者向けの DTO の題と説明だけから作る（contracts/visitor-note.md の OGP）。
// 説明は、説明文が空なら、本文の最初の段落を使う note だけが段落を使う（FR-034）。説明が無ければ
// 説明のタグを出さない。twitter は書かないと root layout のサイトの題と説明を引き継ぐため、
// note の題と説明で書き直す。書くと root layout の twitter を丸ごと置き換えるため、作者は root
// layout の値を引き継ぐ。共有したときは、小さい画像の隣に文字が並ぶカードにするため、カードの
// 種類は `summary` にする（plan.md の U8）。サイト全体の `summary_large_image` は変えない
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
      card: 'summary',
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
  // トップに表示するアクティビティと直近の一覧から、この note を除く（FR-041）
  const [featured, { items: recent }, adjacent] = await Promise.all([
    listFeaturedFeedItems(),
    listFeedItems(1),
    getAdjacentVisitorNotes(note.slug),
  ]);

  return (
    // 背景はトップと同じ地の色とざらつき
    <div className="vt-page relative min-h-svh bg-surface">
      <DetailTransition />
      <TopGrain />
      <main className="relative mx-auto max-w-2xl px-4 py-12 flex flex-col gap-6">
        <BackToTopLink />
        <VisitorNoteView note={note} renderEmbed={renderNoteEmbed} />
        <ContactEntry
          page={routes.note(note.slug)}
          className="self-start underline underline-offset-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          感想を送る
        </ContactEntry>
        {/* 見せ方を決めるまで、画面に描かずにコンソールへ出す（#460・#463） */}
        <ConsoleJson
          label="note のページに添える情報"
          value={{
            syndicationUrls: note.syndicationUrls,
            editedAt: note.editedAt,
            adjacent,
            featuredItems: otherFeedItems(featured, { type: 'note', slug: note.slug }),
            recentItems: otherFeedItems(recent, { type: 'note', slug: note.slug }),
            rssUrl: noteFeedUrl(),
          }}
        />
      </main>
    </div>
  );
};

export default Page;
