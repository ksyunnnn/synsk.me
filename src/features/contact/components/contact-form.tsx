'use client';

import { useEffect, useRef } from 'react';
import {
  useContactForm,
  type ContactFormInput,
} from '@/features/contact/components/use-contact-form';
import {
  isContactFieldRequired,
  parseContactPage,
  type ContactField,
} from '@/features/contact/domain/contact';
import { DM_ACCOUNTS } from '@/features/contact/domain/dm';
import { TypedTextarea } from '@/shared/components/typed-textarea';
import { routes } from '@/shared/routes';

/**
 * 問い合わせの動き（use-contact-form.ts）がつながっていることを確かめるための仮の画面。並び・言葉・
 * 見た目は設計したものではないので、画面設計の元にしない。画面を作るときに置き換える
 */
export const ContactForm = (input: ContactFormInput) => {
  const form = useContactForm(input);
  const { result, values, errors, kind, page } = form;
  const outcomeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!result) return;
    const invalid = document.querySelector<HTMLElement>('#contact-form [aria-invalid="true"]');
    (invalid ?? outcomeRef.current)?.focus();
  }, [result]);

  const outcome = result && (
    <div ref={outcomeRef} tabIndex={-1} role={result.status === 'sent' ? 'status' : 'alert'}>
      status: {result.status}
      {(result.status === 'sent' || result.status === 'confirm') &&
        ` / contact: ${result.values.contact}`}
    </div>
  );
  const links = (
    <>
      {DM_ACCOUNTS.map(({ service, href }) => (
        <div key={service}>
          <a href={href} target="_blank" rel="noopener noreferrer" onClick={form.onSelectDm}>
            dm: {service}
          </a>
        </div>
      ))}
      <div>
        <a href={parseContactPage(page) ? page : routes.home}>page</a>
      </div>
      <div>
        <a href={routes.privacy}>privacy</a>
      </div>
    </>
  );

  if (result?.status === 'sent')
    return (
      <>
        {outcome}
        {links}
      </>
    );

  const fieldProps = (field: ContactField) => ({
    id: `contact-${field}`,
    name: field,
    defaultValue: values[field],
    'aria-required': isContactFieldRequired(kind, field),
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `contact-${field}-error` : undefined,
    className: 'border',
  });
  const labelOf = (field: ContactField) => (
    <>
      <label htmlFor={`contact-${field}`}>{field}</label>
      {isContactFieldRequired(kind, field) && ' required '}
      {errors[field] && <span id={`contact-${field}-error`}> error: {errors[field]} </span>}
    </>
  );

  return (
    <>
      <form id="contact-form" action={form.submit} noValidate onInput={form.onStart}>
        {(['inquiry', 'feedback'] as const).map((value) => (
          <div key={value}>
            <label>
              <input
                type="radio"
                name="kind"
                value={value}
                defaultChecked={values.kind === value}
                onChange={() => form.setKind(value)}
              />
              kind: {value}
            </label>
          </div>
        ))}
        <input type="hidden" name="page" value={page} />
        <div>
          <label>
            <input type="checkbox" name="withPage" defaultChecked={values.withPage} />
            withPage: {input.pageTitle ?? 'null'}
          </label>
        </div>
        <div>
          {labelOf('name')}
          <input {...fieldProps('name')} autoComplete="name" />
        </div>
        <div>
          {labelOf('contact')}
          <input {...fieldProps('contact')} />
        </div>
        <div>
          {labelOf('body')}
          <TypedTextarea {...fieldProps('body')} />
        </div>
        {/* 人には見えず、読み上げとキーボードでも通らない欄。埋めて送るのは自動のプログラムだけ */}
        <div hidden>
          <input name="website" tabIndex={-1} autoComplete="off" aria-label="website" />
        </div>
        {outcome}
        <button
          type="submit"
          disabled={form.isPending}
          className="border"
          {...(form.confirmedContact === null
            ? {}
            : { name: 'confirmedContact', value: form.confirmedContact })}
        >
          submit
        </button>
      </form>
      <div>
        <a href="#contact-form" onClick={form.onSelectForm}>
          form
        </a>
      </div>
      {links}
    </>
  );
};
