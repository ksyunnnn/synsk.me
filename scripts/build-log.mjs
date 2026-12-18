#!/usr/bin/env node
// Workers Builds（Cloudflare）のビルドの結果とログを見る。読み取りだけで、設定は変えない。
//
// 使い方: npm run build:log -- <PR の番号 | ブランチ名 | コミット | ビルドの ID> [出す行数]
// 省くと、手元のコミットのビルドを見る。行数の既定は 60。
//
// GitHub の検査の表示は、取り消されたビルドも「失敗」にする。ここでは Cloudflare の
// 記録（success・fail・cancelled など）をそのまま出す。
//
// 要るもの: ログイン済みの `gh` と、`.env.local` の `CLOUDFLARE_BUILDS_API_TOKEN`。
// API: https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/

import { execFileSync } from 'node:child_process';

const REPO = 'ksyunnnn/synsk.me';
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const run = (command, args) => {
  try {
    return execFileSync(command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (error) {
    return fail(`${command} ${args.join(' ')} が失敗した: ${error.stderr || error.message}`);
  }
};
const github = (path) => JSON.parse(run('gh', ['api', `repos/${REPO}/${path}`]));

/** コミットに付いた Workers Builds の検査を、新しい順に返す。ビルドの ID とアカウントは、検査のリンクが持つ */
const buildsOf = (ref) => {
  const { check_runs: checks } = github(
    `commits/${encodeURIComponent(ref)}/check-runs?per_page=100`,
  );
  return checks
    .filter(({ name }) => name.startsWith('Workers Builds'))
    .sort((a, b) => (b.started_at ?? '').localeCompare(a.started_at ?? ''))
    .flatMap(({ details_url: url }) => {
      const match = /dash\.cloudflare\.com\/([0-9a-f]{32})\/.*\/builds\/([0-9a-f-]{36})/.exec(
        url ?? '',
      );
      return match ? [{ account: match[1], id: match[2] }] : [];
    });
};

const refOf = (target) => {
  if (target === undefined) return run('git', ['rev-parse', 'HEAD']);
  // マージしてブランチが消えた PR でも、最後のコミットから辿れる
  return /^#?\d{1,6}$/.test(target) ? github(`pulls/${target.replace('#', '')}`).head.sha : target;
};

const [target, count = '60'] = process.argv.slice(2);
const tail = Number(count);
if (!Number.isInteger(tail) || tail < 1) fail(`行数は 1 以上の整数で渡す: ${count}`);

try {
  process.loadEnvFile('.env.local');
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}
const token = process.env.CLOUDFLARE_BUILDS_API_TOKEN;
if (!token) {
  fail(
    '`.env.local` に CLOUDFLARE_BUILDS_API_TOKEN が無い。`.env.local` のあるワークスペースで実行するか、.env.example を見て入れる',
  );
}

const ref = UUID.test(target ?? '') ? 'main' : refOf(target);
const builds = buildsOf(ref);
if (builds.length === 0)
  fail(`${ref} に Workers Builds の検査が無い（まだ始まっていない可能性がある）`);
const { account } = builds[0];
const id = UUID.test(target ?? '') ? target : builds[0].id;

const cloudflare = async (path) => {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/builds/builds/${path}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.result) {
    fail(`Builds API が ${response.status} を返した: ${JSON.stringify(body?.errors ?? body)}`);
  }
  return body.result;
};

const build = await cloudflare(id);
const trigger = build.build_trigger_metadata ?? {};
console.log(`ビルド   ${id}`);
console.log(`結果     ${build.build_outcome ?? '（まだ出ていない）'}（状態: ${build.status}）`);
console.log(`対象     ${trigger.branch ?? '?'} ${trigger.commit_hash?.slice(0, 8) ?? ''}`);
console.log(`時刻     ${build.running_on ?? build.created_on} 〜 ${build.stopped_on ?? '実行中'}`);
if (id === builds[0].id && builds.length > 1) {
  console.log(
    `ほか     ${builds
      .slice(1)
      .map((other) => other.id)
      .join(' ')}`,
  );
}

const lines = [];
let cursor;
for (;;) {
  const page = await cloudflare(`${id}/logs${cursor ? `?cursor=${cursor}` : ''}`);
  // 1 行は [時刻, 文字] の組
  lines.push(...(page.lines ?? []).map(([, text]) => text));
  if (!page.truncated || !page.cursor || page.cursor === cursor) break;
  cursor = page.cursor;
}
console.log(`\nログ     全 ${lines.length} 行のうち、末尾の ${Math.min(tail, lines.length)} 行\n`);
console.log(lines.slice(-tail).join('\n'));
