import type { Metadata } from 'next';
import { resolveContactPage } from '@/app/contact/_resolve-page';
import { sendContactAction } from '@/app/contact/actions';
import { ContactForm } from '@/features/contact/components/contact-form';
import { defaultKindOf, parseContactPage } from '@/features/contact/domain/contact';

// 要求時のデータ（検索の値と D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す
// （https://nextjs.org/docs/messages/blocking-prerender-dynamic）。来たページで中身が変わるため
// キャッシュしない
export const instant = false;

// 検索結果に出さない
export const metadata: Metadata = {
  title: 'お問い合わせ | synsk.me',
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ from?: string | string[] }> };

/** 問い合わせ画面（specs/006-contact）。`from` は入口を置いたページの経路 */
const Page = async ({ searchParams }: Props) => {
  const { from } = await searchParams;
  const page = typeof from === 'string' ? from.slice(0, 300) : '';
  const ref = parseContactPage(page);
  // 題名を引けなくても、対象のページを示さずに成り立つ
  const resolved = ref && (await resolveContactPage(ref).catch(() => null));

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <ContactForm
        action={sendContactAction}
        page={page}
        pageTitle={resolved?.title ?? null}
        initialKind={defaultKindOf(ref)}
      />
    </main>
  );
};

export default Page;
