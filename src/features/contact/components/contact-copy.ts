import {
  CONTACT_MAX_LENGTH,
  type ContactError,
  type ContactField,
} from '@/features/contact/domain/contact';
import type { DM_ACCOUNTS } from '@/features/contact/domain/dm';

type DmService = (typeof DM_ACCOUNTS)[number]['service'];

/**
 * 問い合わせ画面の言葉。画面に出る文は、すべてここに置く（specs/006-contact）。
 * 文面は仮の文で、#410 の Voice の方向（やわらかい「です・ます」に、気さくな話し言葉を混ぜる）に寄せた
 */
export const CONTACT_COPY = {
  title: '気軽に声をかけてください。',

  /** 書く前に読む一言。DM も選べること（FR-008）と、書いたものを公開しないこと（FR-007） */
  lead: {
    before: '',
    after:
      ' の DM で声をかけるのも歓迎です。そのほうが、反応が早いかもしれません。ここに書いたものは、サイトに載せません。',
  },
  dmJoin: ' か ',
  dmNames: { messenger: 'Messenger', x: 'X' } satisfies Record<DmService, string>,

  /** 読んでいたページを、引用として添える（FR-012・FR-013） */
  quote: { label: '引用', keep: '引用して送る' },

  labels: { body: '話したいこと', name: '名前', contact: '連絡先' } satisfies Record<
    ContactField,
    string
  >,
  /** 任意の欄に添える */
  optional: { name: '（なくても大丈夫です）', contact: '（返事がほしいときに）' },
  placeholder: 'まだ何も決まっていなくて大丈夫です。ひとことでも。',
  contactHint: 'メールアドレスか、SNS のサービス名とアカウント',
  /** 連絡先を書くと、その下に出る */
  replyNote: 'ここに返事します。',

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

  /** 送る前に、連絡先を確かめる（FR-010）。無いときは、返事ができないことを確かめる */
  confirm: {
    withContact: { before: '返事は、', after: ' に送ります。合っていますか？', fix: '直す' },
    withoutContact: {
      text: '連絡先が書かれていません。このままだと返事ができませんが、大丈夫ですか？',
      fix: '連絡先を書く',
    },
  },

  send: {
    write: '送る',
    confirm: { withContact: '合っています、送る', withoutContact: 'このまま送る' },
    pending: '送っています',
  },

  /** 送れなかったとき（FR-019） */
  failed:
    'うまく送れませんでした。書いたものは、そのまま残っています。少しおいてもう一度送るか、DM で声をかけてください。',

  sentTitle: '届きました。',
  /** 送った後（FR-018）。返事の期限は、連絡先があるときだけ出す */
  sent: {
    withContact: (contact: string) =>
      `${contact} に返信します。3 営業日以内に返事が無いときは、DM でも声をかけてください。`,
    withoutContact:
      '読ませてもらいます。ありがとうございます。連絡先が無いので、返事はしません。返事がほしくなったら、DM でも声をかけてください。',
  },
  back: { page: '読んでいたページへ戻る', top: 'トップへ戻る' },

  privacy: '受け取ったものの扱い',
} as const;
