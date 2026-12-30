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
const current = { sha: 'b'.repeat(40), pages: { '/': VALUES } };
const base = { sha: 'a'.repeat(40), pages: { '/': VALUES } };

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
  /** 折りたたみの前（開かずに見える所）と、中 */
  const build = (
    pages: Record<string, Record<string, number>>,
    from: typeof base | null = base,
  ) => {
    const body = buildComment({ current: { ...current, pages }, base: from, runUrl: RUN_URL });
    const [visible = '', folded = ''] = body.split('<details>');
    return { visible, folded };
  };

  it('変わった値を先頭と表に出し、比べたコミットと測った回を折りたたみに示す', () => {
    const { visible, folded } = build({
      '/': { ...VALUES, SEO: 90, LCP: 7027, 'HTML（圧縮前）': 340.3 },
    });
    expect(visible).toContain('**変化あり**');
    expect(visible).toContain('- **トップ**: HTML（圧縮前） +28.2 KB、LCP +1,000 ms、SEO +90');
    expect(visible).toContain(
      '| トップ | 340.3 KB (**+28.2 KB**) | 225.2 KB | 7,027 ms (**+1,000 ms**) |',
    );
    expect(folded).toContain('| SEO | 90 (+90) |');
    expect(folded).toContain('aaaaaaaa → bbbbbbbb');
    expect(folded).toContain(RUN_URL);
  });

  it('揺れの範囲の差と、判定しない値の差は、折りたたみにだけ出す', () => {
    const { visible, folded } = build({
      '/': { ...VALUES, Performance: 60, LCP: 5500, CLS: 0.1, 'HTML（圧縮前）': 311.2 },
    });
    expect(visible).toContain('**変化なし**');
    expect(visible).toContain('| トップ | 311.2 KB | 225.2 KB | 5,500 ms |');
    expect(folded).toContain('| Performance | 60 (-12) |');
    expect(folded).toContain('| LCP | 5,500 ms (-527 ms) |');
    expect(folded).toContain('| CLS | 0.1 (+0.088) |');
    expect(folded).toContain('| HTML（圧縮前） | 311.2 KB (-0.9 KB) |');
  });

  it('土台の値がなければ、変化なしと書かず、この PR の値だけを出す', () => {
    const { visible } = build({ '/': VALUES }, null);
    expect(visible).toContain('**比べられない**');
    expect(visible).not.toContain('変化なし');
    expect(visible).toContain('| トップ | 312.1 KB | 225.2 KB | 6,027 ms |');
  });

  it('画面ごとに 1 行を出し、土台にない画面を示す', () => {
    const { visible } = build({ '/': VALUES, '/notes/a': VALUES, '/other': VALUES });
    expect(visible).toContain('**変化なし**');
    expect(visible).toContain('土台を測った結果がない画面: note の詳細、/other');
    expect(visible).toContain('| note の詳細 | 312.1 KB |');
  });

  it('土台の値に行が足りなければ、その行だけ差を出さない', () => {
    const rest = Object.fromEntries(Object.entries(VALUES).filter(([label]) => label !== 'LCP'));
    const { folded } = build(
      { '/': { ...VALUES, FCP: 2551 } },
      { ...base, pages: { '/': rest } as never },
    );
    expect(folded).toContain('| LCP | 6,027 ms |');
    expect(folded).toContain('| FCP | 2,551 ms (+100 ms) |');
  });

  it('測れなければ、表を出さずにそう書く', () => {
    const body = buildComment({ current: null, base, runUrl: RUN_URL });
    expect(body).toContain('測れなかった');
    expect(body).toContain(RUN_URL);
    expect(body).not.toContain('|');
  });
});
