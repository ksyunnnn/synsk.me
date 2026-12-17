import type { Metadata } from 'next';

// 検索結果に出さない
export const metadata: Metadata = { robots: { index: false, follow: false } };

const Page = async () => {
  'use cache';
  return null;
};

export default Page;
