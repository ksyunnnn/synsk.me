#!/usr/bin/env node
// Lighthouse CI の結果を lighthouse.json に、PR のコメントの本文を lighthouse.md に書く。
// main の値は lighthouse-main/lighthouse.json から読む（.github/workflows/lighthouse.yml）。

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
  // 3 回のうち、Lighthouse CI が代表に選んだ回
  const run = readJson('.lighthouseci/report/manifest.json').find((r) => r.isRepresentativeRun);
  return { sha: HEAD_SHA, values: readValues(readJson(run.jsonPath)) };
});
const main = attempt('main の値がない', () => readJson('lighthouse-main/lighthouse.json'));

if (current) writeFileSync('lighthouse.json', `${JSON.stringify(current)}\n`);
const comment = buildComment({ current, main, runUrl: RUN_URL });
writeFileSync('lighthouse.md', `${comment}\n`);
console.log(comment);
