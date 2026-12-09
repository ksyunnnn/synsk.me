import 'server-only';

import {
  isFeaturedTargetType,
  type FeaturedChange,
  type FeaturedTargetType,
  type FeedRow,
} from '@/features/activity/domain/featured';

/**
 * トップに表示する行の D1 の実装（#418）。行は、訪問者に見せる feed と同じ行にするため、ビュー
 * activity_feed から読む。オーナーが読む題と uid は元の表から足す。秘匿化した実績は、ビューが
 * 実際の題を出さないため
 */

type Row = {
  item_type: string;
  sort_at: string;
  is_featured: number;
  feed_title: string | null;
  source: string | null;
  uid: string | null;
  project_title: string | null;
};

const LIST_SQL = `SELECT f.item_type, f.sort_at, f.is_featured, f.title AS feed_title, f.source,
    coalesce(p.uid, n.uid, a.uid) AS uid, p.title AS project_title
  FROM activity_feed AS f
  LEFT JOIN project AS p ON f.item_type = 'project' AND p.id = f.item_number
  LEFT JOIN note AS n ON f.item_type = 'note' AND n.id = f.item_number
  LEFT JOIN activity AS a ON f.item_type = 'external_activity' AND a.id = f.item_number
  WHERE f.item_type IN ('project', 'note', 'external_activity')
  ORDER BY f.sort_at DESC, f.item_number DESC`;

const toFeedRow = (row: Row): FeedRow | null => {
  if (!isFeaturedTargetType(row.item_type) || row.uid === null) return null;
  const title = (row.item_type === 'project' ? row.project_title : row.feed_title) ?? '（題なし）';
  return {
    type: row.item_type,
    uid: row.uid,
    title,
    date: row.sort_at.slice(0, 10),
    source: row.source,
    isFeatured: row.is_featured === 1,
  };
};

const TABLES: Record<FeaturedTargetType, string> = {
  project: 'project',
  note: 'note',
  // life event の行は CHECK が 0 に固定する。ここでも外の取得元の行だけを書く
  external_activity: 'activity',
};

/**
 * 訪問者に見せる feed に出る行だけを書く。下書きや消した行に印を付け、公開したときに選んでいない行が
 * トップに出ることを防ぐ。life event の行は、ビューが常に 0 を出し、CHECK も 0 に固定する
 */
const updateSql = (type: FeaturedTargetType) =>
  `UPDATE ${TABLES[type]} SET is_featured = ? WHERE uid = ?
    AND id IN (SELECT item_number FROM activity_feed WHERE item_type = ?)` +
  (type === 'external_activity' ? " AND source <> 'life_event'" : '');

export const createD1FeaturedRepository = (db: D1Database) => ({
  list: async (): Promise<FeedRow[]> => {
    const { results } = await db.prepare(LIST_SQL).all<Row>();
    return results.flatMap((row) => toFeedRow(row) ?? []);
  },
  /**
   * 変更をまとめて 1 回で書き、書いた行の数を返す。どれかが失敗すれば、どれも書かない（D1 の batch）
   */
  apply: async (changes: FeaturedChange[]): Promise<number> => {
    if (changes.length === 0) return 0;
    const results = await db.batch(
      changes.map((change) =>
        db.prepare(updateSql(change.type)).bind(change.isFeatured ? 1 : 0, change.uid, change.type),
      ),
    );
    return results.reduce((sum, result) => sum + result.meta.changes, 0);
  },
});
