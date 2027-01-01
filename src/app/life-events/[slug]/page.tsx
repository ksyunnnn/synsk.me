import type { Metadata, ResolvingMetadata } from 'next';
import { notFound } from 'next/navigation';
import { getVisitorLifeEvent } from '@/features/activity/server/queries';
import { LifeEventContent } from './_content';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す
// （https://nextjs.org/docs/messages/blocking-prerender-dynamic）。エッジのキャッシュに
// 載せる（specs/004-external-activity/research.md の R14）
export const instant = false;

type Props = { params: Promise<{ slug: string }> };

// メタデータは訪問者向けの DTO の値だけから作る。開発中のページは検索エンジンに載せない
// （https://developers.google.com/search/docs/crawling-indexing/block-indexing）
// openGraph は書くと root layout の値を丸ごと置き換えるため、サイト共通の画像を引き継ぐ
export const generateMetadata = async (
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> => {
  const lifeEvent = await getVisitorLifeEvent((await params).slug);
  if (!lifeEvent) notFound();
  return {
    title: `${lifeEvent.title} | synsk.me`,
    openGraph: { title: lifeEvent.title, images: (await parent).openGraph?.images },
    robots: { index: false },
  };
};

const Page = async ({ params }: Props) => <LifeEventContent slug={(await params).slug} />;

export default Page;
