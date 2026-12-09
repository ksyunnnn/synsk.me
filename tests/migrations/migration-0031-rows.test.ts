import { env, applyD1Migrations } from 'cloudflare:test';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * migration 0031 は project・note・activity に、オーナーが選んだかどうかの is_featured を足し、ビュー
 * activity_feed に出す（ADR-0057）。0030 までを当てた D1 に行を入れてから 0031 を当て、既にある行が
 * 保たれ、足した列が 0 になることと、life event の行で 1 を拒む CHECK と、ビューで選んだ行だけを
 * 絞れることを確かめる。行の値はすべて作り物である。
 */

type Row = Record<string, unknown>;

const TABLES = ['project', 'note', 'activity'] as const;

const rowsOf = async (table: string) => {
  const { results } = await env.DB.prepare(`SELECT * FROM ${table} ORDER BY id`).all<Row>();
  return results;
};

const feature = (table: string, id: number, value: number) =>
  env.DB.prepare(`UPDATE ${table} SET is_featured = ? WHERE id = ?`).bind(value, id).run();

const before: Record<string, Row[]> = {};

beforeAll(async () => {
  await applyD1Migrations(
    env.DB,
    env.TEST_MIGRATIONS.filter((m) => m.name < '0031'),
  );

  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO organization (id, name, name_masked) VALUES (1, '作り物株式会社', 'ある会社')",
    ),
    env.DB.prepare(
      "INSERT INTO career (id, organization_id, role, started_on, status, is_masked) VALUES (1, 1, '作り物の職', '2020-04-01', 'published', 0)",
    ),
    env.DB.prepare(
      `INSERT INTO project (id, organization_id, kind, slug, title, title_masked, started_on, status, is_masked) VALUES
        (1, 1, 'develop', 'fake-featured', '作り物の選ぶ実績', '選ぶ実績', '2021-04-01', 'published', 0),
        (2, 1, 'develop', 'fake-plain', '作り物の選ばない実績', '選ばない実績', '2022-04-01', 'published', 0)`,
    ),
    env.DB.prepare("INSERT INTO note (id, slug) VALUES (1, 'fake-note')"),
    env.DB.prepare(
      "INSERT INTO note_revision (id, note_id, title, body) VALUES (1, 1, '作り物の note', '本文')",
    ),
    env.DB.prepare(
      "UPDATE note SET status = 'published', published_revision_id = 1, published_at = '2026-01-01T00:00:00.000Z' WHERE id = 1",
    ),
    env.DB.prepare(
      "INSERT INTO activity (id, source, external_id, url, title, published_at) VALUES (1, 'zenn', 'fake-1', 'https://zenn.dev/fake/articles/fake-1', '作り物の記事', '2026-01-03T00:00:00.000Z')",
    ),
    env.DB.prepare(
      "INSERT INTO activity (id, source, happened_on, title, slug) VALUES (2, 'life_event', '2026-01-01', '作り物の出来事', 'fake-life-event')",
    ),
  ]);
  for (const table of TABLES) before[table] = await rowsOf(table);

  // 0031 までを当てる。後の migration が列を足すと、行の比べ方が変わるため
  await applyD1Migrations(
    env.DB,
    env.TEST_MIGRATIONS.filter((m) => m.name < '0032'),
  );
});

describe('migration 0031 を行のある D1 に当てる', () => {
  it('既にある行は変わらず、足した列は 0 になる', async () => {
    for (const table of TABLES) {
      expect(before[table].length).toBeGreaterThan(0);
      for (const row of before[table]) expect(row).not.toHaveProperty('is_featured');
      expect(await rowsOf(table)).toEqual(before[table].map((row) => ({ ...row, is_featured: 0 })));
    }
  });

  it('career には列を足さない', async () => {
    const { results } = await env.DB.prepare('PRAGMA table_info(career)').all<{ name: string }>();
    expect(results.map((c) => c.name)).not.toContain('is_featured');
  });

  it('実績・note・外部の activity は 0 と 1 を持て、ほかの値を拒む', async () => {
    for (const table of TABLES) {
      await feature(table, 1, 1);
      await feature(table, 1, 0);
      await expect(feature(table, 1, 2)).rejects.toThrow(/CHECK constraint failed/);
    }
  });

  it('life event の行は 1 を拒む', async () => {
    await expect(feature('activity', 2, 1)).rejects.toThrow(/CHECK constraint failed/);
    await expect(
      env.DB.prepare(
        "INSERT INTO activity (source, happened_on, title, slug, is_featured) VALUES ('life_event', '2026-01-02', '作り物の別の出来事', 'fake-life-event-2', 1)",
      ).run(),
    ).rejects.toThrow(/CHECK constraint failed/);
  });

  it('外部の activity の is_featured を変えても updated_at は進まない', async () => {
    const updatedAt = async () =>
      (await env.DB.prepare('SELECT updated_at FROM activity WHERE id = 1').first())?.updated_at;
    const was = await updatedAt();
    await feature('activity', 1, 1);
    expect(await updatedAt()).toBe(was);
    await feature('activity', 1, 0);
  });

  it('activity_feed を is_featured = 1 で絞ると、選んだ行だけが返る', async () => {
    const featured = async () => {
      const { results } = await env.DB.prepare(
        'SELECT item_type, item_number FROM activity_feed WHERE is_featured = 1 ORDER BY item_type, item_number',
      ).all<Row>();
      return results;
    };
    expect(await featured()).toEqual([]);

    await feature('project', 1, 1);
    await feature('note', 1, 1);
    await feature('activity', 1, 1);
    expect(await featured()).toEqual([
      { item_type: 'external_activity', item_number: 1 },
      { item_type: 'note', item_number: 1 },
      { item_type: 'project', item_number: 1 },
    ]);
  });

  it('activity_feed は職歴と life event の行で 0 を出す', async () => {
    const { results } = await env.DB.prepare(
      "SELECT item_type, is_featured FROM activity_feed WHERE item_type IN ('career', 'life_event') ORDER BY item_type",
    ).all<Row>();
    expect(results).toEqual([
      { item_type: 'career', is_featured: 0 },
      { item_type: 'life_event', is_featured: 0 },
    ]);
  });
});
