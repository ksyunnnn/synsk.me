import 'server-only';

import { createReference } from '@/features/contact/domain/contact';
import type {
  DeliveryRecord,
  DeliveryRepository,
} from '@/features/contact/domain/delivery-repository';

/** 一覧に出す数 */
const LIST_LIMIT = 200;

/** 24 時間に送る数の上限。送り手を変えて送られても、オーナーに届くメールはここで止まる */
export const MAX_DELIVERIES_PER_DAY = 50;

const DAY_MS = 24 * 60 * 60 * 1000;

/** 照合 ID が重なったときに、作り直す回数 */
const REFERENCE_ATTEMPTS = 5;

const isDuplicate = (error: unknown) =>
  error instanceof Error && error.message.includes('UNIQUE constraint failed');

/** 送信の記録の D1 の実装 */
export const createD1DeliveryRepository = (
  db: D1Database,
  random: () => number = Math.random,
): DeliveryRepository => ({
  start: async ({ kind, source, now }) => {
    const since = new Date(now.getTime() - DAY_MS).toISOString();
    for (let attempt = 1; ; attempt += 1) {
      try {
        // 数えることと行を作ることを 1 文で行い、同時に送られても上限を超えない
        return await db
          .prepare(
            `INSERT INTO contact_delivery (reference, kind, source, created_at)
             SELECT ?, ?, ?, ?
             WHERE (
               SELECT COUNT(*) FROM contact_delivery WHERE created_at > ? AND status <> 'failed'
             ) < ?
             RETURNING id, reference`,
          )
          .bind(
            createReference(random),
            kind,
            source,
            now.toISOString(),
            since,
            MAX_DELIVERIES_PER_DAY,
          )
          .first<{ id: number; reference: string }>();
      } catch (error) {
        if (!isDuplicate(error) || attempt === REFERENCE_ATTEMPTS) throw error;
      }
    }
  },

  finish: async (id, outcome) => {
    await db
      .prepare(
        'UPDATE contact_delivery SET status = ?, failure_reason = ?, external_id = ? WHERE id = ?',
      )
      .bind(
        outcome.status,
        outcome.status === 'failed' ? outcome.reason : null,
        outcome.status === 'sent' ? outcome.externalId : null,
        id,
      )
      .run();
  },

  list: async () =>
    (
      await db
        .prepare(
          `SELECT reference, kind, source, status, failure_reason AS failureReason,
             created_at AS createdAt
           FROM contact_delivery ORDER BY id DESC LIMIT ?`,
        )
        .bind(LIST_LIMIT)
        .all<DeliveryRecord>()
    ).results,
});
