import { describe, expect, it } from 'vitest';
import { activityPhraseOf } from '@/features/activity/domain/activity-phrase';
import type { FeedItem } from '@/features/activity/domain/feed';
import type { CalendarDate } from '@/shared/domain/period';

/** 直近のアクティビティの文（#501 の完了条件の表）。値はすべて作り物 */

const period = { startedOn: '2024-04-01' as CalendarDate, endedOn: null };

const external = (source: string): FeedItem => ({
  type: 'external_activity',
  title: '題',
  url: 'https://example.com/fake',
  publishedAt: '2024-04-01T00:00:00.000Z',
  source,
  sourceKind: 'other',
  imageUrl: null,
});

const sentenceOf = (item: FeedItem) => activityPhraseOf(item).join('〜');

describe('直近のアクティビティの文', () => {
  it.each([
    ['zenn', 'Zenn に〜の記事を公開しました'],
    ['qiita', 'Qiita に〜の記事を公開しました'],
    ['devto', 'dev.to に〜の記事を公開しました'],
    ['medium', 'Medium に〜の記事を公開しました'],
    ['speakerdeck', 'Speaker Deck に〜のスライドを公開しました'],
    ['github', 'GitHub にリポジトリ〜を作成しました'],
    ['spotify', 'Spotify にプレイリスト〜を作成しました'],
    ['youtube', 'YouTube にプレイリスト〜を作成しました'],
    ['codepen', 'CodePen に〜を作成しました'],
    ['codesandbox', 'CodeSandbox に〜を作成しました'],
    ['x', 'Twitter に〜を投稿しました'],
    ['connpass', '〜を追加しました'],
    ['unlisted', '〜を追加しました'],
    ['表に無い取得元', '〜を追加しました'],
  ])('外部の activity（%s）', (source, sentence) => {
    expect(sentenceOf(external(source))).toBe(sentence);
  });

  it.each<[string, FeedItem]>([
    [
      'note に〜を書きました',
      {
        type: 'note',
        title: '題',
        description: null,
        createdAt: '2024-04-01T00:00:00.000Z',
        slug: 'fake',
        imageUrl: null,
      },
    ],
    [
      '実績に〜を追加しました',
      {
        type: 'project',
        isMasked: false,
        title: '題',
        organizationName: '作り物の組織',
        projectKind: 'talk',
        period,
        slug: 'fake',
        imageUrl: null,
      },
    ],
    [
      '職歴に〜を追加しました',
      {
        type: 'career',
        isMasked: false,
        organizationName: '作り物の組織',
        role: '役職',
        period,
      },
    ],
    [
      'life event に〜を追加しました',
      {
        type: 'life_event',
        title: '題',
        description: null,
        happenedOn: '2024-04-01' as CalendarDate,
        source: 'life_event',
        sourceKind: 'life_event',
        slug: 'fake',
        imageUrl: null,
      },
    ],
  ])('%s', (sentence, item) => {
    expect(sentenceOf(item)).toBe(sentence);
  });
});
