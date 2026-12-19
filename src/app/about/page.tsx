import type { Metadata } from 'next';
import { ContactEntry } from '@/features/contact/components/contact-entry';
import { routes } from '@/shared/routes';

// 検索結果に出さない
export const metadata: Metadata = { robots: { index: false, follow: false } };

const Page = async () => {
  'use cache';
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <ContactEntry
        page={routes.about}
        className="underline underline-offset-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        声をかける
      </ContactEntry>
    </main>
  );
};

export default Page;
