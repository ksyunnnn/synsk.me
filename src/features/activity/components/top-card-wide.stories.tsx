import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopCardWideBand } from '@/features/activity/components/top-card-wide-band';
import { TopCardWideSpread } from '@/features/activity/components/top-card-wide-spread';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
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
