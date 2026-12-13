import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopFilledTextCard } from '@/features/activity/components/top-filled-text-card';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'トップ/カード/地色の箱の文字' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  name: '状態',
  render: () => (
    <StateList
      states={{
        説明文あり: <TopFilledTextCard view={SAMPLE.note} />,
        '外部（取得元のアイコン）': <TopFilledTextCard view={SAMPLE.github} />,
      }}
    />
  ),
};
