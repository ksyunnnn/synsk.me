import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { UrlLine } from '@/features/note/components/url-line';
import { xPostIdOf } from '@/features/note/domain/x-post';

/** X の投稿の埋め込み（specs/003-note の research.md の R13） */

describe('xPostIdOf', () => {
  it.each([
    ['https://x.com/sample/status/2138940527391522935?s=20', '2138940527391522935'],
    ['https://twitter.com/sample/status/20', '20'],
    ['https://mobile.twitter.com/sample/status/20/', '20'],
    ['https://x.com/sample/status/20/video/1', '20'],
    ['https://x.com/i/web/status/20', '20'],
  ])('%s は投稿', (url, id) => {
    expect(xPostIdOf(url)).toBe(id);
  });

  it.each([
    'https://x.com/sample',
    'https://x.com/sample/status/abc',
    'https://x.com/sample/status/20abc',
    'https://x.com.example.com/sample/status/20',
    'https://example.com/sample/status/20',
  ])('%s は投稿でない', (url) => {
    expect(xPostIdOf(url)).toBeNull();
  });
});

describe('UrlLine', () => {
  it('サーバが描く X の投稿は、取った題があってもカードにせず、URL のリンクにする', () => {
    const url = 'https://x.com/sample/status/20';
    const html = renderToStaticMarkup(
      createElement(UrlLine, { url, preview: { url, title: 'X', imageUrl: null } }),
    );
    expect(html).toContain(`<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
    expect(html).not.toContain('data-link-card');
  });

  it('URL.parse の無い Safari 17.6 でも描ける', () => {
    const parse = vi.spyOn(URL, 'parse').mockImplementation(() => {
      throw new TypeError('URL.parse is not a function');
    });
    const url = 'https://x.com/sample/status/20';
    expect(renderToStaticMarkup(createElement(UrlLine, { url }))).toContain(`href="${url}"`);
    parse.mockRestore();
  });
});
