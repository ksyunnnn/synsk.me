import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FeedItem } from '@/features/activity/domain/feed';
import { notoSansJp } from '@/lib/fonts';
import type { CalendarDate } from '@/shared/domain/period';
import { TopActivityList } from './top-activity-list';
import { type CatalogVariant, TopCatalogCard } from './top-catalog-card';
import { TopNameCard } from './top-name-card';

const IMAGE = '/profile-photo.jpg';

const project: FeedItem = {
  type: 'project',
  isMasked: false,
  title: 'ポートフォリオサイトの再設計',
  organizationName: '個人',
  projectKind: 'develop',
  period: { startedOn: '2026-04-01' as CalendarDate, endedOn: null },
  slug: 'portfolio',
  imageUrl: IMAGE,
};
const note: FeedItem = {
  type: 'note',
  title: '紙の質感を画面に刷る',
  description: 'SVG のフィルタで紙のざらつきを重ね、乗算で地に刷る方法のメモ。',
  createdAt: '2026-11-20T03:00:00.000Z',
  slug: 'paper',
  imageUrl: null,
};
const github: FeedItem = {
  type: 'external_activity',
  title: 'storybook-trial',
  url: 'https://github.com/example/storybook-trial',
  publishedAt: '2026-12-01T00:00:00.000Z',
  source: 'github',
  sourceKind: 'other',
  imageUrl: null,
};
const spotify: FeedItem = {
  type: 'external_activity',
  title: '作業中に聴いたアルバム 🎧',
  url: 'https://open.spotify.com/album/x',
  publishedAt: '2026-10-10T00:00:00.000Z',
  source: 'spotify',
  sourceKind: 'embed',
  imageUrl: IMAGE,
};

const withRoot = (node: React.ReactNode) => <div className={notoSansJp.className}>{node}</div>;

const meta = {
  title: 'トップ/カード',
  component: TopCatalogCard,
} satisfies Meta<typeof TopCatalogCard>;
export default meta;
type Story = StoryObj<typeof meta>;

const VARIANTS: [CatalogVariant, FeedItem, number][] = [
  ['A-01', spotify, 225],
  ['B-02', project, 225],
  ['C-01', project, 225],
  ['D-01', note, 225],
  ['E-01', project, 474],
  ['E-02', project, 474],
  ['F-01', note, 474],
  ['F-02', github, 474],
  ['H-01', project, 225],
];

export const カタログ: Story = {
  args: { variant: 'A-01', item: spotify, width: 225 },
  render: () =>
    withRoot(
      <div className="flex flex-wrap items-start gap-[24px]">
        {VARIANTS.map(([variant, item, width]) => (
          <div key={variant}>
            <p className="mb-[4px] text-[11px]">{variant}</p>
            <TopCatalogCard variant={variant} item={item} width={width} />
          </div>
        ))}
      </div>,
    ),
};

export const 名前: Story = {
  args: { variant: 'A-01', item: spotify, width: 225 },
  render: () => withRoot(<TopNameCard />),
};

export const 一覧: Story = {
  args: { variant: 'A-01', item: spotify, width: 225 },
  render: () =>
    withRoot(
      <div className="w-[725px] py-[40px]">
        <TopActivityList items={[note, project, github, spotify]} hasMore />
      </div>,
    ),
};
