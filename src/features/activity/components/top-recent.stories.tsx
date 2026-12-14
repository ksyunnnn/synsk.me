import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopRecent } from '@/features/activity/components/top-recent';
import { SAMPLE_ITEMS, StateList } from '@/features/activity/components/top-story-samples';

const meta = { title: 'Top/Components/Recent' } satisfies Meta;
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

export const Recent: Story = {
  render: () => (
    <div className="w-[725px]">
      <StateList
        states={{
          続きあり: (
            <div className="w-[725px] py-[40px]">
              <TopRecent items={items} hasMore />
            </div>
          ),
          続きなし: (
            <div className="w-[725px] py-[40px]">
              <TopRecent items={items.slice(0, 3)} hasMore={false} />
            </div>
          ),
        }}
      />
    </div>
  ),
};
