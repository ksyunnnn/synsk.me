import type {
  ContactKind,
  ContactSource,
  ContactSourceType,
} from '@/features/contact/domain/contact';

export type DeliveryOutcome =
  { status: 'sent'; externalId: string } | { status: 'failed'; reason: string };

/** 送る前に止めた理由。送信の仕組みが失敗した理由（server/send-mail.ts）とは重ならない */
export const REJECTION_REASONS = ['rate-limited', 'daily-limit', 'sender-unknown', 'bot'] as const;
export type RejectionReason = (typeof REJECTION_REASONS)[number];

/** オーナーに見せる、送信の記録の 1 件（FR-033） */
export type DeliveryRecord = {
  reference: string;
  kind: ContactKind;
  source: ContactSourceType;
  pageTitle: string | null;
  pagePath: string | null;
  status: 'sending' | 'sent' | 'failed';
  failureReason: string | null;
  createdAt: string;
};

/** 記録する送信。名前・連絡先・内容を持たない（FR-022） */
type DeliveryInput = { kind: ContactKind; source: ContactSource; now: Date };

/** 送信の記録（specs/006-contact の FR-031） */
export type DeliveryRepository = {
  /**
   * 送る前に行を作り、照合 ID を返す。24 時間に送った数か、送信の仕組みが失敗した数が、それぞれの
   * 上限に達していれば、作らずに null。記録できなければ投げる
   */
  start: (input: DeliveryInput) => Promise<{ id: number; reference: string } | null>;
  /** 送った結果を書く */
  finish: (id: number, outcome: DeliveryOutcome) => Promise<void>;
  /** 送る前に止めた送信を残す。同じ理由の 24 時間の数が上限に達していれば残さない */
  reject: (input: DeliveryInput & { reason: RejectionReason }) => Promise<void>;
  /** 新しい順の、直近の記録 */
  list: () => Promise<DeliveryRecord[]>;
};
