import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopCardYear } from '@/features/activity/components/top-card-year';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'Top/Components/Card/Year' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Year: Story = {
  render: () => (
    <StateList
      states={{
        note: <TopCardYear view={SAMPLE.note} />,
        秘匿化した実績: <TopCardYear view={SAMPLE.maskedProject} />,
        'life event': <TopCardYear view={SAMPLE.lifeEvent} />,
        '外部（取得元のアイコン）': <TopCardYear view={SAMPLE.github} />,
      }}
    />
  ),
};
