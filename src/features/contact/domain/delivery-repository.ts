import type {
  ContactKind,
  ContactSource,
  ContactSourceType,
} from '@/features/contact/domain/contact';

export type DeliveryOutcome =
  { status: 'sent'; externalId: string } | { status: 'failed'; reason: string };

/** 送る前に止めた理由 */
export type RejectionReason = 'rate-limited' | 'daily-limit' | 'sender-unknown' | 'bot';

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
   * 送る前に行を作り、照合 ID を返す。24 時間に送った数が上限に達していれば、作らずに null。
   * 送れなかったものは数えない。記録できなければ投げる
   */
  start: (input: DeliveryInput) => Promise<{ id: number; reference: string } | null>;
  /** 送った結果を書く */
  finish: (id: number, outcome: DeliveryOutcome) => Promise<void>;
  /** 送る前に止めた送信を残す。24 時間の数が上限に達していれば残さない */
  reject: (input: DeliveryInput & { reason: RejectionReason }) => Promise<void>;
  /** 新しい順の、直近の記録 */
  list: () => Promise<DeliveryRecord[]>;
};
