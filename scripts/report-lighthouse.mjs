#!/usr/bin/env node
// Lighthouse CI の結果を lighthouse.json に、PR のコメントの本文を lighthouse.md に書く。
// 土台のコミットの値は lighthouse-base/lighthouse.json から読む（.github/workflows/lighthouse.yml）。

import { readFileSync, writeFileSync } from 'node:fs';
import { buildComment, readValues } from './lib/lighthouse.mjs';

const { HEAD_SHA, RUN_URL } = process.env;

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** 読めなければ、理由をログに出して `null` を返す。 */
const attempt = (label, read) => {
  try {
    return read();
  } catch (error) {
    console.log(`${label}: ${error.message}`);
    return null;
  }
};

const current = attempt('測れなかった', () => {
  // 画面ごとに 3 回測ったうち、Lighthouse CI が代表に選んだ回
  const runs = readJson('.lighthouseci/report/manifest.json').filter((r) => r.isRepresentativeRun);
  const pages = runs.map((r) => [new URL(r.url).pathname, readValues(readJson(r.jsonPath))]);
  return { sha: HEAD_SHA, pages: Object.fromEntries(pages) };
});
const base = attempt('土台の値がない', () => readJson('lighthouse-base/lighthouse.json'));

if (current) writeFileSync('lighthouse.json', `${JSON.stringify(current)}\n`);
const comment = buildComment({ current, base, runUrl: RUN_URL });
writeFileSync('lighthouse.md', `${comment}\n`);
console.log(comment);
