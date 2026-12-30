import { visitorSourceLabel } from '@/features/activity/domain/external-activity';
import { type FeedItem, toTokyoCalendarDate } from '@/features/activity/domain/feed';
import { formatPeriod } from '@/shared/domain/period';
import { PROJECT_KIND_LABELS } from '@/shared/domain/project-kind';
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
  /** 添え書きの種類の欄。外部の activity は取得元の名前 */
  kind: string;
  /** 添え書きの日付か期間 */
  date: string;
  /** note の説明文。ほかの種類と、説明文の無い note は null */
  description: string | null;
  /** カードに出す画像。外部の activity は Spotify のジャケットだけ */
  image: string | null;
  /** 画像が正方形（Spotify のジャケット）か */
  isSquareImage: boolean;
  link: TopLink | null;
  /** 外部の activity の取得元（`spotify`・`github` など）。種類の欄をアイコン＋取得元＋↗にする */
  source: string | null;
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

/** X の題は投稿の本文なので長くなりうる。トップに出す字数の上限（#502） */
const POST_TITLE_LENGTH = 20;

/** 見た目の 1 文字（絵文字の組など）を割らずに切り、続きがあれば「…」を付ける */
const truncate = (text: string, length: number): string => {
  const characters = [...new Intl.Segmenter('ja').segment(text)].map(({ segment }) => segment);
  return characters.length > length ? `${characters.slice(0, length).join('')}…` : text;
};

export const titleOf = (item: FeedItem): string => {
  switch (item.type) {
    case 'career':
      return item.organizationName;
    case 'external_activity':
      if (item.title === null) return item.url;
      return item.source === 'x' ? truncate(item.title, POST_TITLE_LENGTH) : item.title;
    default:
      return item.title;
  }
};

/** 添え書きの 2 段（種類／日付か期間） */
const notesOf = (item: FeedItem): [string, string] => {
  switch (item.type) {
    case 'career':
      return [item.role, formatPeriod(item.period)];
    case 'project':
      return [
        `${item.organizationName} · ${PROJECT_KIND_LABELS[item.projectKind]}`,
        formatPeriod(item.period),
      ];
    case 'note':
      return ['note', toTokyoCalendarDate(item.createdAt)];
    case 'external_activity':
      return [visitorSourceLabel(item.source), toTokyoCalendarDate(item.publishedAt)];
    case 'life_event':
      return ['life event', item.happenedOn];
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
  const [kind, date] = notesOf(item);
  const isExternal = item.type === 'external_activity';
  return {
    type: item.type,
    title: titleOf(item),
    kind,
    date,
    description: item.type === 'note' ? item.description : null,
    image: imageOf(item),
    isSquareImage: isExternal && item.source === 'spotify',
    link: linkOf(item),
    source: isExternal ? item.source : null,
  };
};
