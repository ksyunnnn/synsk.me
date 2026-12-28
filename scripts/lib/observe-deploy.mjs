/**
 * デプロイの直前と直後の HTML を量る手順。通信と時計は引数で受け取る。
 *
 * デプロイは Workers Builds が main への push で行い、この計測と並んで進む。そのため、量った値が
 * どの版のものかを次の 3 つで確かめ、確かめられなければ量れなかったものとして扱う。
 *
 * 1. 直前を量るのは、前の push のデプロイが終わってから
 * 2. 直後の版（`x-vinext-build-id`）が、直前の版と違う
 * 3. 直後を量り終えるのは、デプロイが終わってから `AFTER_WINDOW_MS` 以内。次の push の
 *    デプロイが本番に出る前に限る
 *
 * 1 と 3 は、Workers Builds のビルドが同時に 1 つだけ走ること（Workers Free の上限）を前提とする。
 * https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/
 */

/** GitHub へ問い合わせる間隔と、待つ時間の上限。 */
const POLL_MS = 15_000;
const DEADLINE_MS = 10 * 60_000;

/** 本番を取り直す間隔と、取る回数の上限。続けて取ると 503 が返ることがある（#538）。 */
const RETRY_MS = 10_000;
const ATTEMPTS = 3;

/** 次のビルドが始まってから本番に出るまでより短くする。ビルドからデプロイの検査の終わりまでは 75 秒前後。 */
const AFTER_WINDOW_MS = 45_000;

/**
 * @typedef {{ bytes: number, buildId: string }} HtmlSize
 * @typedef {{ done: boolean, completedAt: number | null }} DeployState
 */

/**
 * コミットに付いた Workers Builds の検査から、デプロイの状態を読む。
 *
 * @param {{ name: string, status: string, completed_at: string | null }[]} checkRuns
 * @returns {DeployState | null} 検査がまだなければ `null`
 */
export function readDeployState(checkRuns) {
  const builds = checkRuns.filter(({ name }) => name.startsWith('Workers Builds'));
  if (builds.length === 0) return null;
  if (builds.some(({ status }) => status !== 'completed'))
    return { done: false, completedAt: null };
  return {
    done: true,
    completedAt: Math.max(...builds.map((run) => Date.parse(run.completed_at ?? ''))),
  };
}

/**
 * @param {{
 *   readPrevious: () => Promise<(DeployState | null)[]>,
 *   readOwn: () => Promise<DeployState | null>,
 *   measure: () => Promise<HtmlSize | null>,
 *   sleep: (ms: number) => Promise<unknown>,
 *   now: () => number,
 * }} deps `readPrevious` は、前の push のデプロイの状態を返す。検査がない push は `null` にする
 * @returns {Promise<import('./page-size.mjs').HtmlResult>}
 */
export async function observeDeploy({ readPrevious, readOwn, measure, sleep, now }) {
  const deadline = now() + DEADLINE_MS;

  /**
   * GitHub への問い合わせの失敗は、まだ分からないものとして待つ。
   *
   * @template T
   * @param {() => Promise<T | null>} read
   * @returns {Promise<T | null>}
   */
  const waitFor = async (read) => {
    for (;;) {
      const value = await read().catch(() => null);
      if (value !== null) return value;
      if (now() + POLL_MS > deadline) return null;
      await sleep(POLL_MS);
    }
  };

  /**
   * @param {(size: HtmlSize) => boolean} accept
   * @returns {Promise<HtmlSize | null>} 受け入れる値がなければ、最後に取れた値
   */
  const measureUntil = async (accept) => {
    let last = null;
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      if (attempt > 1) await sleep(RETRY_MS);
      last = (await measure()) ?? last;
      if (last && accept(last)) break;
    }
    return last;
  };

  /**
   * @param {string} reason
   * @returns {import('./page-size.mjs').HtmlResult}
   */
  const failed = (reason) => ({ ok: false, reason });

  const previousDone = await waitFor(async () =>
    (await readPrevious()).every((state) => state === null || state.done) ? true : null,
  );
  if (!previousDone) return failed('前の push のデプロイの終わりを、時間内に確かめられなかった');

  const before = await measureUntil(() => true);
  if (!before) return failed('デプロイの直前に、本番から HTML を取れなかった');

  const own = await waitFor(async () => {
    const state = await readOwn();
    return state?.done ? state : null;
  });
  if (!own) return failed('デプロイの終わりを、時間内に確かめられなかった');

  const after = await measureUntil(({ buildId }) => buildId !== before.buildId);
  if (!after) return failed('デプロイの直後に、本番から HTML を取れなかった');
  if (after.buildId === before.buildId) {
    return failed(
      '計測の前後で本番の版が同じだった。直前を量る前に新しい版が本番に出たか、新しい版が本番に出ていない',
    );
  }
  const elapsed = now() - (own.completedAt ?? Number.NaN);
  if (!(elapsed <= AFTER_WINDOW_MS)) {
    return failed('デプロイの終わりから時間がたち、次のデプロイの版を量った可能性がある');
  }
  return { ok: true, sizes: { before: before.bytes, after: after.bytes } };
}
