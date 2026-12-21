import {
  buildContactMail,
  isContactConfirmed,
  needsContactConfirmation,
  parseContactPage,
  validateContact,
  type ContactError,
  type ContactField,
  type ContactMail,
  type ContactPage,
  type ContactPageRef,
  type ContactSource,
  type ContactValues,
} from '@/features/contact/domain/contact';
import type {
  DeliveryOutcome,
  DeliveryRepository,
  RejectionReason,
} from '@/features/contact/domain/delivery-repository';

export type ContactDeps = {
  /** 送り手ごとの上限の内か。数えられなければ偽 */
  allowSend: (senderKey: string) => Promise<boolean>;
  /** 止めた送信を記録してよいか。`allowSend` とは別に、送り手ごとに数える。数えられなければ偽 */
  allowReject: (senderKey: string | null) => Promise<boolean>;
  /** 訪問者が読めるページなら、題名と経路。読めなければ null */
  resolvePage: (ref: ContactPageRef) => Promise<ContactPage | null>;
  deliveries: DeliveryRepository;
  /** メールを送る。送れなくても投げない */
  sendMail: (mail: ContactMail) => Promise<DeliveryOutcome>;
  origin: string;
};

export type ContactSubmission = {
  values: ContactValues;
  /** 訪問者が確かめた連絡先（FR-010）。まだ確かめていなければ空 */
  confirmedContact: string;
  /** 人には見えない欄の値。自動のプログラムだけが埋める（FR-024） */
  trap: string;
  /** 送り手を分ける値。分からなければ null */
  senderKey: string | null;
};

/** 画面に返す結果。送れなかったときは、書いた値を返す（FR-011・FR-019） */
export type ContactResult =
  /** `reference` は照合 ID。連絡先が無ければ、後から足すときに使う */
  | {
      status: 'sent';
      values: Pick<ContactValues, 'contact' | 'page' | 'withPage'>;
      reference: string;
    }
  | {
      status: 'invalid';
      errors: Partial<Record<ContactField, ContactError>>;
      values: ContactValues;
    }
  /** 連絡先を確かめてもらう。まだ送っていない */
  | { status: 'confirm'; values: ContactValues }
  /** `isConfirmed` は、訪問者が連絡先を確かめてから送ったか */
  | { status: 'failed'; values: ContactValues; isConfirmed: boolean };

const resolveSource = async (
  { page: path, withPage }: ContactValues,
  resolvePage: ContactDeps['resolvePage'],
): Promise<ContactSource> => {
  if (path === '') return { status: 'direct' };
  if (!withPage) return { status: 'removed' };
  const ref = parseContactPage(path);
  // 題名を引けなくても、対象のページを添えずに届ける（FR-014）
  const page = ref && (await resolvePage(ref).catch(() => null));
  return page ? { status: 'page', page } : { status: 'unverified' };
};

/**
 * 問い合わせを、オーナーへメールで送る（specs/006-contact）。後から足す連絡先も、同じ流れで送る。
 *
 * 上限の内かを確かめられないときと、送信の記録を作れないときは送らない
 * （docs/SOFTWARE_DESIGN.md の設計原則 2）。送った後に結果を書けなくても、届いているので
 * 送れたと返す。
 *
 * D1 の読み書きは、送り手ごとの上限の内でだけ行う。上限の外では、書いた値だけで決まる結果を返す
 */
export const sendContact = async (
  deps: ContactDeps,
  submission: ContactSubmission,
  now: Date,
): Promise<ContactResult> => {
  const { values, senderKey } = submission;
  const isConfirmed = isContactConfirmed(values, submission.confirmedContact);
  const failed: ContactResult = { status: 'failed', values, isConfirmed };
  const reject = async (reason: RejectionReason) => {
    if (!(await deps.allowReject(senderKey))) return failed;
    const source = await resolveSource(values, deps.resolvePage);
    await deps.deliveries.reject({ source, reason, now }).catch(() => undefined);
    return failed;
  };
  if (submission.trap !== '') return reject('bot');

  const errors = validateContact(values);
  if (Object.keys(errors).length > 0) return { status: 'invalid', errors, values };
  if (needsContactConfirmation(values) && !isConfirmed) return { status: 'confirm', values };

  if (senderKey === null) return reject('sender-unknown');
  if (!(await deps.allowSend(senderKey))) return reject('rate-limited');
  const source = await resolveSource(values, deps.resolvePage);
  let delivery: Awaited<ReturnType<DeliveryRepository['start']>>;
  try {
    delivery = await deps.deliveries.start({ source, now });
  } catch {
    return failed;
  }
  if (!delivery) return reject('daily-limit');

  const outcome = await deps.sendMail(
    buildContactMail(values, source, { reference: delivery.reference, origin: deps.origin }),
  );
  await deps.deliveries.finish(delivery.id, outcome).catch(() => undefined);
  return outcome.status === 'sent'
    ? {
        status: 'sent',
        values: { contact: values.contact, page: values.page, withPage: values.withPage },
        reference: values.followUpOf || delivery.reference,
      }
    : failed;
};
