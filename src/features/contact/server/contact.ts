import 'server-only';

import {
  sendContact,
  type ContactDeps,
  type ContactResult,
  type ContactSubmission,
} from '@/features/contact/application/send-contact';
import { createD1DeliveryRepository } from '@/features/contact/server/d1-delivery-repository';
import { createMailSender } from '@/features/contact/server/send-mail';
import { readEnv } from '@/shared/server/env';
import { readString } from '@/shared/server/form-data';
import { createRateLimiter } from '@/shared/server/rate-limit';

const readSubmission = (formData: FormData, senderKey: string | null): ContactSubmission => ({
  values: {
    kind: readString(formData, 'kind') === 'feedback' ? 'feedback' : 'inquiry',
    name: readString(formData, 'name'),
    contact: readString(formData, 'contact'),
    body: readString(formData, 'body'),
    page: readString(formData, 'page'),
    withPage: formData.has('withPage'),
  },
  confirmedContact: readString(formData, 'confirmedContact'),
  trap: readString(formData, 'website'),
  senderKey,
});

/**
 * 問い合わせの画面の Server Action が呼ぶ組み立て用の関数（ADR-0030）。送り手は、Cloudflare が要求に
 * 付ける接続元の IP アドレス（`CF-Connecting-IP`）で分け、保存しない。対象のページの題名は、ほかの
 * 機能の読み口から引くので、呼び手が渡す（ADR-0026 の規則 1）
 */
export const submitContactForm = async (
  formData: FormData,
  headers: Pick<Headers, 'get'>,
  resolvePage: ContactDeps['resolvePage'],
): Promise<ContactResult> => {
  const env = await readEnv();
  return sendContact(
    {
      allowSend: createRateLimiter(env.CONTACT_LIMITER),
      resolvePage,
      deliveries: createD1DeliveryRepository(env.DB),
      sendMail: createMailSender(env.EMAIL, env.CONTACT_TO_EMAIL),
      origin: process.env.SITE_ORIGIN ?? 'https://synsk.me',
    },
    readSubmission(formData, headers.get('cf-connecting-ip')),
    new Date(),
  );
};
