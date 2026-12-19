import { describe, expect, it } from 'vitest';
import { toRssXml } from '@/features/note/domain/rss';

describe('toRssXml（FR-043）', () => {
  const xmlOf = (notes: Parameters<typeof toRssXml>[0]['notes']) =>
    toRssXml({
      siteOrigin: 'https://synsk.me',
      feedPath: '/feed.xml',
      notePath: (slug) => `/notes/${slug}`,
      notes,
    });

  it('1 件ごとに題・note のページの URL・RFC 822 の日時・説明を持ち、XML の文字を逃がす', () => {
    const xml = xmlOf([
      { slug: 'a', title: 'A & <B>', summary: '"説明"', publishedAt: '2026-12-17T18:36:48.027Z' },
    ]);
    expect(xml).toContain(
      '<item><title>A &amp; &lt;B&gt;</title><link>https://synsk.me/notes/a</link>' +
        '<guid isPermaLink="true">https://synsk.me/notes/a</guid>' +
        '<pubDate>Thu, 17 Dec 2026 18:36:48 GMT</pubDate>' +
        '<description>&amp;quot;説明&amp;quot;</description></item>',
    );
    expect(xml).toContain(
      '<atom:link href="https://synsk.me/feed.xml" rel="self" type="application/rss+xml"/>',
    );
  });

  it('説明の < を、リーダーが HTML として読んでも文字のまま見える形にする', () => {
    const xml = xmlOf([
      { slug: 'a', title: 'A', summary: '<dialog> の話', publishedAt: '2026-12-17T00:00:00.000Z' },
    ]);
    expect(xml).toContain('<description>&amp;lt;dialog&amp;gt; の話</description>');
  });

  it('XML に置けない文字を除き、絵文字・改行・タブは残す', () => {
    const xml = xmlOf([
      {
        slug: 'a',
        title: 'A\u000bB\ud800C\uffff👓',
        summary: 'x\u0008y\n\tz',
        publishedAt: '2026-12-17T00:00:00.000Z',
      },
    ]);
    expect(xml).toContain('<title>ABC👓</title>');
    expect(xml).toContain('<description>xy\n\tz</description>');
  });

  it('説明が無い note は description を持たない', () => {
    const xml = xmlOf([
      { slug: 'a', title: 'A', summary: null, publishedAt: '2026-12-17T00:00:00.000Z' },
    ]);
    // channel の説明の 1 つだけ
    expect(xml.match(/<description>/g)).toHaveLength(1);
  });
});
