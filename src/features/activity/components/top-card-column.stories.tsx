import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopCardColumnCaptioned } from '@/features/activity/components/top-card-column-captioned';
import { TopCardColumnPortrait } from '@/features/activity/components/top-card-column-portrait';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

const meta = { title: 'Top/Components/Card/Column' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Portrait: Story = {
  render: () => (
    <StateList
      states={{
        画像あり: <TopCardColumnPortrait view={SAMPLE.project} />,
        画像なし: <TopCardColumnPortrait view={SAMPLE.maskedProject} />,
      }}
    />
  ),
};

export const Captioned: Story = {
  render: () => (
    <StateList
      states={{
        画像あり: <TopCardColumnCaptioned view={SAMPLE.project} />,
        画像なし: <TopCardColumnCaptioned view={SAMPLE.maskedProject} />,
      }}
    />
  ),
};
