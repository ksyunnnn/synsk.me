import type { Metadata } from 'next';
import { ContactEntry } from '@/features/contact/components/contact-entry';
import { routes } from '@/shared/routes';

// 検索結果に出さない
export const metadata: Metadata = { robots: { index: false, follow: false } };

const Page = async () => {
  'use cache';
  return <ContactEntry page={routes.about}>contact</ContactEntry>;
};

export default Page;
