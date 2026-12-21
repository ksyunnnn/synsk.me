import { normalizeNewlines } from '@/shared/domain/newlines';
import { isSlug } from '@/shared/domain/slug';
import { routes } from '@/shared/routes';

/** 問い合わせ（specs/006-contact）の型と、値だけで決まる計算 */

/** inquiry は相談、feedback は感想 */
export type ContactKind = 'inquiry' | 'feedback';

export type ContactField = 'name' | 'contact' | 'body';
export type ContactError = 'required' | 'too-long';

/**
 * 訪問者が書いた値と、どこから来たか。`page` は入口から届いた経路で、直接開いたときは空。
 * `withPage` は対象のページを添えるかで、訪問者が外したら偽（FR-013）
 */
export type ContactValues = Record<ContactField, string> & {
  kind: ContactKind;
  page: string;
  withPage: boolean;
};

const readText = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === 'string' ? normalizeNewlines(value) : '';
};

/** 連絡先が書いてあれば、返事を待つ相談。無ければ感想 */
export const kindOfContact = (contact: string): ContactKind =>
  contact.trim() === '' ? 'feedback' : 'inquiry';

/** フォームの値を、改行を揃えて読む。送った先と、送れなかったブラウザの両方で使う */
export const readContactForm = (
  formData: FormData,
): { values: ContactValues; confirmedContact: string | null; trap: string } => ({
  values: {
    kind: kindOfContact(readText(formData, 'contact')),
    name: readText(formData, 'name'),
    contact: readText(formData, 'contact'),
    body: readText(formData, 'body'),
    page: readText(formData, 'page'),
    withPage: formData.has('withPage'),
  },
  // 確かめる前は欄が無い。連絡先を書かずに確かめたときは空の値で届く
  confirmedContact: formData.has('confirmedContact')
    ? readText(formData, 'confirmedContact')
    : null,
  trap: readText(formData, 'website'),
});

/**
 * 訪問者が、送る前に連絡先を確かめたか（FR-010）。連絡先が無いときは、返事ができないことを確かめる。
 * 確かめた後に書き換えたら、もう一度確かめる
 */
export const isContactConfirmed = (values: ContactValues, confirmedContact: string | null) =>
  confirmedContact === values.contact;

/** 文字数の上限（FR-011） */
export const CONTACT_MAX_LENGTH: Record<ContactField, number> = {
  name: 100,
  contact: 200,
  body: 5000,
};

/** 対象のページの指し方。`slug` が null の職務経歴書は、どれかが分からない */
export type ContactPageRef =
  | { type: 'home' | 'about' }
  | { type: 'project' | 'note' | 'life-event'; slug: string }
  | { type: 'resume'; slug: string | null }
  | { type: 'lab'; path: string };

/** 訪問者が読めることを確かめた、対象のページ。`path` が null なら URL が分からない */
export type ContactPage = { type: ContactPageRef['type']; title: string; path: string | null };

/** どこから来たか（FR-020） */
export type ContactSource =
  { status: 'page'; page: ContactPage } | { status: 'direct' | 'removed' | 'unverified' };

export type ContactSourceType = ContactPageRef['type'] | 'direct' | 'removed' | 'unverified';

const SLUG_PAGES = {
  projects: 'project',
  notes: 'note',
  'life-events': 'life-event',
  resume: 'resume',
} as const;

/** 公開ページの経路を読む。公開ページの形でなければ null */
export const parseContactPage = (path: string): ContactPageRef | null => {
  if (path === routes.home) return { type: 'home' };
  if (path === routes.about) return { type: 'about' };
  if (path === RESUME_PATH) return { type: 'resume', slug: null };
  if (path === routes.lab || path.startsWith(`${routes.lab}/`)) return { type: 'lab', path };
  const [, collection = '', slug = '', ...rest] = path.split('/');
  if (!Object.hasOwn(SLUG_PAGES, collection) || rest.length > 0 || !isSlug(slug)) return null;
  return { type: SLUG_PAGES[collection as keyof typeof SLUG_PAGES], slug };
};

