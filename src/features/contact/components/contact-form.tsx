'use client';

import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CONTACT_COPY as COPY } from '@/features/contact/components/contact-copy';
import {
  useContactForm,
  type ContactFormInput,
} from '@/features/contact/components/use-contact-form';
import { ViewFilm } from '@/features/contact/components/view-film';
import {
  isContactFieldRequired,
  type ContactField,
  type ContactKind,
  type ContactValues,
} from '@/features/contact/domain/contact';
import { DM_ACCOUNTS } from '@/features/contact/domain/dm';
import { TypedTextarea } from '@/shared/components/typed-textarea';
import { routes } from '@/shared/routes';

const FIELDS = ['body', 'name', 'contact'] as const;
type Filled = Record<ContactField, boolean>;
const filledOf = (values: ContactValues): Filled => ({
  body: values.body.trim() !== '',
  name: values.name.trim() !== '',
  contact: values.contact.trim() !== '',
});

/** 高さを中身に合わせる */
const fitHeight = (area: HTMLTextAreaElement) => {
  area.style.height = 'auto';
  area.style.height = `${area.scrollHeight}px`;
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

/**
 * 問い合わせ画面（specs/006-contact）。トップの紙面の延長として、カードと同じ紙に書く。視界は書いている紙に
 * ピントが合い、必須の欄がそろうと「送る」が暗い紙になる。動きは use-contact-form.ts、言葉は contact-copy.ts が持つ
 */
export const ContactForm = ({ latin, ...input }: ContactFormInput & { latin: string }) => {
  const form = useContactForm(input);
  const { result, values, errors, kind, page } = form;
  const outcomeRef = useRef<HTMLDivElement>(null);
  const selectedForm = useRef(false);

  // 送った結果が返るたびに、書けている欄を値から数え直す
  const [seen, setSeen] = useState(result);
  const [filled, setFilled] = useState(() => filledOf(values));
  if (seen !== result) {
    setSeen(result);
    setFilled(filledOf(values));
  }
  const ready = FIELDS.every((field) => !isContactFieldRequired(kind, field) || filled[field]);

  useEffect(() => {
    if (!result) return;
    const invalid = document.querySelector<HTMLElement>('#contact-form [aria-invalid="true"]');
    const target = invalid ?? outcomeRef.current;
    target?.focus({ preventScroll: true });
    if (result.status === 'sent') window.scrollTo(0, 0);
    else target?.scrollIntoView({ block: 'center' });
  }, [result]);

  if (result?.status === 'sent') {
    const sentKind = result.values.kind;
    return (
      <div className="ct-sent">
        <div ref={outcomeRef} tabIndex={-1} role="status" className="ct-paper outline-none">
          <p className="ct-sent-title">{COPY.sentTitle}</p>
          <p className="mt-[16px] [overflow-wrap:anywhere]">
            {COPY.sent[sentKind](result.values.contact.trim())}
          </p>
        </div>
        <p className="ct-after">
          {sentKind === 'inquiry' && (
            <span className="block">
              DM：<DmLinks onSelect={form.onSelectDm} />
            </span>
          )}
          <a href={form.backPath} className="ct-link">
            {form.backPath === routes.home ? COPY.back.top : COPY.back.page}
          </a>
        </p>
      </div>
    );
  }

  const asking = result?.status === 'confirm';
  const optional = (field: ContactField) => !isContactFieldRequired(kind, field);
  const fieldProps = (field: ContactField) => ({
    id: `contact-${field}`,
    name: field,
    defaultValue: values[field],
    'aria-required': isContactFieldRequired(kind, field),
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby':
      [field === 'contact' && 'contact-contact-hint', errors[field] && `contact-${field}-error`]
        .filter(Boolean)
        .join(' ') || undefined,
    onInput: (event: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => {
      const has = event.currentTarget.value.trim() !== '';
      setFilled((now) => (now[field] === has ? now : { ...now, [field]: has }));
    },
    className: 'ct-area',
  });
  const group = (field: ContactField, control: ReactNode, hint?: string) => (
    <div className={`ct-paper ct-${field}`} data-see>
      <label htmlFor={`contact-${field}`} className="ct-label">
        {COPY.labels[field]}
        {optional(field) && <span className="ct-optional">{COPY.optional}</span>}
      </label>
      {control}
      {hint && (
        <p id={`contact-${field}-hint`} className="ct-hint">
          {hint}
        </p>
      )}
      {errors[field] && (
        <p id={`contact-${field}-error`} className="ct-error">
          {COPY.errors[errors[field]][field]}
        </p>
      )}
    </div>
  );

  return (
    <>
      <form
        id="contact-form"
        action={form.submit}
        noValidate
        onInput={form.onInput}
        onFocus={() => {
          if (selectedForm.current) return;
          selectedForm.current = true;
          form.onSelectForm();
        }}
        className="ct-form"
      >
        <p aria-hidden className={`ct-mark ct-press ${latin}`}>
          CONTACT
        </p>

        <fieldset className="ct-kinds">
          <legend className="sr-only">{COPY.kindLegend}</legend>
          {(['inquiry', 'feedback'] as const satisfies readonly ContactKind[]).map((value) => (
            <label key={value} className="ct-kind">
              <input
                type="radio"
                name="kind"
                value={value}
                defaultChecked={values.kind === value}
                onChange={() => form.setKind(value)}
                className="sr-only"
              />
              {COPY.kinds[value]}
            </label>
          ))}
        </fieldset>

        <p className="ct-lead">
          {kind === 'inquiry' ? (
            <>
              {COPY.lead.inquiry.before}
              <DmLinks onSelect={form.onSelectDm} />
              {COPY.lead.inquiry.after}
            </>
          ) : (
            COPY.lead.feedback
          )}
        </p>

        <input type="hidden" name="page" value={page} />
        {input.pageTitle === null ? (
          // 題名を引けなかったときは、外す選択肢を出さない。送った先が、確かめられなかったと記録する
          <input type="hidden" name="withPage" value="on" />
        ) : (
          <label className="ct-about">
            <input type="checkbox" name="withPage" defaultChecked={values.withPage} />
            {COPY.about(input.pageTitle)}
          </label>
        )}

        <h1 className="ct-title">{COPY.title[kind]}</h1>
        {group(
          'body',
          <TypedTextarea
            {...fieldProps('body')}
            rows={4}
            placeholder={COPY.placeholder[kind]}
            onInput={(event) => {
              fitHeight(event.currentTarget);
              fieldProps('body').onInput(event);
            }}
          />,
        )}
        {group('name', <input {...fieldProps('name')} autoComplete="name" />)}
        <div className="ct-contact-wrap">
          {group('contact', <input {...fieldProps('contact')} />, COPY.contactHint)}
          {asking && (
            <div ref={outcomeRef} tabIndex={-1} role="alert" className="ct-confirm outline-none">
              {COPY.confirm.before}
              <span className="font-normal break-all">{values.contact}</span>
              {COPY.confirm.after}{' '}
              <button
                type="button"
                className="ct-link min-h-[44px] cursor-pointer px-[6px]"
                onClick={() => {
                  const field = document.querySelector<HTMLInputElement>('#contact-contact');
                  field?.focus();
                  field?.select();
                }}
              >
                {COPY.fix}
              </button>
            </div>
          )}
        </div>

        {/* 人には見えず、読み上げとキーボードでも通らない欄。埋めて送るのは自動のプログラムだけ */}
        <div hidden>
          <input name="website" tabIndex={-1} autoComplete="off" aria-label="website" />
        </div>

        {result?.status === 'failed' && (
          <div ref={outcomeRef} tabIndex={-1} role="alert" className="ct-failed outline-none">
            {COPY.failed}
            <span className="mt-[6px] block">
              DM：<DmLinks onSelect={form.onSelectDm} />
            </span>
          </div>
        )}

        <div className="ct-send-wrap" data-see="send">
          <button
            type="submit"
            disabled={form.isPending}
            data-ready={ready ? '1' : '0'}
            style={{ '--ready': ready ? 1 : 0 } as CSSProperties}
            className="ct-send"
            {...(form.confirmedContact === null
              ? {}
              : { name: 'confirmedContact', value: form.confirmedContact })}
          >
            <span>
              {form.isPending ? COPY.send.pending : asking ? COPY.send.confirm : COPY.send.write}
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
