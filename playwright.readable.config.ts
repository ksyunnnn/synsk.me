import { defineConfig } from '@playwright/test';

/**
 * 公開ページを、対応するブラウザで視認して操作できるかを見る設定（.github/workflows/readable.yml）。
 *
 * 古い WebKit は、Playwright の古い版が配るものを使う。古い版でも読めるよう、新しい設定項目を足さない。
 * ページに出す行は、Lighthouse と同じ作り物を使う（scripts/prepare-lighthouse.mjs）。
 */
const ORIGIN = 'http://127.0.0.1:8796';

export default defineConfig({
  testDir: './tests/readable',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: ORIGIN,
    browserName: 'webkit',
    // iPhone 15 Pro の Safari で、上下のバーが出ているときの大きさ
    viewport: { width: 393, height: 659 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    screenshot: 'only-on-failure',
  },
  webServer: {
    command:
      'node scripts/prepare-lighthouse.mjs && npx wrangler dev --config dist/server/wrangler.json --port 8796 --inspector-port 8797 --persist-to .wrangler/lighthouse',
    url: ORIGIN,
    reuseExistingServer: false,
    timeout: 90_000,
  },
});
