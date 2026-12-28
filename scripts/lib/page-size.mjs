/**
 * トップページの大きさの変化を知らせるための、通信をしない関数。
 *
 * 値はすべて gzip 後のバイト数。量れなかった値は `null` で表し、文では「量れなかった」と書く。
 */

/** HTML の増加がこの割合を超えたら issue で知らせる。0.1 は +10%。 */
export const NOTIFY_INCREASE_RATIO = 0.1;

/** 知らせる issue に付けるラベル。開いた issue を探すのにも使う。 */
export const PAGE_SIZE_LABEL = 'page size';

/** 書き換えるコメントを見分ける目印。GitHub の画面には出ない。 */
export const JS_COMMENT_MARKER = '<!-- page-size:js -->';
export const HTML_COMMENT_MARKER = '<!-- page-size:html -->';

const UNMEASURED = '量れなかった';
const NOTIFY_WIDTH = `+${NOTIFY_INCREASE_RATIO * 100}%`;

/**
 * @typedef {{ bytes: number, chunks: number }} JsSize
 * @typedef {{ before: number, after: number }} HtmlSizes
 * @typedef {{ ok: true, sizes: HtmlSizes } | { ok: false, reason: string }} HtmlResult
 * @typedef {{ kind: 'none' } | { kind: 'failed' } | { kind: 'notified', url: string }} IssueResult
 */

/**
 * 幅ちょうどは超えたとみなさない。
 *
 * @param {HtmlSizes} sizes
 * @returns {boolean}
 */
export function exceedsNotifyWidth({ before, after }) {
  return after - before > before * NOTIFY_INCREASE_RATIO;
}

/** @param {number} value */
const formatBytes = (value) => `${value.toLocaleString('en-US')} バイト`;

/**
 * @param {number} before
 * @param {number} after
 * @returns {string}
 */
export function formatDiff(before, after) {
  const diff = after - before;
  if (diff === 0) return '変化なし';
  const sign = diff > 0 ? '+' : '-';
  const percent = ((Math.abs(diff) / before) * 100).toFixed(1);
  return `${sign}${formatBytes(Math.abs(diff))}（${sign}${percent}%）`;
}

/** @param {JsSize | null} size */
const formatJs = (size) =>
  size ? `${formatBytes(size.bytes)}（${size.chunks} ファイル）` : UNMEASURED;

/**
 * 保存した計測の結果を読む。形が違えば、量れなかったものとして `null` を返す。
 *
 * @param {string} text
 * @returns {JsSize | null}
 */
export function parseJsSize(text) {
  try {
    const { bytes, chunks } = JSON.parse(text);
    const valid = [bytes, chunks].every((value) => Number.isSafeInteger(value) && value > 0);
    return valid ? { bytes, chunks } : null;
  } catch {
    return null;
  }
}

/**
 * main の回が保存した計測の結果を、新しい順に返す。
 *
 * 同じ名前の成果物は PR の回も作れるため、このリポジトリの main の回のものだけを選ぶ。fork の
 * ブランチの名前も main になりうるので、リポジトリの ID も見る。
 *
 * @template {{ expired: boolean, created_at: string, workflow_run: { head_branch: string, head_repository_id: number, repository_id: number } | null }} T
 * @param {T[]} artifacts
 * @returns {T[]}
 */
export function pickMainArtifacts(artifacts) {
  return artifacts
    .filter(
      ({ expired, workflow_run: run }) =>
        !expired && run?.head_branch === 'main' && run.head_repository_id === run.repository_id,
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/**
 * @param {{ current: JsSize | null, currentSha: string, main: { size: JsSize, sha: string } | null, runUrl: string }} input
 * @returns {string}
 */
export function buildJsComment({ current, currentSha, main, runUrl }) {
  const diff = current && main ? formatDiff(main.size.bytes, current.bytes) : '出せない';
  return [
    JS_COMMENT_MARKER,
    '### トップページ（`/`）が読み込む JS の大きさ（gzip 後）',
    '',
    '| | 大きさ | コミット |',
    '|---|---|---|',
    `| main | ${main ? `${formatJs(main.size)} | ${main.sha}` : `${UNMEASURED}（保存した値を取れない） | —`} |`,
    `| この PR | ${formatJs(current)} | ${currentSha} |`,
    `| 差 | ${diff} | |`,
    '',
    `main の値は、main の CI が最後に保存できたもの。[計測した CI の回](${runUrl})`,
  ].join('\n');
}

/** @param {HtmlResult} result */
const htmlTable = (result) => [
  '| | 大きさ |',
  '|---|---|',
  `| デプロイの直前 | ${result.ok ? formatBytes(result.sizes.before) : UNMEASURED} |`,
  `| デプロイの直後 | ${result.ok ? formatBytes(result.sizes.after) : UNMEASURED} |`,
  `| 差 | ${result.ok ? formatDiff(result.sizes.before, result.sizes.after) : '出せない'} |`,
];

/**
 * @param {{ result: HtmlResult, sha: string, issue: IssueResult, runUrl: string }} input
 * @returns {string}
 */
export function buildHtmlComment({ result, sha, issue, runUrl }) {
  const exceeded = `知らせる幅（${NOTIFY_WIDTH}）を超えた`;
  return [
    HTML_COMMENT_MARKER,
    '### 本番のトップページ（`/`）の HTML の大きさ（gzip 後）',
    '',
    ...htmlTable(result),
    '',
    ...(result.ok ? [] : [`量れなかった理由: ${result.reason}`, '']),
    ...(issue.kind === 'notified' ? [`${exceeded}ため、issue に残した: ${issue.url}`, ''] : []),
    ...(issue.kind === 'failed' ? [`${exceeded}が、issue に残せなかった。`, ''] : []),
    `デプロイしたコミットは ${sha}。[計測した回](${runUrl})`,
  ].join('\n');
}

/**
 * `page size` の issue の本文と、開いた issue に足すコメントに使う。
 *
 * @param {{ sizes: HtmlSizes, sha: string, pullNumber: number | null, runUrl: string }} input
 * @returns {string}
 */
export function buildIssueBody({ sizes, sha, pullNumber, runUrl }) {
  return [
    `本番のトップページ（\`/\`）の HTML（gzip 後）が、1 回のデプロイで ${NOTIFY_WIDTH} を超えて増えた。`,
    '',
    ...htmlTable({ ok: true, sizes }),
    '',
    `- デプロイしたコミット: ${sha}`,
    ...(pullNumber === null ? [] : [`- マージした PR: #${pullNumber}`]),
    `- [計測した回](${runUrl})`,
  ].join('\n');
}

/**
 * 増加が知らせる幅を超えたら、issue に残す。開いた issue があればコメントを足し、なければ作る。
 *
 * 開いた issue を調べられなかったときは作らない。開いた issue を 1 件までに保てないため。
 *
 * @param {{ listOpenIssues: () => { number: number }[], createIssue: (body: string) => string, commentOnIssue: (number: number, body: string) => string }} github 作る関数とコメントを足す関数は、できた投稿の URL を返す
 * @param {HtmlResult} result
 * @param {string} body
 * @returns {IssueResult}
 */
export function notifyIssue(github, result, body) {
  if (!result.ok || !exceedsNotifyWidth(result.sizes)) return { kind: 'none' };
  try {
    const [open] = github.listOpenIssues();
    const url = open ? github.commentOnIssue(open.number, body) : github.createIssue(body);
    return { kind: 'notified', url };
  } catch {
    return { kind: 'failed' };
  }
}
