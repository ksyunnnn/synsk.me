import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopYearCard } from '@/features/activity/components/top-year-card';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'トップ/カード/大きな年' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  name: '状態',
  render: () => (
    <StateList
      states={{
        note: <TopYearCard view={SAMPLE.note} />,
        秘匿化した実績: <TopYearCard view={SAMPLE.maskedProject} />,
        'life event': <TopYearCard view={SAMPLE.lifeEvent} />,
        '外部（取得元のアイコン）': <TopYearCard view={SAMPLE.github} />,
      }}
    />
  ),
};
