import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopCardYear } from '@/features/activity/components/top-card-year';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

const meta = { title: 'Top/Components/Card/Year' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Year: Story = {
  render: () => (
    <StateList
      states={{
        note: <TopCardYear size="short" view={SAMPLE.note} />,
        秘匿化した実績: <TopCardYear size="short" view={SAMPLE.maskedProject} />,
        'life event': <TopCardYear size="short" view={SAMPLE.lifeEvent} />,
        '外部（取得元のアイコン）': <TopCardYear size="short" view={SAMPLE.github} />,
        丈が長い: <TopCardYear size="tall" view={SAMPLE.noteWithEmoji} />,
      }}
    />
  ),
};
