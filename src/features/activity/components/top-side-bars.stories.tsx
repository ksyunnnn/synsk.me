import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopSideBars } from '@/features/activity/components/top-side-bars';

const meta = { title: 'トップ/左右のバー' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** 画面の両端に置く。スクロールすると v9 の高さに貼り付く */
export const States: Story = {
  name: '状態',
  render: () => (
    <div className="relative h-[1600px]">
      <TopSideBars />
    </div>
  ),
};
