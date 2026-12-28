/**
 * GitHub Actions の中から、`gh` で GitHub を読み書きする。`GH_TOKEN` と `GITHUB_REPOSITORY` を使う。
 *
 * 値は引数の配列と標準入力で渡し、shell を通さない。
 */

import { execFileSync } from 'node:child_process';

/** `github.token` で投稿したときの投稿者。人が書いたコメントを書き換えないために見る。 */
const BOT_LOGIN = 'github-actions[bot]';

/**
 * @param {string[]} args
 * @param {string} [input]
 */
const gh = (args, input) =>
  execFileSync('gh', args, { encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024 });

/** @param {string} path */
const repoPath = (path) => `repos/${process.env.GITHUB_REPOSITORY}/${path}`;

/** @param {string} path */
export const read = (path) => JSON.parse(gh(['api', repoPath(path)]));

/**
 * 配列を返す API の全ページを読む。
 *
 * @param {string} path
 */
export const readAll = (path) =>
  JSON.parse(gh(['api', '--paginate', '--slurp', repoPath(path)])).flat();

/**
 * @param {'POST' | 'PATCH'} method
 * @param {string} path
 * @param {object} body
 */
export const write = (method, path, body) =>
  JSON.parse(gh(['api', '--method', method, repoPath(path), '--input', '-'], JSON.stringify(body)));

/**
 * 成果物を `directory` に取り出す。
 *
 * @param {number | string} runId
 * @param {string} name
 * @param {string} directory
 */
export const downloadArtifact = (runId, name, directory) => {
  const repository = String(process.env.GITHUB_REPOSITORY);
  gh(['run', 'download', String(runId), '-R', repository, '-n', name, '-D', directory]);
};

/**
 * PR のコメントのうち、`marker` で始まる自分のコメントを返す。
 *
 * @param {number | string} pullNumber
 * @param {string} marker
 * @returns {{ id: number } | undefined}
 */
export const findComment = (pullNumber, marker) =>
  readAll(`issues/${pullNumber}/comments?per_page=100`).find(
    (/** @type {{ body?: string, user: { login: string } | null }} */ { body, user }) =>
      user?.login === BOT_LOGIN && body?.startsWith(marker),
  );

/**
 * `existing` があれば書き換え、なければ足す。
 *
 * @param {number | string} pullNumber
 * @param {{ id: number } | undefined} existing
 * @param {string} body
 */
export const putComment = (pullNumber, existing, body) =>
  existing
    ? write('PATCH', `issues/comments/${existing.id}`, { body })
    : write('POST', `issues/${pullNumber}/comments`, { body });
