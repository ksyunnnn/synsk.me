import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopActivityList } from '@/features/activity/components/top-activity-list';
import { SAMPLE_ITEMS, StateList } from '@/features/activity/components/top-story-samples';

const meta = { title: 'トップ/直近の一覧' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const items = [
  SAMPLE_ITEMS.note,
  SAMPLE_ITEMS.project,
  SAMPLE_ITEMS.github,
  SAMPLE_ITEMS.spotify,
  SAMPLE_ITEMS.lifeEvent,
  SAMPLE_ITEMS.projectLongTitle,
  SAMPLE_ITEMS.noteWithEmoji,
];

export const States: Story = {
  name: '状態',
  render: () => (
    <div className="w-[725px]">
      <StateList
        states={{
          続きあり: (
            <div className="w-[725px] py-[40px]">
              <TopActivityList items={items} hasMore />
            </div>
          ),
          続きなし: (
            <div className="w-[725px] py-[40px]">
              <TopActivityList items={items.slice(0, 3)} hasMore={false} />
            </div>
          ),
        }}
      />
    </div>
  ),
};
