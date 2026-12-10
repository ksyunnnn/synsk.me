import type { FeedItem } from '@/features/activity/domain/feed';
import { toTokyoCalendarDate } from '@/features/activity/domain/feed';
import { PROJECT_KIND_LABELS } from '@/shared/domain/project-kind';
import { formatPeriod } from '@/shared/domain/period';
import { routes } from '@/shared/routes';

/** トップのカードと一覧が使う、行の行き先・題・添え書き・画像（#410） */

export const linkOf = (item: FeedItem): { href: string; isExternal: boolean } | null => {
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

/** 添え書きの 2 段（種類／日付か期間） */
export const notesOf = (item: FeedItem): [string, string] => {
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
      return [item.source, toTokyoCalendarDate(item.publishedAt)];
    case 'life_event':
      return ['life event', item.happenedOn];
  }
};

export const imageOf = (item: FeedItem): string | null =>
  item.type === 'career' ? null : item.imageUrl;
