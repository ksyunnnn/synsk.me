import { describe, expect, it } from 'vitest';
import type { FeedItem } from '@/features/activity/domain/feed';
import { titleOf } from '@/features/activity/domain/top-card-view';

/** トップに出す題の長さ（#502）。値はすべて作り物 */

const external = (source: string, title: string): FeedItem => ({
  type: 'external_activity',
  title,
  url: 'https://example.com/fake',
  publishedAt: '2024-04-01T00:00:00.000Z',
  source,
  sourceKind: 'embed',
  imageUrl: null,
});

const TWENTY = 'あいうえおかきくけこさしすせそたちつてと';

describe('トップに出す題', () => {
  it.each([
    ['20 字ちょうどの X の題は、そのまま', 'x', TWENTY, TWENTY],
    ['20 字を超える X の題は、20 字に「…」を付ける', 'x', `${TWENTY}な`, `${TWENTY}…`],
    ['組の絵文字は 1 字と数え、割らない', 'x', `${'👨‍👩‍👧'.repeat(20)}な`, `${'👨‍👩‍👧'.repeat(20)}…`],
    ['X のほかの題は切らない', 'zenn', `${TWENTY}な`, `${TWENTY}な`],
  ])('%s', (_, source, title, shown) => {
    expect(titleOf(external(source, title))).toBe(shown);
  });
});
