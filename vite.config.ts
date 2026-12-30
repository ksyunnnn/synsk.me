import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import vinext from 'vinext';
import { cloudflare } from '@cloudflare/vite-plugin';
import { workersCacheCdnAdapter } from '@vinext/cloudflare/cache/workers-cache-cdn-adapter';
import { imagesOptimizer } from '@vinext/cloudflare/images/images-optimizer';

/**
 * `next/font` の `@font-face` を、HTML の中の `<style>` から CSS のファイルへ移す。
 *
 * 日本語の書体は 1 つの太さが約 120 個の `@font-face` に分かれ、合わせて約 680KB になる。vinext はこれを要求の
 * たびに HTML へ書き込むので、Worker の CPU 時間が Workers Free の上限（10ms）を超え、ページが 503 になる（#538）。
 * CSS のファイルにすると、Worker は書き込まず、ブラウザは 1 度だけ読む。vinext の `vinext:google-fonts` が
 * 埋め込む `selfHostedCSS` を読むので、`vinext()` より後ろに置く。
 *
 * 書体は root layout が読むので、CSS は rsc の側だけで読み込む。client の側でも読み込むと、同じ CSS が 2 つの名前で
 * 配られる。開発サーバと Storybook では、vinext の元の形のまま使う
 */
const fontFacesInCssFile = (): Plugin => {
  const PREFIX = 'virtual:font-faces/';
  const faces = new Map<string, string>();
  return {
    name: 'font-faces-in-css-file',
    apply: 'build',
    enforce: 'pre',
    resolveId: (id) => (id.startsWith(PREFIX) ? `\0${id}` : undefined),
    load: (id) => faces.get(id),
    transform(code) {
      const imports: string[] = [];
      const moved = code.replace(
        /selfHostedCSS: ("[^"\\]*(?:\\.[^"\\]*)*")/g,
        (_, literal: string) => {
          const css = JSON.parse(literal) as string;
          const id = `${PREFIX}${createHash('sha256').update(css).digest('hex').slice(0, 12)}.css`;
          faces.set(`\0${id}`, css);
          if (this.environment.name === 'rsc') imports.push(`import '${id}';`);
          // 空にすると、vinext が Google Fonts の URL を読みに行く形に替わる
          return `selfHostedCSS: '/* ${id} */'`;
        },
      );
      return moved !== code ? { code: `${moved}\n${imports.join('\n')}\n`, map: null } : null;
    },
  };
};

export default defineConfig(({ command }) => ({
  define: {
    // 開発サーバのタブの題に付ける名前。このファイルのあるディレクトリ名を使う。
    // src/app/DevTabTitle.tsx が使う
    __WORKSPACE_NAME__: JSON.stringify(command === 'serve' ? basename(import.meta.dirname) : ''),
  },
  environments: {
    client: {
      // simple-icons はサーバ側（lab の SourceIcon.tsx）でしか使わない。client の事前バンドルに入れると、
      // vinext の vite-plugin-commonjs が 1 行 5.2MB の index.mjs に正規表現をかけて約 27 秒かかる
      optimizeDeps: { exclude: ['simple-icons'] },
    },
  },
  plugins: [
    vinext({
      cache: { cdn: workersCacheCdnAdapter() },
      images: { optimizer: imagesOptimizer() },
      prerender: { routes: '*' },
    }),
    fontFacesInCssFile(),
    cloudflare({
      viteEnvironment: {
        name: 'rsc',
        childEnvironments: ['ssr'],
      },
    }),
  ],
}));