/** 識別子を落とした、職務経歴書の経路 */
const RESUME_PATH = '/resume';

/**
 * 入口から問い合わせ画面へ進む経路。職務経歴書の識別子は載せない（FR-016）。入口の部品が、
 * ブラウザの中で別に渡す（components/contact-entry.tsx）
 */
export const contactHref = (path: string) => {
  const from = parseContactPage(path)?.type === 'resume' ? RESUME_PATH : path;
  return `${routes.contact}?${new URLSearchParams({ from })}`;
};

/** 入口を押したときに見込む種類。note と実験ページは感想、ほかは相談（操作の記録に使う） */
export const defaultKindOf = (page: ContactPageRef | null): ContactKind =>
  page?.type === 'note' || page?.type === 'lab' ? 'feedback' : 'inquiry';

const REQUIRED: Record<ContactKind, readonly ContactField[]> = {
  inquiry: ['contact', 'body'],
  feedback: ['body'],
};

export const isContactFieldRequired = (kind: ContactKind, field: ContactField) =>
  REQUIRED[kind].includes(field);

/** 直す欄と理由。無ければ空（FR-006・FR-009・FR-011） */
export const validateContact = (
  values: ContactValues,
): Partial<Record<ContactField, ContactError>> => {
  const errors: Partial<Record<ContactField, ContactError>> = {};
  for (const field of ['name', 'contact', 'body'] as const) {
    if (values[field].length > CONTACT_MAX_LENGTH[field]) errors[field] = 'too-long';
    else if (isContactFieldRequired(values.kind, field) && values[field].trim() === '')
      errors[field] = 'required';
  }
  return errors;
};

/** 紛らわしい文字（0・O・1・I・L・U）を除いた 30 種類（FR-029） */
const REFERENCE_LETTERS = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

/** 照合 ID。`random` は 0 以上 1 未満の値を返す */
export const createReference = (random: () => number): string =>
  Array.from(
    { length: 4 },
    () => REFERENCE_LETTERS[Math.floor(random() * REFERENCE_LETTERS.length)],
  ).join('');

/**
 * 宛先を 1 つだけ持つメールアドレスの形。返信先に使えるかを見る（FR-021・FR-023）。無効な返信先は
 * メール全体を送れなくしうるので、外れたら返信先に使わない。連絡先は本文に入る
 */
const EMAIL =
  /^[\w!#$%&'*+/=?^`{|}~-]+(?:\.[\w!#$%&'*+/=?^`{|}~-]+)*@(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}$/i;

export type ContactMail = { subject: string; text: string; replyTo: string | null };

const KIND_LABELS: Record<ContactKind, string> = { inquiry: '相談', feedback: '感想' };

const SOURCE_TEXTS = {
  direct: '問い合わせ画面を直接開いた',
  removed: '訪問者が外した',
  unverified: '確かめられなかった',
} as const;

const sourceText = (source: ContactSource, origin: string) => {
  if (source.status !== 'page') return SOURCE_TEXTS[source.status];
  const { title, path } = source.page;
  return `${title}\n${path === null ? '（URL は分からなかった）' : new URL(path, origin).href}`;
};

/** オーナーへ送るメール（FR-020・FR-021・FR-030）。件名に、訪問者が書いた値を入れない */
export const buildContactMail = (
  values: ContactValues,
  source: ContactSource,
  { reference, origin }: { reference: string; origin: string },
): ContactMail => {
  const about =
    source.status === 'page' ? `「${source.page.title.replace(/\s+/g, ' ')}」について ` : '';
  const contact = values.contact.trim();
  return {
    subject: `【${KIND_LABELS[values.kind]}】${about}[${reference}]`,
    text: [
      `種類: ${KIND_LABELS[values.kind]}`,
      `名前: ${values.name.trim() || '（書かれていない）'}`,
      `連絡先: ${contact || '（書かれていない）'}`,
      `対象のページ: ${sourceText(source, origin)}`,
      '',
      values.body,
    ].join('\n'),
    replyTo: EMAIL.test(contact) ? contact : null,
  };
};
