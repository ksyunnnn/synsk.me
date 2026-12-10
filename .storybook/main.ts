import type { StorybookConfig } from '@storybook/react-vite';
import type { Plugin } from 'vite';

const pluginName = (p: unknown) =>
  p && typeof p === 'object' && 'name' in p ? String((p as { name: string }).name) : '';

// 本体の Cloudflare の plugin は、部品の一覧には要らない。残すと Storybook の起動で workerd も立ち上がる。
// vinext の plugin は残す。next/font/google（src/lib/fonts.ts）を vinext:google-fonts が手元の書体に置き換える
const excluded = (name: string) => name.startsWith('vite-plugin-cloudflare');

// vinext は client の依存の走査の入口に src/app の全ページを足す。ページはサーバの部品（cloudflare:workers）を
// 読むため、Cloudflare の plugin を外すと走査が失敗する。一覧の入口は story と preview だけにする
const storiesOnlyScan: Plugin = {
  name: 'storybook:stories-only-dep-scan',
  enforce: 'post',
  configResolved(resolved) {
    for (const optimizeDeps of [
      resolved.optimizeDeps,
      resolved.environments.client?.optimizeDeps,
    ]) {
      const entries = optimizeDeps?.entries;
      if (entries === undefined) continue;
      optimizeDeps.entries = (Array.isArray(entries) ? entries : [entries]).filter(
        (entry) => !entry.startsWith('src/app/'),
      );
    }
  },
};

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  staticDirs: ['../public'],
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: [
      ...(viteConfig.plugins?.flat(Infinity as 1).filter((p) => !excluded(pluginName(p))) ?? []),
      storiesOnlyScan,
    ],
  }),
};

export default config;
