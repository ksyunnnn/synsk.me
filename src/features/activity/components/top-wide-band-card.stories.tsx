import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopWideBandCard } from '@/features/activity/components/top-wide-band-card';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'トップ/カード/横長の帯' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  name: '状態',
  render: () => (
    <StateList
      states={{
        画像あり: <TopWideBandCard view={SAMPLE.project} />,
        '外部（取得元のアイコン）': <TopWideBandCard view={SAMPLE.spotify} />,
        画像なし: <TopWideBandCard view={SAMPLE.maskedProject} />,
      }}
    />
  ),
};
