import type { FeedItem } from '@/features/activity/domain/feed';
import type { ExternalSourceName } from '@/features/activity/domain/sources';

/** 題の前と後ろに置く言葉。前に置く言葉が無ければ空 */
type ActivityPhrase = readonly [before: string, after: string];

/** 場所の名前を付けない文 */
const ADDED: ActivityPhrase = ['', 'を追加しました'];

/** 取得元ごとの文。取得元を足すと、文を決めるまで型検査が通らない */
const SOURCE_PHRASES: Record<ExternalSourceName, ActivityPhrase> = {
  zenn: ['Zennに', 'の記事を公開しました'],
  qiita: ['Qiitaに', 'の記事を公開しました'],
  devto: ['dev.toに', 'の記事を公開しました'],
  medium: ['Mediumに', 'の記事を公開しました'],
  speakerdeck: ['Speaker Deckに', 'のスライドを公開しました'],
  github: ['GitHubにリポジトリ', 'を作成しました'],
  spotify: ['Spotifyにプレイリスト', 'を作成しました'],
  youtube: ['YouTubeにプレイリスト', 'を作成しました'],
  codepen: ['CodePenに', 'を作成しました'],
  codesandbox: ['CodeSandboxに', 'を作成しました'],
  x: ['Twitterに', 'を投稿しました'],
  connpass: ADDED,
  unlisted: ADDED,
};

/** 直近のアクティビティの 1 件を文にする言葉（#501） */
export const activityPhraseOf = (item: FeedItem): ActivityPhrase => {
  switch (item.type) {
    case 'note':
      return ['noteに', 'を書きました'];
    case 'project':
      return ['実績に', 'を追加しました'];
    case 'career':
      return ['職歴に', 'を追加しました'];
    case 'life_event':
      return ['life eventに', 'を追加しました'];
    case 'external_activity':
      // 取得元は D1 の文字列で届くので、表に無い名前もありうる
      return Object.hasOwn(SOURCE_PHRASES, item.source)
        ? SOURCE_PHRASES[item.source as ExternalSourceName]
        : ADDED;
  }
};
