import 'server-only';

import { createReference, type ContactSource } from '@/features/contact/domain/contact';
import {
  REJECTION_REASONS,
  type DeliveryRecord,
  type DeliveryRepository,
} from '@/features/contact/domain/delivery-repository';

/** 24 時間に送る数の上限。送り手を変えて送られても、オーナーに届くメールはここで止まる */
export const MAX_DELIVERIES_PER_DAY = 50;

/**
 * 24 時間に送信の仕組みが失敗する数の上限。送った数とは別に数え、数回の失敗で送れる数を減らさない。
 * 失敗が続く間も、送ろうとする数と記録はここで止まる
 */
export const MAX_FAILURES_PER_DAY = 50;

/** 24 時間に残す、止めた送信の理由ごとの上限。1 つの理由が増えても、ほかの理由の記録が残る */
export const MAX_REJECTIONS_PER_REASON = 25;

/** 一覧に出す数。どの上限に達した日も、24 時間の記録がすべて出る */
const LIST_LIMIT =
  MAX_DELIVERIES_PER_DAY +
  MAX_FAILURES_PER_DAY +
  MAX_REJECTIONS_PER_REASON * REJECTION_REASONS.length;

const DAY_MS = 24 * 60 * 60 * 1000;

/** 照合 ID が重なったときに、作り直す回数 */
const REFERENCE_ATTEMPTS = 5;

const isDuplicate = (error: unknown) =>
  error instanceof Error && error.message.includes('UNIQUE constraint failed');

/** 照合 ID を作って書く。重なったら作り直す */
const withReference = async <T>(
  random: () => number,
  write: (reference: string) => Promise<T>,
): Promise<T> => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await write(createReference(random));
    } catch (error) {
      if (!isDuplicate(error) || attempt === REFERENCE_ATTEMPTS) throw error;
    }
  }
};

const dayBefore = (now: Date) => new Date(now.getTime() - DAY_MS).toISOString();

/** `source`・`page_title`・`page_path` の値 */
const sourceColumns = (source: ContactSource) =>
  source.status === 'page'
    ? [source.page.type, source.page.title, source.page.path]
    : [source.status, null, null];

/**
 * 送信の記録の D1 の実装。数えることと行を作ることを 1 文で行い、同時に送られても上限を超えない
 */
export const createD1DeliveryRepository = (
  db: D1Database,
  random: () => number = Math.random,
): DeliveryRepository => ({
  start: ({ kind, source, now }) =>
    withReference(random, (reference) =>
      db
        .prepare(
          `INSERT INTO contact_delivery (reference, kind, source, page_title, page_path, created_at)
           SELECT ?, ?, ?, ?, ?, ?
           WHERE (
             SELECT COUNT(*) FROM contact_delivery WHERE created_at > ? AND status <> 'failed'
           ) < ?
           AND (
             SELECT COUNT(*) FROM contact_delivery
             WHERE created_at > ? AND status = 'failed'
               AND failure_reason NOT IN (${REJECTION_REASONS.map(() => '?').join(', ')})
           ) < ?
           RETURNING id, reference`,
        )
        .bind(
          reference,
          kind,
          ...sourceColumns(source),
          now.toISOString(),
          dayBefore(now),
          MAX_DELIVERIES_PER_DAY,
          dayBefore(now),
          ...REJECTION_REASONS,
          MAX_FAILURES_PER_DAY,
        )
        .first<{ id: number; reference: string }>(),
    ),

  reject: async ({ kind, source, reason, now }) => {
    await withReference(random, (reference) =>
      db
        .prepare(
          `INSERT INTO contact_delivery
             (reference, kind, source, page_title, page_path, created_at, status, failure_reason)
           SELECT ?, ?, ?, ?, ?, ?, 'failed', ?
           WHERE (
             SELECT COUNT(*) FROM contact_delivery WHERE created_at > ? AND failure_reason = ?
           ) < ?`,
        )
        .bind(
          reference,
          kind,
          ...sourceColumns(source),
          now.toISOString(),
          reason,
          dayBefore(now),
          reason,
          MAX_REJECTIONS_PER_REASON,
        )
        .run(),
    );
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
          `SELECT reference, kind, source, page_title AS pageTitle, page_path AS pagePath, status, failure_reason AS failureReason,
             created_at AS createdAt
           FROM contact_delivery ORDER BY id DESC LIMIT ?`,
        )
        .bind(LIST_LIMIT)
        .all<DeliveryRecord>()
    ).results,
});
