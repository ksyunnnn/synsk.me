import type { ContactKind, ContactPageRef } from '@/features/contact/domain/contact';

/**
 * 問い合わせの操作の名前（specs/006-contact の FR-025）。計測のツールに送る名前になるので、
 * 付けた後に変えない
 */
export const CONTACT_OPERATIONS = {
  /** 入口を押した */
  entry: 'contact_entry',
  /** DM を選んだ */
  selectDm: 'contact_select_dm',
  /** フォームを選んだ */
  selectForm: 'contact_select_form',
  /** 書き始めた */
  start: 'contact_start',
  /** 送れた */
  sent: 'contact_sent',
  /** 送れなかった */
  failed: 'contact_failed',
} as const;

/** 操作の記録（FR-026）。訪問者が書いた値を持たない（FR-027） */
export type ContactOperation = {
  name: (typeof CONTACT_OPERATIONS)[keyof typeof CONTACT_OPERATIONS];
  /** 対象のページの種類。直接開いたときは null */
  pageType: ContactPageRef['type'] | null;
  /** 対象のページの経路。直接開いたときは null */
  pagePath: string | null;
  kind: ContactKind;
};
