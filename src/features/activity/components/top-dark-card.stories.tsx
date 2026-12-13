import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopDarkCard } from '@/features/activity/components/top-dark-card';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'トップ/カード/暗い地' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  name: '状態',
  render: () => (
    <StateList
      states={{
        画像あり: <TopDarkCard view={SAMPLE.project} />,
        題が長い: <TopDarkCard view={SAMPLE.projectLongTitle} />,
        画像なし: <TopDarkCard view={SAMPLE.maskedProject} />,
      }}
    />
  ),
};
