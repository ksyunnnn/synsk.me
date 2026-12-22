import { describe, expect, it } from 'vitest';
import { linkTargetOf } from '@/shared/domain/site';

describe('linkTargetOf', () => {
  it.each([
    'https://example.com/a',
    'http://example.com',
    '//example.com/a',
    'https://2024.synsk.me/',
  ])('サイトの外は別のタブで開く: %s', (href) => {
    expect(linkTargetOf(href)).toEqual({ target: '_blank', rel: 'noopener noreferrer' });
  });

  it.each(['https://synsk.me/notes/a', '/notes/a', '#section-1', 'mailto:a@example.com', ''])(
    'サイトの中と、http(s) でないものは同じタブで開く: %s',
    (href) => {
      expect(linkTargetOf(href)).toEqual({});
    },
  );
});
