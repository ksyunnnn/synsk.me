import 'server-only';

import type { ContactMail } from '@/features/contact/domain/contact';
import type { DeliveryOutcome } from '@/features/contact/domain/delivery-repository';

/** 差出人。ドメインを Cloudflare Email Service に登録してから送れる */
const FROM = { name: 'synsk.me', email: 'contact@synsk.me' };

/** エラーの符号だけを残す。文言には宛先が入りうるので、記録に渡さない（FR-022） */
const reasonOf = (error: unknown) => {
  const code = error instanceof Error && 'code' in error ? error.code : null;
  return typeof code === 'string' && /^[A-Z_]{1,64}$/.test(code) ? code : 'unknown';
};

/**
 * オーナーへメールを送る（https://developers.cloudflare.com/email-service/api/send-emails/workers-api/）。
 * 宛先は Worker の secret だけから取り、訪問者の入力で変えられない（FR-023）
 */
export const createMailSender =
  (binding: SendEmail | undefined, to: string | undefined) =>
  async ({ subject, text, replyTo }: ContactMail): Promise<DeliveryOutcome> => {
    if (!binding || !to) return { status: 'failed', reason: 'not-configured' };
    try {
      const { messageId } = await binding.send({
        from: FROM,
        to,
        subject,
        text,
        ...(replyTo === null ? {} : { replyTo }),
      });
      return { status: 'sent', externalId: messageId };
    } catch (error) {
      return { status: 'failed', reason: reasonOf(error) };
    }
  };
