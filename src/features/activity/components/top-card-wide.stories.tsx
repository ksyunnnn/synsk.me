import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopCardLead } from '@/features/activity/components/top-card-lead';
import { TopCardWideBand } from '@/features/activity/components/top-card-wide-band';
import { TopCardWideSpread } from '@/features/activity/components/top-card-wide-spread';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

const meta = { title: 'Top/Components/Card/Wide' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Spread: Story = {
  render: () => (
    <StateList
      states={{
        画像あり: <TopCardWideSpread view={SAMPLE.project} />,
        題が長い: <TopCardWideSpread view={SAMPLE.projectLongTitle} />,
        画像なし: <TopCardWideSpread view={SAMPLE.maskedProject} />,
      }}
    />
  ),
};

export const Band: Story = {
  render: () => (
    <StateList
      states={{
        画像あり: <TopCardWideBand view={SAMPLE.project} />,
        '外部（取得元のアイコン）': <TopCardWideBand view={SAMPLE.spotify} />,
        画像なし: <TopCardWideBand view={SAMPLE.maskedProject} />,
      }}
    />
  ),
};

export const Lead: Story = {
  render: () => (
    <StateList
      states={{
        画像あり: <TopCardLead view={SAMPLE.project} />,
        題が長い: <TopCardLead view={SAMPLE.projectLongTitle} />,
        '外部（取得元のアイコン）': <TopCardLead view={SAMPLE.spotify} />,
      }}
    />
  ),
};
