import { parseUid, type Uid } from '@/shared/domain/uid';

/**
 * ピン留め（#418、ADR-0057）。一覧の行のうち、オーナーが選べる行（実績・note・外部の activity）を
 * 見比べ、作品をいちばんよく表す行を選ぶ。選ぶ操作と反映する操作を分け、反映するまで保存しない
 * （#418 の明文化）
 */

export const PIN_TARGET_TYPES = ['project', 'note', 'external_activity'] as const;
export type PinTargetType = (typeof PIN_TARGET_TYPES)[number];

export const isPinTargetType = (value: string): value is PinTargetType =>
  (PIN_TARGET_TYPES as readonly string[]).includes(value);

export const PIN_TARGET_TYPE_LABELS: Record<PinTargetType, string> = {
  project: '実績',
  note: 'note',
  external_activity: '外部の activity',
};

/** 一覧の行。訪問者に見せる一覧（activity_feed）に出る行だけを、オーナーが読む値で持つ */
export type PinCandidate = {
  type: PinTargetType;
  uid: Uid;
  /** オーナーが読む題。秘匿化した実績も、実際の題を出す */
  title: string;
  /** 訪問者に見せる題が違うとき（秘匿化した実績）の、その題 */
  visitorTitle: string | null;
  /** 並びの日付（暦の日付） */
  date: string;
  /** 外部の activity の取得元の名前。ほかの種類は null */
  source: string | null;
  url: string | null;
  isPinned: boolean;
};

/** 反映する 1 件の変更 */
export type PinChange = { type: PinTargetType; uid: Uid; isPinned: boolean };

/** 一覧の絞り込み */
export type PinListFilter = {
  type: PinTargetType | null;
  source: string | null;
  pinned: boolean | null;
  query: string | null;
};

export const parsePinListFilter = (params: {
  type?: string;
  source?: string;
  pinned?: string;
  q?: string;
}): PinListFilter => ({
  type: params.type !== undefined && isPinTargetType(params.type) ? params.type : null,
  source: params.source || null,
  pinned: params.pinned === 'true' ? true : params.pinned === 'false' ? false : null,
  query: params.q?.trim() || null,
});

/** 変更を、行を見分ける鍵にする。画面の選択の状態とフォームの値の両方が使う */
export const pinKey = (type: PinTargetType, uid: string) => `${type}:${uid}`;

/** フォームで送られた鍵と値を、変更にする。読めない値は捨てる */
export const parsePinChange = (key: string, value: string): PinChange | null => {
  const [type, uid] = key.split(':');
  if (type === undefined || uid === undefined || !isPinTargetType(type)) return null;
  const parsed = parseUid(uid);
  if (parsed === null || (value !== '1' && value !== '0')) return null;
  return { type, uid: parsed, isPinned: value === '1' };
};
