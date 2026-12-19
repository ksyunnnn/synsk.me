'use client';

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ContactResult } from '@/features/contact/application/send-contact';
import { recordContactOperation } from '@/features/contact/components/record-operation';
import { readResumePage } from '@/features/contact/components/resume-page';
import {
  parseContactPage,
  type ContactKind,
  type ContactValues,
} from '@/features/contact/domain/contact';
import { CONTACT_OPERATIONS } from '@/features/contact/domain/contact-operation';

export type ContactFormInput = {
  action: (previous: ContactResult | null, formData: FormData) => Promise<ContactResult>;
  /** 入口から届いた、対象のページの経路。直接開いたときは空 */
  page: string;
  /** 対象のページの題名。確かめられなければ null */
  pageTitle: string | null;
  initialKind: ContactKind;
};

const neverChanges = () => () => {};

/**
 * 問い合わせの動き（specs/006-contact）。画面の形と言葉は持たない。
 *
 * `values` は入力の初めの値（`defaultValue`・`defaultChecked`）に渡す。React は送り終えたフォームを
 * 初めの値に戻すので、送られた値を初めの値として描き直し、書いた値を残す
 */
export const useContactForm = ({ action, page: givenPage, initialKind }: ContactFormInput) => {
  const [result, submit, isPending] = useActionState(action, null);
  const values: ContactValues =
    result && result.status !== 'sent'
      ? result.values
      : { kind: initialKind, name: '', contact: '', body: '', page: givenPage, withPage: true };
  const [kind, setKind] = useState<ContactKind>(values.kind);
  const hasStarted = useRef(false);

  // 職務経歴書の識別子は URL に無いので、入口が残した経路を読む
  const resumePage = useSyncExternalStore(neverChanges, readResumePage, () => null);
  const isResume = parseContactPage(givenPage)?.type === 'resume';
  const page = (isResume && resumePage) || givenPage;

  useEffect(() => {
    if (result?.status === 'sent' || result?.status === 'failed')
      recordContactOperation(CONTACT_OPERATIONS[result.status], { page, kind: result.values.kind });
  }, [result, page]);

  return {
    result,
    submit,
    isPending,
    values,
    errors: result?.status === 'invalid' ? result.errors : {},
    /** 選んでいる種類。必須の欄が変わる */
    kind,
    setKind,
    /** 対象のページの経路。`page` の欄で送る */
    page,
    /**
     * 訪問者が確かめた連絡先。`confirmedContact` の名前で送る。書き換えて送ると、もう一度確かめる。
     * 確かめる前は null
     */
    confirmedContact:
      result?.status === 'confirm' || result?.status === 'failed' ? values.contact : null,
    /** フォームの `onInput` に渡す */
    onStart: () => {
      if (hasStarted.current) return;
      hasStarted.current = true;
      recordContactOperation(CONTACT_OPERATIONS.start, { page, kind });
    },
    onSelectDm: () => recordContactOperation(CONTACT_OPERATIONS.selectDm, { page, kind }),
    onSelectForm: () => recordContactOperation(CONTACT_OPERATIONS.selectForm, { page, kind }),
  };
};
