import type { Metadata } from 'next';
import { BackToTopLink } from '@/shared/components/back-to-top-link';
import { routes } from '@/shared/routes';

// 開発中のページは検索エンジンに載せない
export const metadata: Metadata = {
  title: 'プライバシー | synsk.me',
  robots: { index: false, follow: false },
};

/** 受け取る情報と、その使い道（specs/006-contact の FR-032） */
const Page = async () => {
  'use cache';
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 flex flex-col gap-6">
      <BackToTopLink />
      <h1 className="text-heading-1">プライバシー</h1>
      <section className="flex flex-col gap-2">
        <h2 className="text-heading-2">お問い合わせで受け取るもの</h2>
        <p>
          名前・連絡先・内容と、どのページから来たかを受け取ります。名前と連絡先は、返信にだけ使います。
        </p>
        <p>
          送られた内容は、Cloudflare
          のメール送信サービスを通して小橋俊介に届きます。サイトのデータベースに残すのは、送った日時・種類・来たページの種類・送れたかどうかなどの記録だけで、名前・連絡先・内容は残しません。
        </p>
        <p>
          大量の送信を防ぐため、送信の回数を IP アドレスごとに数えます。IP
          アドレスはデータベースに残しません。
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-heading-2">利用状況の計測</h2>
        <p>
          どのページが見られているかを知るため、Google
          タグマネージャーを読み込んでいます。閲覧したページの URL や、ブラウザの情報が Google
          に送られることがあります。
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-heading-2">確かめたいこと・消してほしいとき</h2>
        <p>
          <a
            href={routes.contact}
            className="underline underline-offset-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            お問い合わせ
          </a>
          から知らせてください。
        </p>
      </section>
    </main>
  );
};

export default Page;
