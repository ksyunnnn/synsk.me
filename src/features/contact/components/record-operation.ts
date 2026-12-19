import { parseContactPage, type ContactKind } from '@/features/contact/domain/contact';
import type { ContactOperation } from '@/features/contact/domain/contact-operation';

/** 操作の記録を知らせるブラウザのイベントの名前 */
const CONTACT_OPERATION_EVENT = 'synsk:contact-operation';

/**
 * 問い合わせの操作を、ブラウザのイベントで知らせる（specs/006-contact の FR-025〜FR-028）。計測の
 * ツールは、このイベントを聞いてつなぐ。聞く相手がいなくても、何も起きない
 */
export const recordContactOperation = (
  name: ContactOperation['name'],
  { page, kind }: { page: string; kind: ContactKind },
) => {
  const ref = parseContactPage(page);
  const detail: ContactOperation = {
    name,
    pageType: ref?.type ?? null,
    pagePath: ref ? page : null,
    kind,
  };
  window.dispatchEvent(new CustomEvent(CONTACT_OPERATION_EVENT, { detail }));
};
