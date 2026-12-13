import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopWideImageCard } from '@/features/activity/components/top-wide-image-card';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'トップ/カード/横長・大きな写真' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  name: '状態',
  render: () => (
    <StateList
      states={{
        画像あり: <TopWideImageCard view={SAMPLE.project} />,
        題が長い: <TopWideImageCard view={SAMPLE.projectLongTitle} />,
        画像なし: <TopWideImageCard view={SAMPLE.maskedProject} />,
      }}
    />
  ),
};
