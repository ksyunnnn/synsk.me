import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopBandCard } from '@/features/activity/components/top-band-card';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';

// 決まりはカードの型のカタログ（top-card-parts.tsx の冒頭）に置く。ここには書き写さない
const meta = { title: 'トップ/カード/縦の帯の写真' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const States: Story = {
  name: '状態',
  render: () => (
    <StateList
      states={{
        高い: <TopBandCard view={SAMPLE.project} size="tall" />,
        低い: <TopBandCard view={SAMPLE.project} size="short" />,
        '高い・題が長い': <TopBandCard view={SAMPLE.projectLongTitle} size="tall" />,
        '高い・画像なし': <TopBandCard view={SAMPLE.maskedProject} size="tall" />,
      }}
    />
  ),
};
