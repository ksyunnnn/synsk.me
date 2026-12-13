import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopTallImageCard } from '@/features/activity/components/top-tall-image-card';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'トップ/カード/縦長の写真' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  name: '状態',
  render: () => (
    <StateList
      states={{
        画像あり: <TopTallImageCard view={SAMPLE.project} />,
        画像なし: <TopTallImageCard view={SAMPLE.maskedProject} />,
      }}
    />
  ),
};
