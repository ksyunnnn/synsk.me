import { describe, expect, it } from 'vitest';

import { observeDeploy, readDeployState } from '../../scripts/lib/observe-deploy.mjs';

/**
 * 本番と GitHub の代わりに、時刻ごとの状態を返す時計つきの作り物で手順を回す。
 * 時刻は秒で書く。
 */
type Scenario = {
  /** 前の push のデプロイが終わる時刻。検査がなければ省く */
  previousDoneAt?: number;
  /** このコミットのデプロイが終わる時刻。検査が付かなければ省く */
  ownDoneAt?: number;
  /** 本番の版の移り変わり。`null` は取れない状態 */
  versions: { from: number; page: { bytes: number; buildId: string } | null }[];
  /** GitHub への問い合わせが失敗し続ける時刻の終わり */
  githubDownUntil?: number;
  /** このコミットの検査を読めるようになる時刻 */
  ownReadableFrom?: number;
};

const run = async ({
  previousDoneAt,
  ownDoneAt,
  versions,
  githubDownUntil = 0,
  ownReadableFrom = 0,
}: Scenario) => {
  let time = 0;
  const measuredAt: number[] = [];
  const stateOf = (doneAt: number) => ({
    done: time >= doneAt,
    completedAt: time >= doneAt ? doneAt * 1000 : null,
  });
  const askGithub = <T>(answer: () => T) => {
    if (time < githubDownUntil) throw new Error('503');
    return answer();
  };
  const result = await observeDeploy({
    readPrevious: async () =>
      askGithub(() => [previousDoneAt === undefined ? null : stateOf(previousDoneAt)]),
    readOwn: async () =>
      askGithub(() =>
        ownDoneAt === undefined || time < ownReadableFrom ? null : stateOf(ownDoneAt),
      ),
    measure: async () => {
      measuredAt.push(time);
      return versions.findLast(({ from }) => time >= from)?.page ?? null;
    },
    sleep: async (ms) => {
      time += ms / 1000;
    },
    now: () => time * 1000,
  });
  return { result, measuredAt, endedAt: time };
};

const OLD = { bytes: 30_000, buildId: 'old' };
const NEW = { bytes: 31_000, buildId: 'new' };
const MEASURED = { ok: true, sizes: { before: 30_000, after: 31_000 } };

describe('observeDeploy', () => {
  it('デプロイの前後を、本番から 1 回ずつ取って量る', async () => {
    const { result, measuredAt } = await run({
      previousDoneAt: 0,
      ownDoneAt: 80,
      versions: [
        { from: 0, page: OLD },
        { from: 60, page: NEW },
      ],
    });
    expect(result).toEqual(MEASURED);
    expect(measuredAt).toEqual([0, 90]);
  });

  it('前の push のデプロイが残っていれば、終わってから直前を量る', async () => {
    const { result, measuredAt } = await run({
      previousDoneAt: 40,
      ownDoneAt: 120,
      versions: [
        { from: 0, page: { bytes: 10_000, buildId: 'older' } },
        { from: 25, page: OLD },
        { from: 100, page: NEW },
      ],
    });
    expect(result).toEqual(MEASURED);
    expect(measuredAt[0]).toBe(45);
  });

  it('直前を量る前に新しい版が出ていたら、量れなかったとする', async () => {
    const { result } = await run({ ownDoneAt: 20, versions: [{ from: 0, page: NEW }] });
    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('版が同じ') });
  });

  it('新しい版が伝わる途中なら、間を空けて取り直す', async () => {
    const { result, measuredAt } = await run({
      ownDoneAt: 75,
      versions: [
        { from: 0, page: OLD },
        { from: 80, page: NEW },
      ],
    });
    expect(result).toEqual(MEASURED);
    expect(measuredAt).toEqual([0, 75, 85]);
  });

  it('デプロイの終わりから 45 秒を過ぎて量った値は、量れなかったとする', async () => {
    const { result } = await run({
      ownDoneAt: 61,
      versions: [
        { from: 0, page: OLD },
        { from: 50, page: NEW },
      ],
      ownReadableFrom: 110,
    });
    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('次のデプロイ') });
  });

  it.each([
    ['直前', [{ from: 0, page: null }], '直前に'],
    [
      '直後',
      [
        { from: 0, page: OLD },
        { from: 50, page: null },
      ],
      '直後に',
    ],
  ])(
    '%sに本番から取れなければ、3 回で止めて量れなかったとする',
    async (_label, versions, reason) => {
      const { result, measuredAt } = await run({ ownDoneAt: 75, versions });
      expect(result).toMatchObject({ ok: false, reason: expect.stringContaining(reason) });
      expect(measuredAt.length).toBeLessThanOrEqual(4);
    },
  );

  it('GitHub への問い合わせが一時的に失敗しても、待って続ける', async () => {
    const { result } = await run({
      githubDownUntil: 20,
      ownDoneAt: 90,
      versions: [
        { from: 0, page: OLD },
        { from: 70, page: NEW },
      ],
    });
    expect(result).toEqual(MEASURED);
  });

  it('デプロイが終わらなければ、10 分で止めて量れなかったとする', async () => {
    const { result, endedAt } = await run({ versions: [{ from: 0, page: OLD }] });
    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('時間内に') });
    expect(endedAt).toBeLessThanOrEqual(600);
  });
});

describe('readDeployState', () => {
  const build = (status: string, completed_at: string | null) => ({
    name: 'Workers Builds: synsk-me',
    status,
    completed_at,
  });
  const ci = { name: 'ci', status: 'in_progress', completed_at: null };

  it('Workers Builds の検査だけを見る', () => {
    expect(readDeployState([ci, build('completed', '2026-12-28T06:39:50Z')])).toEqual({
      done: true,
      completedAt: Date.parse('2026-12-28T06:39:50Z'),
    });
    expect(readDeployState([build('in_progress', null)])).toEqual({
      done: false,
      completedAt: null,
    });
  });

  it('検査がまだなければ null を返す', () => {
    expect(readDeployState([ci])).toBeNull();
  });
});
