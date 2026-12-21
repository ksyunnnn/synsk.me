'use client';

import { Fragment, useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { CONTACT_COPY as COPY } from '@/features/contact/components/contact-copy';
import {
  useContactForm,
  type ContactFormInput,
} from '@/features/contact/components/use-contact-form';
import { ViewFilm } from '@/features/contact/components/view-film';
import type { ContactResult } from '@/features/contact/application/send-contact';
import type { ContactField, ContactValues } from '@/features/contact/domain/contact';
import { DM_ACCOUNTS } from '@/features/contact/domain/dm';
import { TypedTextarea } from '@/shared/components/typed-textarea';
import { routes } from '@/shared/routes';

type Form = ReturnType<typeof useContactForm>;

const FIELDS = ['body', 'name', 'contact'] as const satisfies readonly ContactField[];

const isField = (name: string): name is ContactField =>
  (FIELDS as readonly string[]).includes(name);
const filledOf = (values: ContactValues) =>
  new Set(FIELDS.filter((field) => values[field].trim() !== ''));

/** 高さを中身に合わせる */
const fitHeight = ({ currentTarget }: FormEvent<HTMLTextAreaElement>) => {
  currentTarget.style.height = 'auto';
  currentTarget.style.height = `${currentTarget.scrollHeight}px`;
};

const DmLinks = ({ onSelect }: { onSelect: () => void }) =>
  DM_ACCOUNTS.map(({ service, href }, index) => (
    <Fragment key={service}>
      {index > 0 && COPY.dmJoin}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onSelect}
        className="ct-link"
      >
        {COPY.dmNames[service]}
      </a>
    </Fragment>
  ));

/** 送り終えた後。届いたことと、連絡先があれば返事の期限を出す（FR-017・FR-018） */
const Sent = ({ form, result }: { form: Form; result: ContactResult & { status: 'sent' } }) => {
  const contact = result.values.contact.trim();
  return (
    <div className="ct-sent">
      <div role="status" className="ct-paper">
        <h1 className="ct-sent-title">{COPY.sentTitle}</h1>
        <p className="mt-[16px] [overflow-wrap:anywhere]">
          {contact === '' ? COPY.sent.withoutContact : COPY.sent.withContact(contact)}
        </p>
      </div>
      <p className="ct-after">
        <span className="block">
          DM：
          <DmLinks onSelect={form.onSelectDm} />
        </span>
        <a href={form.backPath} className="ct-link">
          {form.backPath === routes.home ? COPY.back.top : COPY.back.page}
        </a>
      </p>
    </div>
  );
};

/**
 * 書く所。送った結果が返るたびに描き直す（呼び手が key を変える）。描き直したら、直す欄か、確かめる・送れなかった
 * ときは「送る」へフォーカスを移す。確かめる文と送れなかった案内は、role="alert" で読み上げる
 */
