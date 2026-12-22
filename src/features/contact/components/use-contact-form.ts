'use client';

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from 'react';
import type { ContactResult } from '@/features/contact/application/send-contact';
import { recordContactOperation } from '@/features/contact/components/record-operation';
import { keepResumePage, takeResumePage } from '@/features/contact/components/resume-page';
import {
  isContactConfirmed,
  parseContactPage,
  readContactForm,
  type ContactKind,
  type ContactValues,
} from '@/features/contact/domain/contact';
import { CONTACT_OPERATIONS } from '@/features/contact/domain/contact-operation';
import { routes } from '@/shared/routes';

export type ContactFormInput = {
  action: (previous: ContactResult | null, formData: FormData) => Promise<ContactResult>;
  /** 入口から届いた、対象のページの経路。直接開いたときは空 */
  page: string;
  /** 対象のページの題名。確かめられなければ null */
  pageTitle: string | null;
  initialKind: ContactKind;
};

const neverChanges = () => () => {};
const nothing = () => null;

/** 書いたことになる欄。種類や対象のページを選ぶだけでは、書き始めていない */
const WRITTEN_FIELDS = new Set(['name', 'contact', 'body']);

/**
 * 通信が切れたときなど、送った先から結果が返らないときも、書いた値を残して失敗にする（FR-019）。
 * 投げたままにすると、画面全体がエラーの画面に替わる
 */
const keepValuesOnError =
  (action: ContactFormInput['action']): ContactFormInput['action'] =>
  async (previous, formData) => {
    try {
      return await action(previous, formData);
    } catch {
      const { values, confirmedContact } = readContactForm(formData);
      return {
        status: 'failed',
        values,
        isConfirmed: isContactConfirmed(values, confirmedContact),
      };
    }
  };

/**
 * 問い合わせの動き（specs/006-contact）。画面の形と言葉は持たない。
 *
 * `values` は入力の初めの値（`defaultValue`・`defaultChecked`）に渡す。React は送り終えたフォームを
 * 初めの値に戻すので、送られた値を初めの値として描き直し、書いた値を残す
 */
export const useContactForm = ({ action, page: givenPage, initialKind }: ContactFormInput) => {
  // サーバーで描くときは Server Action をそのまま渡す。包むと、JavaScript なしで送れる形にならない
  const [result, submit, isPending] = useActionState(
    typeof window === 'undefined' ? action : keepValuesOnError(action),
    null,
  );
  const values: ContactValues =
    result && result.status !== 'sent'
      ? result.values
      : { kind: initialKind, name: '', contact: '', body: '', page: givenPage, withPage: true };
  const [kind, setKind] = useState<ContactKind>(values.kind);
  const hasStarted = useRef(false);

  // 職務経歴書の識別子は URL に無いので、入口が残した経路を読む
  const isResume = parseContactPage(givenPage)?.type === 'resume';
  const resumePage = useSyncExternalStore(
    isResume ? keepResumePage : neverChanges,
    isResume ? takeResumePage : nothing,
    nothing,
  );
  const page = resumePage ?? givenPage;
  const ref = parseContactPage(page);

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
    /** 対象のページへ戻る経路。戻れるページが分からなければトップ */
    backPath: ref === null || (ref.type === 'resume' && ref.slug === null) ? routes.home : page,
    /**
     * 訪問者が確かめた連絡先。`confirmedContact` の名前で送る。書き換えて送ると、もう一度確かめる。
     * 確かめる前は null
     */
    confirmedContact:
      result?.status === 'confirm' || (result?.status === 'failed' && result.isConfirmed)
        ? values.contact
        : null,
    /** フォームの `onInput` に渡す */
    onInput: (event: FormEvent<HTMLFormElement>) => {
      const { name } = event.target as HTMLInputElement | HTMLTextAreaElement;
      if (hasStarted.current || !WRITTEN_FIELDS.has(name)) return;
      hasStarted.current = true;
      recordContactOperation(CONTACT_OPERATIONS.start, { page, kind });
    },
    onSelectDm: () => recordContactOperation(CONTACT_OPERATIONS.selectDm, { page, kind }),
    onSelectForm: () => recordContactOperation(CONTACT_OPERATIONS.selectForm, { page, kind }),
  };
};
