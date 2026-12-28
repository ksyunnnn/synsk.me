#!/usr/bin/env node
// 本番のトップページの HTML を、デプロイの直前と直後に量って知らせる（.github/workflows/page-size-html.yml）。
//
// マージした PR にコメントし、増加が知らせる幅を超えたら `page size` の issue に残す。
// 失敗しても 0 で終わる。

import { execFileSync } from 'node:child_process';
import { findComment, putComment, read, readAll, write } from './lib/github.mjs';
import { observeDeploy, readDeployState } from './lib/observe-deploy.mjs';
import {
  HTML_COMMENT_MARKER,
  PAGE_SIZE_LABEL,
  buildHtmlComment,
  buildIssueBody,
  notifyIssue,
} from './lib/page-size.mjs';
import { BROWSER_HEADERS, bypassCacheUrl, cacheNonce, gzipBytes } from './lib/verify-deploy.mjs';

const BASE = 'https://synsk.me';
const { GITHUB_SHA: SHA, RUN_URL } = process.env;

/** `/` をエッジのキャッシュを迂回して取る。取れなければ `null`。 */
const measure = async () => {
  try {
    const response = await fetch(bypassCacheUrl(BASE, '/', cacheNonce()), {
      headers: BROWSER_HEADERS,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
    const html = await response.text();
    const buildId = response.headers.get('x-vinext-build-id');
    const isHtml = (response.headers.get('content-type') ?? '').startsWith('text/html');
    console.log(`GET / ${response.status} ${buildId} ${new Date().toISOString()}`);
    return response.status === 200 && isHtml && buildId
      ? { bytes: gzipBytes(html), buildId }
      : null;
  } catch (error) {
    console.log(`GET / を取れなかった: ${error.message}`);
    return null;
  }
};

const readDeploy = async (sha) =>
  readDeployState(read(`commits/${sha}/check-runs?per_page=100`).check_runs);

/** main に並ぶ、このコミットより前の 3 件。続けて push されたデプロイが残っていないかを見る。 */
const readPreviousShas = () =>
  execFileSync('git', ['log', '--first-parent', '--format=%H', '--skip=1', '-n', '3', SHA], {
    encoding: 'utf8',
  })
    .split('\n')
    .filter(Boolean);

/** このコミットを main に入れた PR の番号。直接の push なら `null`。 */
const findPullNumber = () => {
  try {
    const pulls = read(`commits/${SHA}/pulls`);
    return pulls.find((pull) => pull.merged_at && pull.merge_commit_sha === SHA)?.number ?? null;
  } catch (error) {
    console.log(`::warning::マージした PR を探せなかった: ${error.message}`);
    return null;
  }
};

const issues = {
  listOpenIssues: () =>
    readAll(`issues?state=open&labels=${encodeURIComponent(PAGE_SIZE_LABEL)}&per_page=100`).filter(
      (issue) => !issue.pull_request,
    ),
  createIssue: (body) =>
    write('POST', 'issues', {
      title: '本番のトップページの HTML が、知らせる幅を超えて増えた',
      body,
      labels: [PAGE_SIZE_LABEL],
    }).html_url,
  commentOnIssue: (number, body) => write('POST', `issues/${number}/comments`, { body }).html_url,
};

try {
  const previousShas = readPreviousShas();
  const result = await observeDeploy({
    readPrevious: () => Promise.all(previousShas.map(readDeploy)),
    readOwn: () => readDeploy(SHA),
    measure,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    now: Date.now,
  });
  const pullNumber = findPullNumber();
  const issue = notifyIssue(
    issues,
    result,
    result.ok ? buildIssueBody({ sizes: result.sizes, sha: SHA, pullNumber, runUrl: RUN_URL }) : '',
  );
  const body = buildHtmlComment({ result, sha: SHA, issue, runUrl: RUN_URL });
  console.log(body);

  if (pullNumber === null) {
    console.log('マージした PR がないため、コメントしない');
  } else {
    const existing = findComment(pullNumber, HTML_COMMENT_MARKER);
    // 回をやり直すと、デプロイは終わっていて量れない。先に量れた値を消さない
    if (result.ok || !existing) putComment(pullNumber, existing, body);
  }
} catch (error) {
  console.log(`::warning::HTML の大きさを知らせられなかった: ${error.message}`);
}
