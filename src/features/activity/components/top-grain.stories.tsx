import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopGrain } from '@/features/activity/components/top-grain';
import { SAMPLE } from '@/features/activity/components/top-story-samples';
import { TopWideImageCard } from '@/features/activity/components/top-wide-image-card';

const meta = { title: 'トップ/紙のざらつき' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** 地の上に重ねたところ。カードも一緒に刷る */
export const States: Story = {
  name: '状態',
  render: () => (
    <div className="relative h-[480px] w-[725px] p-[40px]">
      <TopWideImageCard view={SAMPLE.project} />
      <TopGrain />
    </div>
  ),
};
