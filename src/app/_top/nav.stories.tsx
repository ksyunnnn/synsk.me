import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopNav } from '@/app/_top/nav';

const meta = { title: 'Top/Components/Nav' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** 画面の両端に置く。スクロールすると v9 の高さに貼り付く */
export const Nav: Story = {
  render: () => (
    <div className="relative h-[1600px]">
      <TopNav />
    </div>
  ),
};
