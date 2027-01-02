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
        画像あり: <TopCardDark size="short" view={SAMPLE.project} />,
        題が長い: <TopCardDark size="short" view={SAMPLE.projectLongTitle} />,
        画像なし: <TopCardDark size="short" view={SAMPLE.maskedProject} />,
        丈が長い: <TopCardDark size="tall" view={SAMPLE.project} />,
      }}
    />
  ),
};
