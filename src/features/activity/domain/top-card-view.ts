import { activitySentenceOf } from '@/features/activity/domain/external-activity';
import { type FeedItem, toTokyoCalendarDate } from '@/features/activity/domain/feed';
import { routes } from '@/shared/routes';

/** トップのカードと一覧の行き先。外部の activity は取得元へ別のタブで開く */
export type TopLink = { href: string; isExternal: boolean };

/**
 * トップのカードに渡す値（#410）。カードは一覧の 1 件（`FeedItem`）を読まず、この値だけで描く。
 * 秘匿化した実績は、題が秘匿化した値で、画像を持たないまま届く（`FeedItem` の決まりをそのまま写す）
 */
export type TopCardView = {
  /** 一覧の 1 件の種類。どの枠に入れるかの決まりが読む */
  type: FeedItem['type'];
  title: string;
  /** 年（4 桁）。Year のカードが大きく出す。期間を持つ行は始まりの年 */
  year: string;
  /**
   * 外部の activity に添える 1 文（例：Published a post on zenn.dev）。ほかの種類は null。
   * カードは種類・日付の添え書きを持たず、外部へ出ることだけをこの 1 文で示す
   */
  external: string | null;
  /** note の説明文。ほかの種類と、説明文の無い note は null */
  description: string | null;
  /** カードに出す画像。外部の activity は Spotify のジャケットだけ */
  image: string | null;
  /** 画像が正方形（Spotify のジャケット）か */
  isSquareImage: boolean;
  link: TopLink | null;
};

export const linkOf = (item: FeedItem): TopLink | null => {
  switch (item.type) {
    case 'career':
      return null;
    case 'project':
      return { href: routes.project(item.slug), isExternal: false };
    case 'note':
      return { href: routes.note(item.slug), isExternal: false };
    case 'external_activity':
      return { href: item.url, isExternal: true };
    case 'life_event':
      return { href: routes.lifeEvent(item.slug), isExternal: false };
  }
};

export const titleOf = (item: FeedItem): string => {
  switch (item.type) {
    case 'career':
      return item.organizationName;
    case 'external_activity':
      return item.title ?? item.url;
    default:
      return item.title;
  }
};

const dateOf = (item: FeedItem): string => {
  switch (item.type) {
    case 'career':
    case 'project':
      return item.period.startedOn;
    case 'note':
      return toTokyoCalendarDate(item.createdAt);
    case 'external_activity':
      return toTokyoCalendarDate(item.publishedAt);
    case 'life_event':
      return item.happenedOn;
  }
};

/**
 * 外部の activity の画像は、文字が焼き込まれた OGP が多く題と二重に読めるため使わない。Spotify の
 * ジャケットだけを使う
 */
const imageOf = (item: FeedItem): string | null => {
  if (item.type === 'career') return null;
  if (item.type === 'external_activity' && item.source !== 'spotify') return null;
  return item.imageUrl;
};

export const toTopCardView = (item: FeedItem): TopCardView => {
  const isExternal = item.type === 'external_activity';
  return {
    type: item.type,
    title: titleOf(item),
    year: dateOf(item).slice(0, 4),
    external: isExternal ? activitySentenceOf(item.source, item.url) : null,
    description: item.type === 'note' ? item.description : null,
    image: imageOf(item),
    isSquareImage: isExternal && item.source === 'spotify',
    link: linkOf(item),
  };
};
