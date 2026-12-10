import type { Preview } from '@storybook/react-vite';
import type { CSSProperties } from 'react';

import '../src/app/globals.css';

// src/app/page.tsx の COLORS と同じ値。ページの根に置く色の変数を、story の外側にも置く
const COLORS = {
  '--deep-petrol': '#235350',
  '--mineral-dust': '#D8D1C2',
  '--pressed-dust': '#C9C1B0',
  '--carbon-ink': '#252C29',
  '--soft-carbon': '#465049',
  '--tool-grey': '#65675D',
} as CSSProperties;

const preview: Preview = {
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div
        style={COLORS}
        className="min-h-screen bg-[var(--mineral-dust)] p-[24px] font-light text-[var(--carbon-ink)]"
      >
        <Story />
      </div>
    ),
  ],
};

export default preview;
