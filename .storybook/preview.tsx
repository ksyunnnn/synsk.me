import type { Preview } from '@storybook/react-vite';
import { fontVariables, notoSansJp } from '@/lib/fonts';

import '../src/app/globals.css';

// トップのページの根と同じ書体・地と文字の色を、story の外側に置く。書体の変数は、サイトでは <html> が宣言する
const preview: Preview = {
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div
        className={`${fontVariables} ${notoSansJp.className} min-h-screen bg-surface p-[24px] font-light text-text`}
      >
        <Story />
      </div>
    ),
  ],
};

export default preview;
