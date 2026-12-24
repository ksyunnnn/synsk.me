import { BackToTopLink } from '@/shared/components/back-to-top-link';

// 管理画面の中で `notFound()` が呼ばれたときの表示。無い uid の要求は、`src/proxy.ts` が
// `/dash/<コレクション>/{uid}/missing` へ rewrite し、そこで呼ぶ。何も読まない
const DashNotFound = () => (
  <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12">
    <h1 className="text-dash-heading-1">ページが見つかりません</h1>
    <p>URL が違うか、ページが無くなったか、公開をやめたページです。</p>
    <BackToTopLink />
  </main>
);

export default DashNotFound;
