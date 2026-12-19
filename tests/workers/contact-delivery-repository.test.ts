import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, beforeEach, expect, it } from 'vitest';
import {
  MAX_DELIVERIES_PER_DAY,
  MAX_REJECTIONS_PER_DAY,
  createD1DeliveryRepository,
} from '@/features/contact/server/d1-delivery-repository';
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

it('送れなかったものは、24 時間の上限に数えない', async () => {
  const deliveries = createD1DeliveryRepository(env.DB);
  await insertContactDeliveries(env.DB, MAX_DELIVERIES_PER_DAY, NOW.toISOString());
  await env.DB.exec(
    "UPDATE contact_delivery SET status = 'failed', failure_reason = 'E_DELIVERY_FAILED'",
  );
  expect(await deliveries.start(INPUT)).not.toBeNull();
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

it('止めた送信を理由とともに残し、24 時間の上限で残すのをやめる', async () => {
  const deliveries = createD1DeliveryRepository(env.DB);
  await deliveries.reject({ ...INPUT, reason: 'rate-limited' });
  expect(await deliveries.list()).toMatchObject([
    { status: 'failed', failureReason: 'rate-limited', pagePath: '/life-events/a-1' },
  ]);
  for (let i = 0; i < MAX_REJECTIONS_PER_DAY; i += 1)
    await deliveries.reject({ ...INPUT, reason: 'bot' });
  expect(await deliveries.list()).toHaveLength(MAX_REJECTIONS_PER_DAY);
});
