import type { Metadata } from 'next';
import { TopGrain } from '@/app/_top/grain';
import { TouchGlass } from '@/app/_touch-glass';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';
import { resolveContactPage } from '@/app/contact/_resolve-page';
import { sendContactAction } from '@/app/contact/actions';
import { ContactForm } from '@/features/contact/components/contact-form';
import { parseContactPage } from '@/features/contact/domain/contact';
import { notoSansJp } from '@/lib/fonts';
import '@/app/_top/layout.css';
import './contact.css';

// 要求時のデータ（検索の値と D1）を `<Suspense>` の外で読み、描画を終えてから応答を返す
// （https://nextjs.org/docs/messages/blocking-prerender-dynamic）。来たページで中身が変わるため
// キャッシュしない
export const instant = false;

// 検索結果に出さない
export const metadata: Metadata = {
  title: 'contact | synsk.me',
  robots: { index: false, follow: false },
};

export const viewport = PUBLIC_VIEWPORT;

type Props = { searchParams: Promise<{ from?: string | string[] }> };

/** 問い合わせ画面（specs/006-contact）。`from` は入口を置いたページの経路 */
const Page = async ({ searchParams }: Props) => {
  const { from } = await searchParams;
  const page = typeof from === 'string' ? from.slice(0, 300) : '';
  const ref = parseContactPage(page);
  // 題名を引けなくても、対象のページを示さずに成り立つ
  const resolved = ref && (await resolveContactPage(ref).catch(() => null));

  return (
    <div
      className={`${notoSansJp.className} relative min-h-dvh overflow-x-clip bg-surface font-light text-text`}
    >
      <TopGrain />
      <TouchGlass />
      <main className="ct-page relative min-h-dvh">
        <ContactForm
          action={sendContactAction}
          page={page}
          pageTitle={resolved?.title ?? null}
          pagePath={resolved?.path ?? null}
        />
      </main>
      <SiteNav section="contact" />
      <SiteFooter section="contact" />
    </div>
  );
};

export default Page;
