#!/usr/bin/env node
// トップページの JS の大きさと、main との差を PR にコメントする（.github/workflows/ci.yml）。
//
// 計測の結果は scripts/measure-page-js.mjs が作り、CI の成果物として保存されている。
// 失敗しても 0 で終わる。計測と投稿の失敗で CI を失敗にしないため。

import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { downloadArtifact, findComment, putComment, read } from './lib/github.mjs';
import {
  JS_COMMENT_MARKER,
  buildJsComment,
  parseJsSize,
  pickMainArtifacts,
} from './lib/page-size.mjs';

const MAIN_ARTIFACT = 'page-size-js-main';
const { PULL_NUMBER, HEAD_SHA, RUN_URL, GITHUB_RUN_ID } = process.env;

/** 保存した計測の結果を読む。取れなければ `null`。 */
const loadSize = (runId, name) => {
  try {
    const directory = mkdtempSync(join(tmpdir(), 'page-size-'));
    downloadArtifact(runId, name, directory);
    return parseJsSize(readFileSync(join(directory, 'page-size-js.json'), 'utf8'));
  } catch (error) {
    console.log(`${name}（${runId}）を取れなかった: ${error.message}`);
    return null;
  }
};

const loadMain = () => {
  try {
    const { artifacts } = read(`actions/artifacts?name=${MAIN_ARTIFACT}&per_page=100`);
    const [latest] = pickMainArtifacts(artifacts);
    if (!latest) return null;
    const size = loadSize(latest.workflow_run.id, MAIN_ARTIFACT);
    return size && { size, sha: latest.workflow_run.head_sha };
  } catch (error) {
    console.log(`main の値を探せなかった: ${error.message}`);
    return null;
  }
};

try {
  const body = buildJsComment({
    current: loadSize(GITHUB_RUN_ID, 'page-size-js'),
    currentSha: HEAD_SHA,
    main: loadMain(),
    runUrl: RUN_URL,
  });
  console.log(body);
  putComment(PULL_NUMBER, findComment(PULL_NUMBER, JS_COMMENT_MARKER), body);
} catch (error) {
  console.log(`::warning::PR にコメントできなかった: ${error.message}`);
}
