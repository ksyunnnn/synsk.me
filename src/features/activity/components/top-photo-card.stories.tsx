import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopPhotoCard } from '@/features/activity/components/top-photo-card';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'トップ/カード/写真が上' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  name: '状態',
  render: () => (
    <StateList
      states={{
        '実績・画像あり': <TopPhotoCard view={SAMPLE.project} />,
        '外部・正方形の画像': <TopPhotoCard view={SAMPLE.spotify} />,
        画像なし: <TopPhotoCard view={SAMPLE.note} />,
      }}
    />
  ),
};
