import 'server-only';

import {
  isPinTargetType,
  type PinCandidate,
  type PinChange,
  type PinTargetType,
} from '@/features/activity/domain/pin';

/**
 * ピン留めの D1 の実装（#418）。一覧の行は、訪問者に見せる一覧と同じ行にするため、ビュー
 * activity_feed から読む。オーナーが読む題と uid は元の表から足す。秘匿化した実績は、ビューが
 * 実際の題を出さないため
 */

type Row = {
  item_type: string;
  sort_at: string;
  is_featured: number;
  feed_title: string | null;
  feed_title_masked: string | null;
  source: string | null;
  url: string | null;
  uid: string | null;
  project_title: string | null;
};

const LIST_SQL = `SELECT f.item_type, f.sort_at, f.is_featured, f.title AS feed_title,
    f.title_masked AS feed_title_masked, f.source, f.url,
    coalesce(p.uid, n.uid, a.uid) AS uid, p.title AS project_title
  FROM activity_feed AS f
  LEFT JOIN project AS p ON f.item_type = 'project' AND p.id = f.item_number
  LEFT JOIN note AS n ON f.item_type = 'note' AND n.id = f.item_number
  LEFT JOIN activity AS a ON f.item_type = 'external_activity' AND a.id = f.item_number
  WHERE f.item_type IN ('project', 'note', 'external_activity')
  ORDER BY f.sort_at DESC, f.item_number DESC`;

const toCandidate = (row: Row): PinCandidate | null => {
  if (!isPinTargetType(row.item_type) || row.uid === null) return null;
  const isProject = row.item_type === 'project';
  const visitorTitle = isProject ? (row.feed_title ?? row.feed_title_masked) : row.feed_title;
  const title = (isProject ? row.project_title : row.feed_title) ?? '（題なし）';
  return {
    type: row.item_type,
    uid: row.uid,
    title,
    visitorTitle: visitorTitle !== null && visitorTitle !== title ? visitorTitle : null,
    date: row.sort_at.slice(0, 10),
    source: row.source,
    url: row.url,
    isPinned: row.is_featured === 1,
  };
};

const TABLES: Record<PinTargetType, string> = {
  project: 'project',
  note: 'note',
  // life event の行は CHECK が 0 に固定する。ここでも外の取得元の行だけを書く
  external_activity: 'activity',
};

const updateSql = (type: PinTargetType) =>
  `UPDATE ${TABLES[type]} SET is_featured = ? WHERE uid = ?` +
  (type === 'external_activity' ? " AND source <> 'life_event'" : '');

export const createD1PinRepository = (db: D1Database) => ({
  list: async (): Promise<PinCandidate[]> => {
    const { results } = await db.prepare(LIST_SQL).all<Row>();
    return results.flatMap((row) => toCandidate(row) ?? []);
  },
  /** 変更をまとめて 1 回で書く。どれかが失敗すれば、どれも書かない（D1 の batch） */
  apply: async (changes: PinChange[]): Promise<void> => {
    if (changes.length === 0) return;
    await db.batch(
      changes.map((change) =>
        db.prepare(updateSql(change.type)).bind(change.isPinned ? 1 : 0, change.uid),
      ),
    );
  },
});
