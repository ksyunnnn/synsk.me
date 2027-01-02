import type { Metadata, ResolvingMetadata } from 'next';
import { notFound } from 'next/navigation';
import type { VisitorNote } from '@/features/note/domain/note';
import { getVisitorNote } from '@/features/note/server/queries';
import { routes } from '@/shared/routes';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import { NoteContent } from './_content';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す
// （https://nextjs.org/docs/messages/blocking-prerender-dynamic）。エッジのキャッシュに
// 載せる（specs/003-note/research.md の R9）
export const instant = false;

// 端を越えて引っ張った所の色（Safari 15〜18）
export const viewport = PUBLIC_VIEWPORT;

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
    ? [`${routes.noteMediaBase(encodeURIComponent(slug))}/${cardImage.storageKey}`]
    : [];

const Page = async ({ params }: Props) => <NoteContent slug={(await params).slug} />;

export default Page;
