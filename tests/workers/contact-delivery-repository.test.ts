import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, beforeEach, expect, it } from 'vitest';
import {
  MAX_DELIVERIES_PER_DAY,
  MAX_FAILURES_PER_DAY,
  MAX_REJECTIONS_PER_REASON,
  createD1DeliveryRepository,
} from '@/features/contact/server/d1-delivery-repository';
import { REJECTION_REASONS } from '@/features/contact/domain/delivery-repository';
import { insertContactDeliveries, readContactDeliveries } from '../support/contact-rows';

/** 送信の記録の D1 の実装を、本番と同じ `migrations/` を当てた D1 で確かめる（specs/006-contact） */

const NOW = new Date('2026-12-19T12:00:00.000Z');
const INPUT = {
  kind: 'feedback',
  source: {
    status: 'page',
    page: { type: 'life-event', title: '作り物の出来事', path: '/life-events/a-1' },
  },
  now: NOW,
} as const;

beforeAll(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
});

beforeEach(async () => {
  await env.DB.exec('DELETE FROM contact_delivery');
});

it('送る前に行を作り、送れた結果を書く', async () => {
  const deliveries = createD1DeliveryRepository(env.DB);
  const started = await deliveries.start(INPUT);
  expect(await readContactDeliveries(env.DB)).toMatchObject([
    { reference: started?.reference, kind: 'feedback', source: 'life-event', status: 'sending' },
  ]);
  await deliveries.finish(started!.id, { status: 'sent', externalId: 'mail-1' });
  expect(await readContactDeliveries(env.DB)).toMatchObject([
    { status: 'sent', external_id: 'mail-1', failure_reason: null },
  ]);
});

it('送れなかった理由を書く', async () => {
  const deliveries = createD1DeliveryRepository(env.DB);
  const started = await deliveries.start(INPUT);
  await deliveries.finish(started!.id, { status: 'failed', reason: 'E_DELIVERY_FAILED' });
  expect(await readContactDeliveries(env.DB)).toMatchObject([
    { status: 'failed', failure_reason: 'E_DELIVERY_FAILED', external_id: null },
  ]);
});

it('24 時間の上限に達したら行を作らず、24 時間を過ぎた行は数えない', async () => {
  const deliveries = createD1DeliveryRepository(env.DB);
  await insertContactDeliveries(env.DB, MAX_DELIVERIES_PER_DAY, '2026-12-18T12:00:00.001Z');
  expect(await deliveries.start(INPUT)).toBeNull();
  expect(await readContactDeliveries(env.DB)).toHaveLength(MAX_DELIVERIES_PER_DAY);
  expect(
    await deliveries.start({ ...INPUT, now: new Date('2026-12-19T12:00:00.001Z') }),
  ).not.toBeNull();
});

it('照合 ID が重なったら作り直す', async () => {
  // 1 行目と、2 行目の 1 回目の 4 文字を同じにする
  const randoms = [...Array<number>(8).fill(0), ...Array<number>(4).fill(0.5)];
  const deliveries = createD1DeliveryRepository(env.DB, () => randoms.shift() ?? 0);
  const first = await deliveries.start(INPUT);
  const second = await deliveries.start(INPUT);
  expect(first?.reference).toBe('2222');
  expect(second?.reference).not.toBe('2222');
});

it('送れなかったものは送った数に数えず、別の上限で止める（FR-024）', async () => {
  const deliveries = createD1DeliveryRepository(env.DB);
  await insertContactDeliveries(env.DB, MAX_FAILURES_PER_DAY - 1, NOW.toISOString());
  await env.DB.exec(
    "UPDATE contact_delivery SET status = 'failed', failure_reason = 'E_DELIVERY_FAILED'",
  );
  const last = await deliveries.start(INPUT);
  expect(last).not.toBeNull();
  await deliveries.finish(last!.id, { status: 'failed', reason: 'not-configured' });
  expect(await deliveries.start(INPUT)).toBeNull();
  expect(
    await deliveries.start({ ...INPUT, now: new Date(NOW.getTime() + 24 * 60 * 60 * 1000) }),
  ).not.toBeNull();
});

it('新しい順に並べる（FR-033）', async () => {
  const deliveries = createD1DeliveryRepository(env.DB);
  await deliveries.start(INPUT);
  const latest = await deliveries.start({
    ...INPUT,
    kind: 'inquiry',
    source: { status: 'direct' },
  });
  expect((await deliveries.list())[0]).toEqual({
    reference: latest?.reference,
    kind: 'inquiry',
    source: 'direct',
    pageTitle: null,
    pagePath: null,
    status: 'sending',
    failureReason: null,
    createdAt: NOW.toISOString(),
  });
});

it('来たページの題名と経路を残す（FR-031）', async () => {
  const deliveries = createD1DeliveryRepository(env.DB);
  await deliveries.start(INPUT);
  expect(await deliveries.list()).toMatchObject([
    { source: 'life-event', pageTitle: '作り物の出来事', pagePath: '/life-events/a-1' },
  ]);
});

it('止めた送信を理由とともに残す（FR-031）', async () => {
  const deliveries = createD1DeliveryRepository(env.DB);
  await deliveries.reject({ ...INPUT, reason: 'rate-limited' });
  expect(await deliveries.list()).toMatchObject([
    { status: 'failed', failureReason: 'rate-limited', pagePath: '/life-events/a-1' },
  ]);
});

it('すべての上限に達しても、理由ごとに残り、送信を妨げず、24 時間の記録が一覧にすべて出る', async () => {
  const deliveries = createD1DeliveryRepository(env.DB);
  for (const reason of REJECTION_REASONS)
    for (let i = 0; i < MAX_REJECTIONS_PER_REASON + 1; i += 1)
      await deliveries.reject({ ...INPUT, reason });
  for (let i = 0; i < MAX_FAILURES_PER_DAY - 1; i += 1) {
    const started = await deliveries.start(INPUT);
    await deliveries.finish(started!.id, { status: 'failed', reason: 'unknown' });
  }
  for (let i = 0; i < MAX_DELIVERIES_PER_DAY; i += 1)
    expect(await deliveries.start(INPUT)).not.toBeNull();
  expect(await deliveries.start(INPUT)).toBeNull();

  const listed = await deliveries.list();
  expect(listed).toHaveLength((await readContactDeliveries(env.DB)).length);
  for (const reason of REJECTION_REASONS)
    expect(listed.filter(({ failureReason }) => failureReason === reason)).toHaveLength(
      MAX_REJECTIONS_PER_REASON,
    );
});
