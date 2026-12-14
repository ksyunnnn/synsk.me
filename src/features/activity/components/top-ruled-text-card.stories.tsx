import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopRuledTextCard } from '@/features/activity/components/top-ruled-text-card';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'トップ/カード/罫の上の文字' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  name: '状態',
  render: () => (
    <StateList
      states={{
        '広い・説明文あり': <TopRuledTextCard view={SAMPLE.note} width={474} />,
        '狭い・外部（取得元のアイコン）': <TopRuledTextCard view={SAMPLE.github} width={225} />,
        '狭い・絵文字': <TopRuledTextCard view={SAMPLE.noteWithEmoji} width={225} />,
        '狭い・行き先なし（職歴）': <TopRuledTextCard view={SAMPLE.career} width={225} />,
      }}
    />
  ),
};
