import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopCardDark } from '@/features/activity/components/top-card-dark';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

const meta = { title: 'Top/Components/Card/Dark' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Dark: Story = {
  render: () => (
    <StateList
      states={{
        画像あり: <TopCardDark view={SAMPLE.project} />,
        題が長い: <TopCardDark view={SAMPLE.projectLongTitle} />,
        画像なし: <TopCardDark view={SAMPLE.maskedProject} />,
      }}
    />
  ),
};
