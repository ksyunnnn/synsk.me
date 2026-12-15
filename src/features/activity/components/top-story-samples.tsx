import type { ReactNode } from 'react';
import type { FeedItem } from '@/features/activity/domain/feed';
import { type TopCardView, toTopCardView } from '@/features/activity/domain/top-card-view';
import type { CalendarDate } from '@/shared/domain/period';

/**
 * トップの story が使う行。題・組織・URL はすべて作り事。画像は public/ のファイルを使う。
 * 行は `FeedItem` で書き、カードには toTopCardView を通した値を渡す（ページと同じ道を通す）
 */

const IMAGE = '/profile-photo.jpg';
const period = { startedOn: '2026-04-01' as CalendarDate, endedOn: null };

export const SAMPLE_ITEMS = {
  project: {
    type: 'project',
    isMasked: false,
    title: '紙の手帳を画面に写す試み',
    organizationName: '架空の工房',
    projectKind: 'develop',
    period,
    slug: 'sample-project',
    imageUrl: IMAGE,
  },
  projectLongTitle: {
    type: 'project',
    isMasked: false,
    title: '週末の小さな勉強会を一年続けて分かった、場の続け方と記録の残し方',
    organizationName: '架空の勉強会',
    projectKind: 'host',
    period: { startedOn: '2025-01-11' as CalendarDate, endedOn: '2025-12-20' as CalendarDate },
    slug: 'sample-long',
    imageUrl: IMAGE,
  },
  /** 秘匿化した実績は、題と組織名が秘匿化した値で、画像を持たずに届く */
  maskedProject: {
    type: 'project',
    isMasked: true,
    title: 'ある業務システムの改修',
    organizationName: 'ある会社',
    projectKind: 'develop',
    period,
    slug: 'sample-masked',
    imageUrl: null,
  },
  note: {
    type: 'note',
    title: '余白を測る',
    description: '紙面の余白を数字で決めてから、画面の余白に写すまでのメモ。',
    createdAt: '2026-11-20T03:00:00.000Z',
    slug: 'sample-note',
    imageUrl: null,
  },
  noteWithEmoji: {
    type: 'note',
    title: '朝の散歩で拾った言葉 🌿',
    description: null,
    createdAt: '2026-10-02T03:00:00.000Z',
    slug: 'sample-emoji',
    imageUrl: null,
  },
  github: {
    type: 'external_activity',
    title: 'paper-grain-sketch',
    url: 'https://github.com/example/paper-grain-sketch',
    publishedAt: '2026-12-01T00:00:00.000Z',
    source: 'github',
    sourceKind: 'other',
    imageUrl: null,
  },
  spotify: {
    type: 'external_activity',
    title: '作業の合間に聴くプレイリスト 🎧',
    url: 'https://open.spotify.com/playlist/example',
    publishedAt: '2026-10-10T00:00:00.000Z',
    source: 'spotify',
    sourceKind: 'embed',
    imageUrl: IMAGE,
  },
  lifeEvent: {
    type: 'life_event',
    title: '引っ越し',
    description: null,
    happenedOn: '2026-05-05' as CalendarDate,
    source: 'life_event',
    sourceKind: 'life_event',
    slug: 'sample-life',
    imageUrl: null,
  },
  career: {
    type: 'career',
    isMasked: false,
    organizationName: '架空の事務所',
    role: '設計',
    period,
  },
} satisfies Record<string, FeedItem>;

export const SAMPLE = Object.fromEntries(
  Object.entries(SAMPLE_ITEMS).map(([key, item]) => [key, toTopCardView(item)]),
) as Record<keyof typeof SAMPLE_ITEMS, TopCardView>;

/** 状態を名前つきで並べる */
export const StateList = ({ states }: { states: Record<string, ReactNode> }) => (
  <div className="flex flex-wrap items-start gap-[40px]">
    {Object.entries(states).map(([label, node]) => (
      <div key={label}>
        <p className="mb-[8px] text-[11px] text-[var(--tool-grey)]">{label}</p>
        {node}
      </div>
    ))}
  </div>
);
