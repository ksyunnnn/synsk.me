import { parseUid, type Uid } from '@/shared/domain/uid';

/**
 * トップに表示する行（#418、ADR-0057 の `is_featured`）。feed の行のうち、オーナーが切り替えられる行
 * （実績・note・外部の activity）を、トップに表示する・しないで分ける。切り替える操作と反映する操作を
 * 分け、反映するまで保存しない（#418 の要件 R1〜R4）
 */

export const FEATURED_TARGET_TYPES = ['project', 'note', 'external_activity'] as const;
export type FeaturedTargetType = (typeof FEATURED_TARGET_TYPES)[number];

export const isFeaturedTargetType = (value: string): value is FeaturedTargetType =>
  (FEATURED_TARGET_TYPES as readonly string[]).includes(value);

export const FEATURED_TARGET_TYPE_LABELS: Record<FeaturedTargetType, string> = {
  project: '実績',
  note: 'note',
  external_activity: '外部の activity',
};

/** feed の行。訪問者に見せる feed（activity_feed）に出る行だけを、オーナーが読む値で持つ */
export type FeedRow = {
  type: FeaturedTargetType;
  uid: Uid;
  /** オーナーが読む題。秘匿化した実績も、実際の題を出す */
  title: string;
  /** 並びの日付（暦の日付） */
  date: string;
  /** 外部の activity の取得元の名前。ほかの種類は null */
  source: string | null;
  /** 反映済みで、トップに表示しているか */
  isFeatured: boolean;
};

/** 反映する 1 件の変更 */
export type FeaturedChange = { type: FeaturedTargetType; uid: Uid; isFeatured: boolean };

/** 一覧の絞り込み */
export type FeedRowFilter = {
  source: string | null;
  featured: boolean | null;
  query: string | null;
};

export const parseFeedRowFilter = (params: {
  source?: string;
  featured?: string;
  q?: string;
}): FeedRowFilter => ({
  source: params.source || null,
  featured: params.featured === 'true' ? true : params.featured === 'false' ? false : null,
  query: params.q?.trim() || null,
});

export const matchesFeedRowFilter = (row: FeedRow, filter: FeedRowFilter): boolean =>
  (filter.source === null || (row.source ?? row.type) === filter.source) &&
  (filter.featured === null || row.isFeatured === filter.featured) &&
  (filter.query === null || row.title.toLowerCase().includes(filter.query.toLowerCase()));

/** 行を見分ける鍵。画面の切り替えの状態とフォームの値の両方が使う */
export const featuredKey = (type: FeaturedTargetType, uid: string) => `${type}:${uid}`;

/** フォームで送られた鍵と値を、変更にする。読めない値は捨てる */
export const parseFeaturedChange = (key: string, value: string): FeaturedChange | null => {
  const [type, uid] = key.split(':');
  if (type === undefined || uid === undefined || !isFeaturedTargetType(type)) return null;
  const parsed = parseUid(uid);
  if (parsed === null || (value !== '1' && value !== '0')) return null;
  return { type, uid: parsed, isFeatured: value === '1' };
};
