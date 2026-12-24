import './globals.css';
import type { Metadata } from 'next';
import { Lato } from 'next/font/google';
import { Suspense } from 'react';
import { fontVariables } from '@/lib/fonts';
import { SITE_DESCRIPTION } from '@/shared/domain/site';
import { routes } from '@/shared/routes';
import { Analytics } from './Analytics';
import { DevTabTitle } from './DevTabTitle';

const lato = Lato({ subsets: ['latin'], weight: ['100', '300', '400', '700'] });

export const metadata: Metadata = {
  // カードの画像などの絶対 URL の origin。値は next.config.js が決める
  metadataBase: new URL(process.env.SITE_ORIGIN ?? 'https://synsk.me'),
  title: 'synsk.me',
  description: SITE_DESCRIPTION,

  keywords: [
    'portfolio',
    'synsk',
    'ksyunnnn',
    '小橋俊介',
    'こばしゅん',
    'SYUNSUKE KOBASHI',
    'Nextjs',
    'React',
    'TypeScript',
  ],

  // フィードリーダーが、ページの URL から note の RSS を見つける（specs/003-note の FR-044）
  alternates: { types: { 'application/rss+xml': routes.noteFeed } },

  openGraph: {
    type: 'website',
    title: 'synsk.me',
    description: SITE_DESCRIPTION,
  },

  twitter: {
    card: 'summary_large_image',
    title: 'synsk.me',
    description: SITE_DESCRIPTION,
    creator: '@ksyunnnn',
  },
};

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html lang="en" className={fontVariables}>
      <body className={lato.className}>
        <Suspense>
          <Analytics />
        </Suspense>
        {process.env.NODE_ENV === 'development' && <DevTabTitle />}
        {children}
      </body>
    </html>
  );
};

export default Layout;
