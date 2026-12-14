import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopNameCard } from '@/features/activity/components/top-name-card';

const meta = { title: 'トップ/名前' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** 状態を持たない。1 つだけ出す */
export const States: Story = {
  name: '状態',
  render: () => <TopNameCard />,
};
