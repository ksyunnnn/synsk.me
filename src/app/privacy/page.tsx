import type { Metadata } from 'next';

// 開発中のページは検索エンジンに載せない
export const metadata: Metadata = {
  title: 'privacy | synsk.me',
  robots: { index: false, follow: false },
};

/**
 * 訪問者に示す事実（specs/006-contact の FR-032）。文面と見た目は設計していないので、画面設計の
 * 元にしない。画面を作るときに置き換える
 */
const FACTS = {
  received: ['name', 'contact', 'body', 'page'],
  usage: ['reply'],
  deliveredBy: 'Cloudflare Email Service',
  stored: ['reference', 'kind', 'source', 'status', 'failure_reason', 'external_id', 'created_at'],
  notStored: ['name', 'contact', 'body', 'IP address'],
  rateLimitKey: 'IP address',
  analytics: 'Google Tag Manager',
  requests: '/contact',
};

const Page = async () => {
  'use cache';
  return <pre className="whitespace-pre-wrap">{JSON.stringify(FACTS, null, 2)}</pre>;
};

export default Page;
