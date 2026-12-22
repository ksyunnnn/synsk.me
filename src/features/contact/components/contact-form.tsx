'use client';

import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/ssr/ArrowCounterClockwise';
import { ArrowUpRightIcon } from '@phosphor-icons/react/dist/ssr/ArrowUpRight';
import { XIcon } from '@phosphor-icons/react/dist/ssr/X';
import { Fragment, useEffect, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { CONTACT_COPY as COPY } from '@/features/contact/components/contact-copy';
import {
  useContactForm,
  type ContactFormInput,
} from '@/features/contact/components/use-contact-form';
import { ViewFilm } from '@/features/contact/components/view-film';
import type { ContactResult } from '@/features/contact/application/send-contact';
import type { ContactField, ContactValues } from '@/features/contact/domain/contact';
import { DM_ACCOUNTS } from '@/features/contact/domain/dm';
import { paperGrain, paperSeed } from '@/shared/components/paper-grain';
import { TypedTextarea } from '@/shared/components/typed-textarea';
import { routes } from '@/shared/routes';

type Form = ReturnType<typeof useContactForm>;

const FIELDS = ['body', 'name', 'contact'] as const satisfies readonly ContactField[];

const isField = (name: string): name is ContactField =>
  (FIELDS as readonly string[]).includes(name);
const filledOf = (values: ContactValues) =>
  new Set(FIELDS.filter((field) => values[field].trim() !== ''));

/** 高さを中身に合わせる */
const fit = (element: HTMLTextAreaElement) => {
  element.style.height = 'auto';
  element.style.height = `${element.scrollHeight}px`;
};
const fitHeight = ({ currentTarget }: FormEvent<HTMLTextAreaElement>) => fit(currentTarget);

/** 開いたときに本文の欄へ入る画面。マウスなどで操作する広い画面。976px は design/DESIGN.md の spacing.lg.breakpoint の写し */
const OPEN_FOCUS_MEDIA = '(hover: hover) and (pointer: fine) and (min-width: 976px)';

/** トップのカードと同じ、紙のざらつき。紙ごとに模様を変える */
const Grain = ({ seed }: { seed: string }) => (
  <span aria-hidden className="ct-grain" style={paperGrain(paperSeed(seed), 'light')} />
);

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
 * 連絡先を後から足す。連絡先を書かずに送ったときだけ出す。送った問い合わせの照合 ID を付けて、
 * 連絡先だけを送る。直す欄があれば、描き直した後にその欄へフォーカスを移す
 */
const LaterContact = ({
  form,
  reference,
  withPage,
  later,
}: {
  form: Form;
  reference: string;
  withPage: boolean;
  later: Exclude<ContactResult, { status: 'sent' }> | null;
}) => {
  const error = later?.status === 'invalid' ? later.errors.contact : undefined;
  useEffect(() => {
    if (later) document.getElementById('contact-later')?.focus();
  }, [later]);
  return (
    <form action={form.submit} className="ct-later">
      <p>{COPY.later}</p>
      <input type="hidden" name="followUpOf" value={reference} />
      <input type="hidden" name="page" value={form.page} />
      {withPage && <input type="hidden" name="withPage" value="on" />}
      <div className="ct-paper">
        <Grain seed="later" />
        <label htmlFor="contact-later" className="ct-label">
          {COPY.labels.contact}
        </label>
        <input
          id="contact-later"
          name="contact"
          defaultValue={later?.values.contact}
          placeholder={COPY.contactPlaceholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'contact-later-error' : undefined}
          className="ct-area"
        />
        {error && (
          <p id="contact-later-error" className="ct-error">
            {COPY.errors[error].contact}
          </p>
        )}
      </div>
      {later?.status === 'failed' && (
        <p role="alert" className="ct-failed">
          {COPY.failed}
        </p>
      )}
      <button type="submit" disabled={form.isPending} data-ready="1" className="ct-send">
        <span>{form.isPending ? COPY.send.pending : COPY.send.write}</span>
      </button>
    </form>
  );
};

/**
 * 送り終えた後。届いたことと、連絡先があれば返事の期限を出す（FR-017・FR-018）。連絡先が無ければ、
 * 後から足せる。`later` は、後から足そうとして送れなかった結果
 */
const Sent = ({
  form,
  reference,
  contact,
  withPage,
  later,
}: {
  form: Form;
  reference: string;
  contact: string;
  withPage: boolean;
  later: Exclude<ContactResult, { status: 'sent' }> | null;
}) => (
  <div className="ct-sent">
    <div role="status" className="ct-paper">
      <Grain seed="sent" />
      <h1 className="ct-sent-title">{COPY.sentTitle}</h1>
      <p className="mt-[16px] [overflow-wrap:anywhere]">
        {contact === '' ? COPY.sent.withoutContact : COPY.sent.withContact(contact)}
      </p>
    </div>
    {contact === '' && (
      <LaterContact form={form} reference={reference} withPage={withPage} later={later} />
    )}
    <p className="ct-after">
      {contact !== '' && (
        <span className="block">
          DM：
          <DmLinks onSelect={form.onSelectDm} />
        </span>
      )}
      <a href={form.backPath} className="ct-link">
        {form.backPath === routes.home ? COPY.back.top : COPY.back.page}
      </a>
    </p>
  </div>
);

/**
 * 書く所。送った結果が返るたびに描き直す（呼び手が key を変える）。描き直したら、直す欄か、確かめる・送れなかった
 * ときは「送る」へフォーカスを移す。確かめる文と送れなかった案内は、role="alert" で読み上げる
 */
const Writing = ({
  form,
  pageTitle,
  pagePath,
  latin,
  onSelectForm,
}: {
  form: Form;
  pageTitle: string | null;
  pagePath: string | null;
  latin: string;
  onSelectForm: () => void;
}) => {
  const { result, values, errors, page } = form;
  const [filled, setFilled] = useState(() => filledOf(values));
  const [withPage, setWithPage] = useState(values.withPage);
  // 職務経歴書は識別子を URL に出さないので、サーバーには経路が分からない。画面が覚えている経路でつなぐ（FR-016）
  const pageHref = pagePath ?? (page.startsWith(routes.resume('')) ? page : null);
  // 外す・戻すの後は、反対の操作へフォーカスを移す。キーボードでもすぐに元に戻せる
  const toggleWithPage = (next: boolean) => {
    flushSync(() => setWithPage(next));
    document.getElementById(next ? 'contact-ref-remove' : 'contact-ref-restore')?.focus();
  };
  // 必須は本文だけ。連絡先を書くと、返事を待つ相談になる（domain/contact.ts の kindOfContact）
  const ready = filled.has('body');
  const awaitsReply = filled.has('contact');
  const asking = result?.status === 'confirm';
  const failed = result?.status === 'failed';
  const firstInvalid = FIELDS.find((field) => errors[field]);
  const focusTarget = firstInvalid
    ? `contact-${firstInvalid}`
    : asking || failed
      ? 'contact-send'
      : null;

  // 送った結果で描き直すと、書いた本文が戻る。戻った本文が隠れないよう、描いた直後に高さを合わせる
  useEffect(() => {
    const body = document.getElementById('contact-body');
    if (body instanceof HTMLTextAreaElement) fit(body);
  }, []);

  useEffect(() => {
    // 開いたときは、マウスで操作する広い画面だけ、すぐ書けるよう本文の欄に入る。キーボードが画面を隠すスマホでは入らない
    const opening = result === null && matchMedia(OPEN_FOCUS_MEDIA).matches;
    const target = focusTarget ?? (opening ? 'contact-body' : null);
    if (target) document.getElementById(target)?.focus();
  }, [focusTarget, result]);

  const fieldProps = (field: ContactField) => ({
    id: `contact-${field}`,
    name: field,
    defaultValue: values[field],
    'aria-required': field === 'body',
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `contact-${field}-error` : undefined,
    className: 'ct-area',
  });
  const label = (field: ContactField) => (
    <label htmlFor={`contact-${field}`} className="ct-label">
      {COPY.labels[field]}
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
        // 開いたときに本文の欄へフォーカスを移すので、フォーカスでは数えない。押すか打ったときに数える
        onPointerDownCapture={onSelectForm}
        onKeyDownCapture={onSelectForm}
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
        ) : withPage ? (
          // リンクカード。書きかけを残したまま見返せるよう、別のタブで開く
          <section aria-label={COPY.about.label} className="ct-about ct-paper">
            <Grain seed="ref" />
            <input type="hidden" name="withPage" value="on" />
            {pageHref === null ? (
              <span className="ct-ref">
                <span className="ct-ref-title">{pageTitle}</span>
              </span>
            ) : (
              <a href={pageHref} target="_blank" rel="noopener" className="ct-ref">
                <span className="ct-ref-title">{pageTitle}</span>
                <ArrowUpRightIcon aria-hidden className="ct-ref-mark" />
                <span className="sr-only">{COPY.about.newTab}</span>
              </a>
            )}
            <button
              type="button"
              id="contact-ref-remove"
              aria-label={COPY.aboutRemove(pageTitle)}
              className="ct-about-remove"
              onClick={() => toggleWithPage(false)}
            >
              <XIcon aria-hidden />
            </button>
          </section>
        ) : (
          // 外した後も、同じ場所・同じ高さで戻せる。紙が無いことで、添えていないと分かる
          <button
            type="button"
            id="contact-ref-restore"
            aria-label={COPY.aboutRestore}
            className="ct-about ct-about-restore"
            onClick={() => toggleWithPage(true)}
          >
            <ArrowCounterClockwiseIcon aria-hidden />
          </button>
        )}

        <div className="ct-paper ct-body" data-see>
          <Grain seed="body" />
          {label('body')}
          <TypedTextarea {...fieldProps('body')} rows={4} onInput={fitHeight} />
          {error('body')}
        </div>
        <div className="ct-paper ct-name" data-see>
          <Grain seed="name" />
          {label('name')}
          <input {...fieldProps('name')} autoComplete="name" />
          {error('name')}
        </div>
        <div className="ct-contact-wrap">
          <div className="ct-paper" data-see>
            <Grain seed="contact" />
            {label('contact')}
            <input {...fieldProps('contact')} placeholder={COPY.contactPlaceholder} />
            {error('contact')}
          </div>
          {awaitsReply && !asking && <p className="ct-reply">{COPY.replyNote}</p>}
          {asking && (
            <p role="alert" className="ct-confirm">
              {COPY.confirm.before}
              <span className="font-normal break-all">{values.contact}</span>
              {COPY.confirm.after} {/* 連絡先の欄へ移る。押すと欄にフォーカスが入る */}
              <a href="#contact-contact" className="ct-link">
                {COPY.fix}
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

  const { result } = form;
  if (result?.status === 'sent')
    return (
      <Sent
        key={attempts.count}
        form={form}
        reference={result.reference}
        contact={result.values.contact.trim()}
        withPage={result.values.withPage}
        later={null}
      />
    );
  // 後から足す連絡先を送れなかったときは、送った後の画面のまま直してもらう
  if (result && result.values.followUpOf !== '')
    return (
      <Sent
        key={attempts.count}
        form={form}
        reference={result.values.followUpOf}
        contact=""
        withPage={result.values.withPage}
        later={result}
      />
    );
  return (
    <Writing
      key={attempts.count}
      form={form}
      pageTitle={input.pageTitle}
      pagePath={input.pagePath}
      latin={latin}
      onSelectForm={() => {
        if (selectedForm) return;
        setSelectedForm(true);
        form.onSelectForm();
      }}
    />
  );
};
