import type { Metadata } from 'next';
import { About, PaperWorks } from '@/app/about/_about';
import { PUBLIC_VIEWPORT } from '@/app/_top/viewport';

// 検索結果に出さない
export const metadata: Metadata = { robots: { index: false, follow: false } };

export const viewport = PUBLIC_VIEWPORT;

const Page = async () => {
  'use cache';
  return <About works={<PaperWorks />} hasUnfocus />;
};

export default Page;
