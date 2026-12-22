import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import { WORKER_ORIGIN } from './author';

/**
 * テスト用の D1 に、動いている `wrangler dev` を通して SQL を流す。画面から決められない値を作るのに
 * 使う。
 *
 * `wrangler d1 execute` は使わない。別のプロセスが同じ SQLite のファイルに書くと、サイトの書き込みと
 * 重なったときに、どちらかが `SQLITE_BUSY` で失敗する（issue #483）。`wrangler dev` の Local Explorer の
 * API は、サイトと同じプロセスで書く
 * （https://developers.cloudflare.com/workers/development-testing/local-explorer/）。手元の D1 にだけ届く
 */
export const executeOnLocalD1 = async (sql: string, params: string[] = []) => {
  const config = JSON.parse(await readFile('dist/server/wrangler.json', 'utf8')) as {
    d1_databases: { database_id: string }[];
  };
  const id = config.d1_databases[0]?.database_id;
  const res = await fetch(`${WORKER_ORIGIN}/cdn-cgi/local/explorer/api/d1/database/${id}/raw`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sql, params }),
  });
  expect(res.ok, `D1 に書けなかった: ${res.status} ${await res.text()}`).toBe(true);
};
