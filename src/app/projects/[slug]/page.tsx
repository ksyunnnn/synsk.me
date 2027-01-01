import type { Metadata, ResolvingMetadata } from 'next';
import { notFound } from 'next/navigation';
import { getVisitorProject } from '@/features/project/server/queries';
import { routes } from '@/shared/routes';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import { ProjectContent } from './_content';

// 要求時のデータ（D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す
// （https://nextjs.org/docs/messages/blocking-prerender-dynamic）。秘匿化しない実績だけを
// エッジのキャッシュに載せる（specs/001-career-and-project/research.md の R12）
export const instant = false;

// 端を越えて引っ張った所の色（Safari 15〜18）
export const viewport = PUBLIC_VIEWPORT;

type Props = { params: Promise<{ slug: string }> };

// メタデータは訪問者向けの DTO の値だけから作る。秘匿化した実績では秘匿化した題になる。
// 開発中のページは検索エンジンに載せない（https://developers.google.com/search/docs/crawling-indexing/block-indexing）
// 代表画像がある実績は、共有したときの画像も代表画像にする。無い実績と、秘匿化した実績は、サイト共通の
// 画像（`src/app/opengraph-image.tsx`）を引き継ぐ。openGraph と twitter は書くと root layout の値を
// 丸ごと置き換えるため、画像・説明・作者を引き継ぐ
export const generateMetadata = async (
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> => {
  const project = await getVisitorProject((await params).slug);
  if (!project) notFound();
  const cover = project.isMasked ? null : project.cardImageKey;
  const image = cover &&
    !project.isMasked && {
      url: routes.projectMedia(project.slug, cover),
      ...project.dimensions[cover],
    };
  const { openGraph, twitter } = await parent;
  return {
    title: `${project.title} | synsk.me`,
    openGraph: { title: project.title, images: image ? [image] : openGraph?.images },
    ...(image && {
      twitter: {
        card: 'summary_large_image',
        title: project.title,
        description: twitter?.description ?? undefined,
        creator: twitter?.creator ?? undefined,
        images: [image],
      },
    }),
    robots: { index: false },
  };
};

const Page = async ({ params }: Props) => <ProjectContent slug={(await params).slug} />;

export default Page;
