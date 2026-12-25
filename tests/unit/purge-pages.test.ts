import { afterEach, describe, expect, it, vi } from 'vitest';
import { changesPages, purgePages } from '../../worker/purge-pages';

const contextWith = (purge: () => Promise<unknown>) => ({
  exports: { VinextCachedResponse: () => ({ purge }) },
});

afterEach(() => {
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
  it('ページの写しをすべて消す', async () => {
    const purge = vi.fn().mockResolvedValue({ success: true, errors: [] });
    await purgePages(contextWith(purge));
    expect(purge).toHaveBeenCalledExactlyOnceWith({ purgeEverything: true });
  });

  it('上限を超えて消せなくても投げず、記録に残す', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await purgePages(
      contextWith(async () => ({ success: false, errors: [{ code: 1, message: '作り物' }] })),
    );
    expect(log).toHaveBeenCalledOnce();
  });

  it('消す処理が投げても投げず、記録に残す', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await purgePages(contextWith(() => Promise.reject(new Error('作り物'))));
    expect(log).toHaveBeenCalledOnce();
  });

  it('キャッシュの無い環境では何もしない', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await purgePages({});
    expect(log).not.toHaveBeenCalled();
  });
});
