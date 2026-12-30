#!/usr/bin/env node
// Lighthouse CI が起動するサイトの、手元の D1 と画像の置き場を作り直し、作り物の行と画像を入れる。
// ビルドの後、`lhci autorun`（lighthouserc.json）の前に走らせる。

import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';

const CONFIG = 'dist/server/wrangler.json';
// lighthouserc.json の `--persist-to` と同じ場所
const PERSIST_DIR = '.wrangler/lighthouse';

// `--local` を明示し、本番の D1 に当てない。標準入力を閉じ、対話の確認を出さない
const d1 = (...args) =>
  execFileSync(
    'npx',
    ['wrangler', 'd1', ...args, '--local', '--config', CONFIG, '--persist-to', PERSIST_DIR],
    { stdio: ['ignore', 'inherit', 'inherit'] },
  );

rmSync(PERSIST_DIR, { recursive: true, force: true });
d1('migrations', 'apply', 'synsk-me');
d1('execute', 'synsk-me', '--file', 'scripts/lib/lighthouse-seed.sql');

// `wrangler dev` は `--persist-to` の下の v3 に置く
const { env, dispose } = await getPlatformProxy({
  configPath: CONFIG,
  persist: { path: `${PERSIST_DIR}/v3` },
  remoteBindings: false,
});
const image = readFileSync('public/resume-paper-grain.png');
const { results } = await env.DB.prepare('SELECT storage_key FROM media').all();
for (const { storage_key: key } of results) {
  await env.MEDIA.put(key, image, { httpMetadata: { contentType: 'image/png' } });
}
await dispose();
