import type { Preview } from '@storybook/react-vite';
import { TOP_COLORS } from '@/features/activity/components/top-colors';
import { notoSansJp } from '@/lib/fonts';

import '../src/app/globals.css';

// トップのページの根と同じ色の変数・書体・地を、story の外側に置く
const preview: Preview = {
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div
        style={TOP_COLORS}
        className={`${notoSansJp.className} min-h-screen bg-[var(--mineral-dust)] p-[24px] font-light text-[var(--carbon-ink)]`}
      >
        <Story />
      </div>
    ),
  ],
};

export default preview;
