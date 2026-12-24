import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopName } from '@/app/_top/name';

const meta = { title: 'Top/Components/Name' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** 状態を持たない。1 つだけ出す */
export const Name: Story = {
  render: () => <TopName />,
};
