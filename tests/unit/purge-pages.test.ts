import { afterEach, describe, expect, it, vi } from 'vitest';
import { changesPages, purgePages } from '../../worker/purge-pages';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('changesPages', () => {
  it.each(['/dash', '/dash/notes/new'])('%s への POST の後は消す', (path) => {
    expect(changesPages(new Request(`https://synsk.me${path}`, { method: 'POST' }))).toBe(true);
  });

  it.each([
    ['GET', '/dash'],
    ['POST', '/contact'],
    ['POST', '/dashboard'],
    ['GET', '/'],
  ])('%s %s の後は消さない', (method, path) => {
    expect(changesPages(new Request(`https://synsk.me${path}`, { method }))).toBe(false);
  });
});

describe('purgePages', () => {
  const FAILED = { success: false, errors: [{ code: 1, message: '作り物' }] };
  const SUCCEEDED = { success: true, errors: [] };

  /** 消してから、応答の後に続ける処理が終わるまで待つ */
  const run = async (purge?: () => Promise<unknown>) => {
    vi.useFakeTimers();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const waiting: Promise<unknown>[] = [];
    await purgePages({
      waitUntil: (promise) => waiting.push(promise),
      ...(purge && { exports: { VinextCachedResponse: () => ({ purge: purge as never }) } }),
    });
    await vi.runAllTimersAsync();
    await Promise.all(waiting);
    return { log };
  };

  it('ページの写しをすべて消す', async () => {
    const purge = vi.fn().mockResolvedValue(SUCCEEDED);
    const { log } = await run(purge);
    expect(purge).toHaveBeenCalledExactlyOnceWith({ purgeEverything: true });
    expect(log).not.toHaveBeenCalled();
  });

  it('上限を超えて消せなければ、1 回だけやり直す', async () => {
    const purge = vi.fn().mockResolvedValueOnce(FAILED).mockResolvedValue(SUCCEEDED);
    const { log } = await run(purge);
    expect(purge).toHaveBeenCalledTimes(2);
    expect(log).not.toHaveBeenCalled();
  });

  it.each([
    ['失敗を返す', async () => FAILED],
    ['投げる', () => Promise.reject(new Error('作り物'))],
  ])('やり直しても%sときは、投げずに記録に残す', async (_name, purge) => {
    const { log } = await run(purge);
    expect(log).toHaveBeenCalledOnce();
  });

  it('写しを持つ入口が無ければ、記録に残す', async () => {
    vi.useFakeTimers();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const waiting: Promise<unknown>[] = [];
    await purgePages({ waitUntil: (promise) => waiting.push(promise), exports: {} });
    await vi.runAllTimersAsync();
    await Promise.all(waiting);
    expect(log).toHaveBeenCalledOnce();
  });

  it('キャッシュの無い環境では何もしない', async () => {
    const { log } = await run();
    expect(log).not.toHaveBeenCalled();
  });
});