const Writing = ({
  form,
  pageTitle,
  latin,
  onSelectForm,
}: {
  form: Form;
  pageTitle: string | null;
  latin: string;
  onSelectForm: () => void;
}) => {
  const { result, values, errors, page } = form;
  const [filled, setFilled] = useState(() => filledOf(values));
  // 必須は本文だけ。連絡先を書くと、返事を待つ相談になる（domain/contact.ts の kindOfContact）
  const ready = filled.has('body');
  const awaitsReply = filled.has('contact');
  const asking = result?.status === 'confirm';
  const hasContact = values.contact.trim() !== '';
  const failed = result?.status === 'failed';
  const firstInvalid = FIELDS.find((field) => errors[field]);
  const focusTarget = firstInvalid
    ? `contact-${firstInvalid}`
    : asking || failed
      ? 'contact-send'
      : null;

  useEffect(() => {
    if (focusTarget) document.getElementById(focusTarget)?.focus();
  }, [focusTarget]);

  const fieldProps = (field: ContactField) => ({
    id: `contact-${field}`,
    name: field,
    defaultValue: values[field],
    'aria-required': field === 'body',
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby':
      [field === 'contact' && 'contact-contact-hint', errors[field] && `contact-${field}-error`]
        .filter(Boolean)
        .join(' ') || undefined,
    className: 'ct-area',
  });
  const label = (field: ContactField) => (
    <label htmlFor={`contact-${field}`} className="ct-label">
      {COPY.labels[field]}
      {field !== 'body' && <span className="ct-optional">{COPY.optional[field]}</span>}
    </label>
  );
  const error = (field: ContactField) => {
    const reason = errors[field];
    return (
      reason && (
        <p id={`contact-${field}-error`} className="ct-error">
          {COPY.errors[reason][field]}
        </p>
      )
    );
  };

  return (
    <>
      <form
        id="contact-form"
        action={form.submit}
        noValidate
        onInput={(event) => {
          form.onInput(event);
          const { name, value } = event.target as HTMLInputElement | HTMLTextAreaElement;
          if (!isField(name) || filled.has(name) === (value.trim() !== '')) return;
          setFilled((now) => {
            const next = new Set(now);
            if (value.trim() === '') next.delete(name);
            else next.add(name);
            return next;
          });
        }}
        onFocus={onSelectForm}
        className="ct-form"
      >
        <p aria-hidden className={`ct-mark ct-press ${latin}`}>
          CONTACT
        </p>

        <p className="ct-lead">
          {COPY.lead.before}
          <DmLinks onSelect={form.onSelectDm} />
          {COPY.lead.after}
        </p>

        <input type="hidden" name="page" value={page} />
        {pageTitle === null ? (
          // 題名を引けなかったときは、外す選択肢を出さない。送った先が、確かめられなかったと記録する
          <input type="hidden" name="withPage" value="on" />
        ) : (
          // 読んでいたページを、引用の紙として本文の上に置く。外すと薄くなり、添えずに送る
          <figure className="ct-quote">
            <figcaption className="ct-quote-label">{COPY.quote.label}</figcaption>
            <blockquote className="ct-quote-title">{pageTitle}</blockquote>
            <label className="ct-quote-keep">
              <input type="checkbox" name="withPage" defaultChecked={values.withPage} />
              {COPY.quote.keep}
            </label>
          </figure>
        )}

        <h1 className="ct-title">{COPY.title}</h1>
        <div className="ct-paper ct-body" data-see>
          {label('body')}
          <TypedTextarea
            {...fieldProps('body')}
            rows={4}
            placeholder={COPY.placeholder}
            onInput={fitHeight}
          />
          {error('body')}
        </div>
        <div className="ct-paper ct-name" data-see>
          {label('name')}
          <input {...fieldProps('name')} autoComplete="name" />
          {error('name')}
        </div>
        <div className="ct-contact-wrap">
          <div className="ct-paper" data-see>
            {label('contact')}
            <input {...fieldProps('contact')} />
            <p id="contact-contact-hint" className="ct-hint">
              {COPY.contactHint}
            </p>
            {error('contact')}
          </div>
          {awaitsReply && !asking && <p className="ct-reply">{COPY.replyNote}</p>}
          {asking && (
            <p role="alert" className="ct-confirm">
              {hasContact ? (
                <>
                  {COPY.confirm.withContact.before}
                  <span className="font-normal break-all">{values.contact}</span>
                  {COPY.confirm.withContact.after}
                </>
              ) : (
                COPY.confirm.withoutContact.text
              )}{' '}
              {/* 連絡先の欄へ移る。押すと欄にフォーカスが入る */}
              <a href="#contact-contact" className="ct-link">
                {hasContact ? COPY.confirm.withContact.fix : COPY.confirm.withoutContact.fix}
              </a>
            </p>
          )}
        </div>

        {/* 人には見えず、読み上げとキーボードでも通らない欄。埋めて送るのは自動のプログラムだけ */}
        <div hidden>
          <input name="website" tabIndex={-1} autoComplete="off" aria-label="website" />
        </div>

        {failed && (
          <div role="alert" className="ct-failed">
            {COPY.failed}
            <span className="mt-[6px] block">
              DM：
              <DmLinks onSelect={form.onSelectDm} />
            </span>
          </div>
        )}

        <div className="ct-send-wrap" data-see="send">
          <button
            type="submit"
            id="contact-send"
            disabled={form.isPending}
            data-ready={ready ? '1' : '0'}
            style={{ '--ready': ready ? 1 : 0 } as CSSProperties}
            className="ct-send"
            {...(form.confirmedContact === null
              ? {}
              : { name: 'confirmedContact', value: form.confirmedContact })}
          >
            <span>
              {form.isPending
                ? COPY.send.pending
                : asking
                  ? COPY.send.confirm[hasContact ? 'withContact' : 'withoutContact']
                  : COPY.send.write}
            </span>
          </button>
        </div>

        <p className="ct-foot">
          <a href={routes.privacy} className="ct-link">
            {COPY.privacy}
          </a>
        </p>
      </form>
      <ViewFilm ready={ready} />
    </>
  );
};

/**
 * 問い合わせ画面（specs/006-contact）。トップの紙面の延長として、カードと同じ紙に書く。視界は書いている紙に
 * ピントが合い、必須の欄がそろうと「送る」が暗い紙になる。動きは use-contact-form.ts、言葉は contact-copy.ts が持つ
 */
export const ContactForm = ({ latin, ...input }: ContactFormInput & { latin: string }) => {
  const form = useContactForm(input);
  // 「フォームを選んだ」は、フォームに初めて触れたときに 1 回だけ残す
  const [selectedForm, setSelectedForm] = useState(false);
  const [attempts, setAttempts] = useState({ result: form.result, count: 0 });
  if (attempts.result !== form.result)
    setAttempts({ result: form.result, count: attempts.count + 1 });

  if (form.result?.status === 'sent') return <Sent form={form} result={form.result} />;
  return (
    <Writing
      key={attempts.count}
      form={form}
      pageTitle={input.pageTitle}
      latin={latin}
      onSelectForm={() => {
        if (selectedForm) return;
        setSelectedForm(true);
        form.onSelectForm();
      }}
    />
  );
};
