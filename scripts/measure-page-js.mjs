#!/usr/bin/env node
// ビルド済みの dist/ を起動し、トップページ（/）が読み込む JS の gzip 後の大きさを量る。
//
// 使い方: node scripts/measure-page-js.mjs <結果を書く JSON のパス>
//
// D1 はこの計測だけの一時的なもので、行を持たない。E2E の D1（.wrangler/e2e）と手元の D1 に触れない。
// 量れなければ結果を書かずに失敗で終わる。

import { writeFile } from 'node:fs/promises';
import { createTestHarness } from 'wrangler';
import { extractChunkPaths, gzipBytes } from './lib/verify-deploy.mjs';

const output = process.argv[2];
if (!output) throw new Error('結果を書く JSON のパスを渡す');

const server = createTestHarness({ workers: [{ configPath: './dist/server/wrangler.json' }] });

const fetchText = async (path) => {
  const response = await server.fetch(path);
  const text = await response.text();
  if (response.status !== 200) throw new Error(`${path} が ${response.status} を返した`);
  return text;
};

try {
  await server.listen();
  await server.getWorker().applyD1Migrations('DB');

  const paths = extractChunkPaths(await fetchText('/'));
  if (paths.length === 0) throw new Error('/ の HTML が JS を参照していない');

  let bytes = 0;
  for (const path of paths) bytes += gzipBytes(await fetchText(path));

  await writeFile(output, `${JSON.stringify({ bytes, chunks: paths.length })}\n`);
  console.log(`JS ${paths.length} ファイルで ${bytes} バイト（gzip）`);
} finally {
  await server.close();
}
