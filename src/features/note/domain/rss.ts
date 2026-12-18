import type { FeedNote } from '@/features/note/domain/note';
import { SITE_DESCRIPTION } from '@/shared/domain/site';

/**
 * note の RSS 2.0 の文書（FR-043）。形は RSS 2.0 の仕様（https://www.rssboard.org/rss-specification）
 * による。`siteOrigin` はサイトの origin、`feedPath` は RSS 自身の経路、`notePath` は note のページの経路
 */

const escapeXml = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

export const toRssXml = ({
  siteOrigin,
  feedPath,
  notePath,
  notes,
}: {
  siteOrigin: string;
  feedPath: string;
  notePath: (slug: string) => string;
  notes: FeedNote[];
}): string => {
  const items = notes.map((note) => {
    const link = escapeXml(new URL(notePath(encodeURIComponent(note.slug)), siteOrigin).href);
    return [
      '<item>',
      `<title>${escapeXml(note.title)}</title>`,
      `<link>${link}</link>`,
      `<guid isPermaLink="true">${link}</guid>`,
      // RFC 822 の日時（RSS 2.0 の pubDate）
      `<pubDate>${new Date(note.publishedAt).toUTCString()}</pubDate>`,
      note.summary === null ? '' : `<description>${escapeXml(note.summary)}</description>`,
      '</item>',
    ].join('');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '<channel>',
    '<title>synsk.me</title>',
    `<link>${escapeXml(new URL('/', siteOrigin).href)}</link>`,
    `<description>${escapeXml(SITE_DESCRIPTION)}</description>`,
    `<atom:link href="${escapeXml(new URL(feedPath, siteOrigin).href)}" rel="self" type="application/rss+xml"/>`,
    ...items,
    '</channel>',
    '</rss>',
  ].join('\n');
};
