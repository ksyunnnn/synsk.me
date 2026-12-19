import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopGrain } from '@/app/_top/grain';
import { SAMPLE } from '@/features/activity/components/top-story-samples';
import { TopCardWideSpread } from '@/features/activity/components/top-card-wide-spread';

const meta = { title: 'Top/Styles/Grain' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** 地の上に重ねたところ。カードも一緒に刷る */
export const Grain: Story = {
  render: () => (
    <div className="relative h-[480px] w-[725px] p-[40px]">
      <TopCardWideSpread view={SAMPLE.project} />
      <TopGrain />
    </div>
  ),
};
