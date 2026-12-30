import { describe, expect, it } from 'vitest';

import { buildComment, readValues } from '../../scripts/lib/lighthouse.mjs';

const RUN_URL = 'https://github.com/ksyunnnn/synsk.me/actions/runs/1';

const report = () => ({
  categories: {
    performance: { score: 0.724 as number | null },
    accessibility: { score: 1 },
    'best-practices': { score: 1 },
    seo: { score: 0 },
  },
  audits: {
    'largest-contentful-paint': { numericValue: 6026.6 },
    'first-contentful-paint': { numericValue: 2451.2 },
    'total-blocking-time': { numericValue: 0 },
    'cumulative-layout-shift': { numericValue: 0.01234 },
    'network-requests': {
      details: {
        items: [
          { resourceType: 'Document', resourceSize: 312_109, transferSize: 29_233 },
          { resourceType: 'Script', resourceSize: 500_000, transferSize: 150_000 },
          { resourceType: 'Script', resourceSize: 200_000, transferSize: 75_245 },
          { resourceType: 'Image', resourceSize: 119_219, transferSize: 119_400 },
        ],
      },
    },
  },
});

const VALUES = readValues(report());
const current = { sha: 'b'.repeat(40), values: VALUES };
const main = { sha: 'a'.repeat(40), values: VALUES };

describe('readValues', () => {
  it('点数を 100 点満点に、大きさを種類ごとの KB にする。0 は値として残す', () => {
    expect(VALUES).toEqual({
      Performance: 72,
      Accessibility: 100,
      'Best Practices': 100,
      SEO: 0,
      LCP: 6027,
      FCP: 2451,
      TBT: 0,
      CLS: 0.012,
      'HTML（圧縮前）': 312.1,
      'JS（圧縮後）': 225.2,
    });
  });

  it('点数を出せなかった報告書は投げる', () => {
    const broken = report();
    broken.categories.performance.score = null;
    expect(() => readValues(broken)).toThrow('Performance の値がない');
  });

  it('JS を 1 つも読み込んでいない報告書は投げる', () => {
    const broken = report();
    broken.audits['network-requests'].details.items.splice(1, 2);
    expect(() => readValues(broken)).toThrow('JS（圧縮後） の値がない');
  });
});

describe('buildComment', () => {
  it('main との差を符号つきで出し、比べたコミットと測った回を示す', () => {
    const body = buildComment({
      current: {
        ...current,
        values: { ...VALUES, Performance: 70, LCP: 7027, CLS: 0.1, 'HTML（圧縮前）': 340.3 },
      },
      main,
      runUrl: RUN_URL,
    });
    expect(body).toContain('| | main（aaaaaaaa） | この PR（bbbbbbbb） | 差 |');
    expect(body).toContain('| Performance | 72 | 70 | -2 |');
    expect(body).toContain('| Accessibility | 100 | 100 | 0 |');
    expect(body).toContain('| LCP | 6,027 ms | 7,027 ms | +1,000 ms |');
    expect(body).toContain('| CLS | 0.012 | 0.1 | +0.088 |');
    expect(body).toContain('| HTML（圧縮前） | 312.1 KB | 340.3 KB | +28.2 KB |');
    expect(body).toContain(RUN_URL);
  });

  it('main の値がなければ、この PR の値だけを出す', () => {
    const body = buildComment({ current, main: null, runUrl: RUN_URL });
    expect(body).toContain('| LCP | — | 6,027 ms | — |');
    expect(body).toContain('main の値は、まだ保存されていないか、取れなかった。');
  });

  it('main の値に行が足りなければ、その行だけ差を出さない', () => {
    const rest = Object.fromEntries(Object.entries(VALUES).filter(([label]) => label !== 'LCP'));
    const body = buildComment({ current, main: { ...main, values: rest }, runUrl: RUN_URL });
    expect(body).toContain('| LCP | — | 6,027 ms | — |');
    expect(body).toContain('| FCP | 2,451 ms | 2,451 ms | 0 ms |');
  });

  it('測れなければ、表を出さずにそう書く', () => {
    const body = buildComment({ current: null, main, runUrl: RUN_URL });
    expect(body).toContain('測れなかった');
    expect(body).toContain(RUN_URL);
    expect(body).not.toContain('|');
  });
});
