import {
  CONTACT_MAX_LENGTH,
  type ContactError,
  type ContactField,
  type ContactKind,
} from '@/features/contact/domain/contact';
import type { DM_ACCOUNTS } from '@/features/contact/domain/dm';

type DmService = (typeof DM_ACCOUNTS)[number]['service'];

/**
 * 問い合わせ画面の言葉。画面に出る文は、すべてここに置く（specs/006-contact）。
 * 文面は仮の文で、#410 の Voice の方向（やわらかい「です・ます」に、気さくな話し言葉を混ぜる）に寄せた
 */
export const CONTACT_COPY = {
  kindLegend: '送るもの',
  kinds: { inquiry: '相談', feedback: '感想' } satisfies Record<ContactKind, string>,

  title: {
    inquiry: '気軽に声をかけてください。',
    feedback: 'ひとことでも、うれしいです。',
  } satisfies Record<ContactKind, string>,

  /** 書く前に読む一言。相談は DM も選べること（FR-008）、感想は公開しないこと（FR-007） */
  lead: {
    inquiry: {
      before: '',
      after: ' の DM で声をかけるのも歓迎です。そのほうが、反応が早いかもしれません。',
    },
    feedback: '感想は、サイトに載せません。読むのは私だけです。',
  },
  dmJoin: ' か ',
  dmNames: { messenger: 'Messenger', x: 'X' } satisfies Record<DmService, string>,

  /** 対象のページを添えるか（FR-012・FR-013） */
  about: (title: string) => `「${title}」についての話として送る`,

  labels: { body: '話したいこと', name: '名前', contact: '連絡先' } satisfies Record<
    ContactField,
    string
  >,
  /** 感想で任意の欄に添える */
  optional: '（なくても大丈夫です）',
  placeholder: {
    inquiry: 'まだ何も決まっていなくて大丈夫です。',
    feedback: '思ったことを、そのまま。',
  } satisfies Record<ContactKind, string>,
  contactHint: 'メールアドレスか、SNS のサービス名とアカウント',

  errors: {
    required: {
      body: 'まだ何も書かれていません。ひとことでも大丈夫です。',
      name: '名前がまだ空いています。',
      contact: '連絡先がまだ空いています。',
    },
    'too-long': {
      body: `${CONTACT_MAX_LENGTH.body} 文字までです。少し短くしてもらえますか。`,
      name: `名前は ${CONTACT_MAX_LENGTH.name} 文字までです。`,
      contact: `連絡先は ${CONTACT_MAX_LENGTH.contact} 文字までです。`,
    },
  } satisfies Record<ContactError, Record<ContactField, string>>,

  /** 相談を送る前に、連絡先を確かめる（FR-010） */
  confirm: { before: '返事は、', after: ' に送ります。合っていますか？' },
  fix: '直す',

  send: { write: '送る', confirm: '合っています、送る', pending: '送っています' },

  /** 送れなかったとき（FR-019） */
  failed:
    'うまく送れませんでした。書いたものは、そのまま残っています。少しおいてもう一度送るか、DM で声をかけてください。',

  sentTitle: '届きました。',
  /** 送った後（FR-018）。返事の期限は相談だけに出す */
  sent: {
    inquiry: (contact: string) =>
      `${contact} に返信します。3 営業日以内に返事が無いときは、DM でも声をかけてください。`,
    feedback: () => '読ませてもらいます。ありがとうございます。',
  } satisfies Record<ContactKind, (contact: string) => string>,
  back: { page: '読んでいたページへ戻る', top: 'トップへ戻る' },

  privacy: '受け取ったものの扱い',
} as const;
