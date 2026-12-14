import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopCardStrip } from '@/features/activity/components/top-card-strip';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'Top/Components/Card/Strip' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Strip: Story = {
  render: () => (
    <StateList
      states={{
        高い: <TopCardStrip view={SAMPLE.project} size="tall" />,
        低い: <TopCardStrip view={SAMPLE.project} size="short" />,
        '高い・題が長い': <TopCardStrip view={SAMPLE.projectLongTitle} size="tall" />,
        '高い・画像なし': <TopCardStrip view={SAMPLE.maskedProject} size="tall" />,
      }}
    />
  ),
};
