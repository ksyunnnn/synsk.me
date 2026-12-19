'use client';

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ContactResult } from '@/features/contact/application/send-contact';
import { recordContactOperation } from '@/features/contact/components/record-operation';
import { readResumePage } from '@/features/contact/components/resume-page';
import {
  CONTACT_MAX_LENGTH,
  isContactFieldRequired,
  parseContactPage,
  type ContactError,
  type ContactField,
  type ContactKind,
  type ContactValues,
} from '@/features/contact/domain/contact';
import { CONTACT_OPERATIONS } from '@/features/contact/domain/contact-operation';
import { DM_ACCOUNTS } from '@/features/contact/domain/dm';
import { TypedTextarea } from '@/shared/components/typed-textarea';
import { routes } from '@/shared/routes';

const FOCUS =
  'rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const LINK = `underline underline-offset-4 ${FOCUS}`;
const CONTROL = `w-full border border-current p-2 ${FOCUS}`;
const BUTTON = `self-start border border-current px-4 py-2 disabled:opacity-45 ${FOCUS}`;

const KIND_LABELS: Record<ContactKind, string> = { inquiry: '相談', feedback: '感想' };

const errorText = (error: ContactError, field: ContactField) =>
  error === 'required'
    ? '入力してください'
    : `${CONTACT_MAX_LENGTH[field].toLocaleString('ja-JP')} 文字以内にしてください`;

const neverChanges = () => () => {};

const DmLinks = ({ onSelect }: { onSelect: () => void }) => (
  <ul className="flex flex-wrap gap-4">
    {DM_ACCOUNTS.map(({ service, href }) => (
      <li key={service}>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
          onClick={onSelect}
        >
          {service}
        </a>
      </li>
    ))}
  </ul>
);

type Props = {
  action: (previous: ContactResult | null, formData: FormData) => Promise<ContactResult>;
  /** 入口から届いた、対象のページの経路。直接開いたときは空 */
  page: string;
  /** 対象のページの題名。確かめられなければ null */
  pageTitle: string | null;
  initialKind: ContactKind;
};

/**
 * 問い合わせの中身（specs/006-contact）。見た目は画面設計で決めるため、機能をつなぐ最小の形に
 * する。JavaScript なしでも送れる。
 *
 * 入力は初めの値だけを渡し、値はブラウザの要素が持つ。React は送り終えたフォームを初めの値に
 * 戻すので、送られた値を初めの値として描き直し、書いた値を残す
 */
