/** 問い合わせの送信の記録の行を、検査が読み書きする道具（specs/006-contact） */

/** 24 時間の上限を確かめるために、送った記録を `count` 行入れる。照合 ID は重ならない */
export const insertContactDeliveries = async (db: D1Database, count: number, createdAt: string) => {
  const letters = '23456789';
  await db.batch(
    Array.from({ length: count }, (_, i) =>
      db
        .prepare(
          "INSERT INTO contact_delivery (reference, kind, source, created_at) VALUES (?, 'inquiry', 'direct', ?)",
        )
        .bind(`AA${letters[Math.floor(i / 8)]}${letters[i % 8]}`, createdAt),
    ),
  );
};

type DeliveryRow = {
  reference: string;
  kind: string;
  source: string;
  status: string;
  failure_reason: string | null;
  external_id: string | null;
};

/** 送信の記録を、新しい順にすべて読む */
export const readContactDeliveries = async (db: D1Database) =>
  (await db.prepare('SELECT * FROM contact_delivery ORDER BY id DESC').all<DeliveryRow>()).results;
