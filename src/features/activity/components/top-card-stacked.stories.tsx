import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopCardStacked } from '@/features/activity/components/top-card-stacked';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

const meta = { title: 'Top/Components/Card/Stacked' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Stacked: Story = {
  render: () => (
    <StateList
      states={{
        '実績・画像あり': <TopCardStacked view={SAMPLE.project} />,
        '外部・正方形の画像': <TopCardStacked view={SAMPLE.spotify} />,
        画像なし: <TopCardStacked view={SAMPLE.note} />,
      }}
    />
  ),
};