export const ContactForm = ({ action, page: givenPage, pageTitle, initialKind }: Props) => {
  const [result, submit, isPending] = useActionState(action, null);
  const kept: ContactValues =
    result && result.status !== 'sent'
      ? result.values
      : {
          kind: initialKind,
          name: '',
          contact: '',
          body: '',
          page: givenPage,
          withPage: true,
        };
  const [kind, setKind] = useState<ContactKind>(kept.kind);
  const outcomeRef = useRef<HTMLDivElement>(null);
  const hasStarted = useRef(false);

  // 職務経歴書の識別子は URL に無いので、入口が残した経路を読む
  const resumePage = useSyncExternalStore(neverChanges, readResumePage, () => null);
  const isResume = parseContactPage(givenPage)?.type === 'resume';
  const page = (isResume && resumePage) || givenPage;

  const status = result?.status;
  useEffect(() => {
    if (!result) return;
    const invalid = document.querySelector<HTMLElement>('#contact-form [aria-invalid="true"]');
    (invalid ?? outcomeRef.current)?.focus();
    if (result.status === 'sent' || result.status === 'failed') {
      recordContactOperation(CONTACT_OPERATIONS[result.status], {
        page,
        kind: result.values.kind,
      });
    }
  }, [result, page]);

  const selectDm = () => recordContactOperation(CONTACT_OPERATIONS.selectDm, { page, kind });

  if (result?.status === 'sent') {
    const back = result.values.kind === 'feedback' && parseContactPage(page) ? page : null;
    return (
      <div ref={outcomeRef} tabIndex={-1} role="status" className="flex flex-col gap-6">
        <h1 className="text-heading-1">届きました</h1>
        {result.values.kind === 'inquiry' && (
          <>
            <p className="[overflow-wrap:anywhere]">
              {result.values.contact} に返信します。3 営業日以内に返事が無いときは、DM
              でも声をかけてください。
            </p>
            <DmLinks onSelect={selectDm} />
          </>
        )}
        <a href={back ?? routes.home} className={`self-start ${LINK}`}>
          {back ? '見ていたページへ戻る' : 'トップへ戻る'}
        </a>
      </div>
    );
  }

  const errors = result?.status === 'invalid' ? result.errors : {};
  const fieldProps = (field: ContactField) => ({
    id: `contact-${field}`,
    name: field,
    defaultValue: kept[field],
    'aria-required': isContactFieldRequired(kind, field),
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `contact-${field}-error` : undefined,
    className: CONTROL,
  });
  const labelOf = (field: ContactField, label: string) => (
    <label htmlFor={`contact-${field}`}>
      {label}
      {isContactFieldRequired(kind, field) ? '（必須）' : '（任意）'}
    </label>
  );
  const errorOf = (field: ContactField) =>
    errors[field] && <p id={`contact-${field}-error`}>{errorText(errors[field], field)}</p>;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-heading-1">お問い合わせ</h1>

      {kind === 'inquiry' && (
        <section aria-labelledby="contact-dm-heading" className="flex flex-col gap-2">
          <h2 id="contact-dm-heading">DM で話す</h2>
          <p>反応が早いかもしれません。</p>
          <DmLinks onSelect={selectDm} />
          <a
            href="#contact-form"
            className={`self-start ${LINK}`}
            onClick={() => recordContactOperation(CONTACT_OPERATIONS.selectForm, { page, kind })}
          >
            フォームで送る
          </a>
        </section>
      )}

      <form
        id="contact-form"
        action={submit}
        noValidate
        className="flex flex-col gap-6"
        onInput={() => {
          if (hasStarted.current) return;
          hasStarted.current = true;
          recordContactOperation(CONTACT_OPERATIONS.start, { page, kind });
        }}
      >
        <fieldset className="flex gap-4">
          <legend>種類</legend>
          {(['inquiry', 'feedback'] as const).map((value) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name="kind"
                value={value}
                defaultChecked={kept.kind === value}
                onChange={() => setKind(value)}
                className={FOCUS}
              />
              {KIND_LABELS[value]}
            </label>
          ))}
        </fieldset>

        {kind === 'inquiry' ? (
          <p>要件が決まっていなくても相談できます。</p>
        ) : (
          <p>感想はサイトに公開しません。</p>
        )}

        <input type="hidden" name="page" value={page} />
        {pageTitle === null ? (
          <input type="hidden" name="withPage" value="on" />
        ) : (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="withPage"
              defaultChecked={kept.withPage}
              className={FOCUS}
            />
            {givenPage === routes.home ? 'トップから' : `『${pageTitle}』について`}
          </label>
        )}

        <div className="flex flex-col gap-1">
          {labelOf('name', '名前')}
          <input {...fieldProps('name')} autoComplete="name" />
          {errorOf('name')}
        </div>
        <div className="flex flex-col gap-1">
          {labelOf('contact', '連絡先')}
          <p id="contact-contact-hint">
            メールアドレスか、SNS のアカウント。SNS はサービス名も書いてください（例: X @example）
          </p>
          <input
            {...fieldProps('contact')}
            aria-describedby={
              errors.contact ? 'contact-contact-hint contact-contact-error' : 'contact-contact-hint'
            }
          />
          {errorOf('contact')}
        </div>
        <div className="flex flex-col gap-1">
          {labelOf('body', '内容')}
          <TypedTextarea {...fieldProps('body')} rows={8} />
          {errorOf('body')}
        </div>

        {/* 人には見えず、読み上げとキーボードでも通らない欄。埋めて送るのは自動のプログラムだけ */}
        <div hidden>
          <input name="website" tabIndex={-1} autoComplete="off" aria-label="空のままにする欄" />
        </div>

        <p>
          名前と連絡先は、返信にだけ使います。
          <a href={routes.privacy} className={LINK}>
            プライバシー
          </a>
        </p>

        {(status === 'confirm' || status === 'failed') && (
          <div ref={outcomeRef} tabIndex={-1} role="alert" className="flex flex-col gap-2">
            {status === 'confirm' ? (
              <>
                <p className="[overflow-wrap:anywhere]">
                  {kept.contact} に返信します。この連絡先で合っていますか？
                </p>
                <a href="#contact-contact" className={`self-start ${LINK}`}>
                  連絡先を直す
                </a>
              </>
            ) : (
              <>
                <p>送れませんでした。書いた内容は残っています。DM でも声をかけられます。</p>
                <DmLinks onSelect={selectDm} />
              </>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className={BUTTON}
          // 確かめた連絡先を一緒に送る。書き換えて送ると、もう一度確かめてもらう
          {...(status === 'confirm' || status === 'failed'
            ? { name: 'confirmedContact', value: kept.contact }
            : {})}
        >
          {isPending
            ? '送っています…'
            : status === 'confirm'
              ? 'この連絡先で送る'
              : status === 'failed'
                ? 'もう一度送る'
                : '送る'}
        </button>
      </form>
    </div>
  );
};
