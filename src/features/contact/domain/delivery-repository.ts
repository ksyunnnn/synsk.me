import type { ContactKind, ContactSourceType } from '@/features/contact/domain/contact';

export type DeliveryOutcome =
  { status: 'sent'; externalId: string } | { status: 'failed'; reason: string };

/** 送信の記録（specs/006-contact の FR-031）。名前・連絡先・内容を受け取らない */
export type DeliveryRepository = {
  /**
   * 送る前に行を作り、照合 ID を返す。24 時間の送信の数が上限に達していれば、作らずに null。
   * 記録できなければ投げる
   */
  start: (input: {
    kind: ContactKind;
    source: ContactSourceType;
    now: Date;
  }) => Promise<{ id: number; reference: string } | null>;
  /** 送った結果を書く */
  finish: (id: number, outcome: DeliveryOutcome) => Promise<void>;
};
