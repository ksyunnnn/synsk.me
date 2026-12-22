import type { Meta, StoryObj } from '@storybook/react-vite';
import { SiteNav } from '@/app/_site-nav';

const meta = { title: 'Site/Nav', component: SiteNav } satisfies Meta<typeof SiteNav>;
export default meta;
type Story = StoryObj<typeof meta>;

const render: Story['render'] = (args) => (
  <div className="relative h-[1600px]">
    <SiteNav {...args} />
  </div>
);

/** トップ。サイト名は見出しになる */
export const Top: Story = { render };

/** 区分のあるページ。サイト名はトップへのリンクになり、パンくずが付く */
export const WithSection: Story = { render, args: { section: 'about' } };

/** 読むページ。狭い画面では、ナビをページの終わりに置く */
export const Reading: Story = { render, args: { section: 'note', narrowNav: 'end' } };
