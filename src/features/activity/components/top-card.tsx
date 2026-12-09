import type { FeedItem } from '@/features/activity/domain/feed';
import { toTokyoCalendarDate } from '@/features/activity/domain/feed';
import { PROJECT_KIND_LABELS } from '@/shared/domain/project-kind';
import { formatPeriod } from '@/shared/domain/period';
import { routes } from '@/shared/routes';

/**
 * トップのカード（#410）。骨組みの段階の仮の型で、題・添え書き・画像だけを縦に積む。カタログの型
 * （A-01〜H-02・G-03）に置き換える
 */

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

export const TopCard = ({ item }: { item: FeedItem }) => {
  const link = linkOf(item);
  const image = imageOf(item);
  const [kind, date] = notesOf(item);
  const body = (
    <>
      {image !== null && (
        // 画像は白黒にして乗算で地に重ねる（カタログの共通の決まり）
        // eslint-disable-next-line @next/next/no-img-element -- 外部の取得元の画像も同じ要素で出すため
        <img
          src={image}
          alt=""
          className="aspect-[4/3] w-full object-cover mix-blend-multiply grayscale contrast-125 brightness-[1.04]"
        />
      )}
      <span className="mt-[16px] block text-[18px] leading-[1.8]">{titleOf(item)}</span>
      <span className="mt-[8px] block text-[12px] leading-[1.5] text-[var(--soft-carbon)]">
        {kind}
        <br />
        {date}
      </span>
    </>
  );
  if (link === null) return <div>{body}</div>;
  return (
    <a
      href={link.href}
      {...(link.isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
      className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--deep-petrol)]"
    >
      {body}
    </a>
  );
};
