import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopCardTextFilled } from '@/features/activity/components/top-card-text-filled';
import { TopCardTextPlain } from '@/features/activity/components/top-card-text-plain';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'Top/Components/Card/Text' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {
  render: () => (
    <StateList
      states={{
        '広い・説明文あり': <TopCardTextPlain view={SAMPLE.note} width={474} />,
        '狭い・外部（取得元のアイコン）': <TopCardTextPlain view={SAMPLE.github} width={225} />,
        '狭い・絵文字': <TopCardTextPlain view={SAMPLE.noteWithEmoji} width={225} />,
        '狭い・行き先なし（職歴）': <TopCardTextPlain view={SAMPLE.career} width={225} />,
      }}
    />
  ),
};

export const Filled: Story = {
  render: () => (
    <StateList
      states={{
        説明文あり: <TopCardTextFilled view={SAMPLE.note} />,
        '外部（取得元のアイコン）': <TopCardTextFilled view={SAMPLE.github} />,
      }}
    />
  ),
};
