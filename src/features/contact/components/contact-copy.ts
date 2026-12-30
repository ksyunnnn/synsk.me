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
  /** 画面の題。About の名前と同じく、本文の大きさで置く */
  title: 'お問い合わせ',
  /** 書く前に読む一言。DM も選べること（FR-008） */
  lead: {
    before: '',
    after: ' の DM のほうが早いかも。',
  },
  dmJoin: ' か ',
  dmNames: { messenger: 'Messenger', x: 'Twitter' } satisfies Record<DmService, string>,

  /** 読んでいたページのカード。画面には題名だけを出し、残りは読み上げで伝える（FR-012・FR-013） */
  about: { label: '読んでいたページ', newTab: '新しいタブで開く' },
  aboutRemove: (title: string) => `「${title}」を外す`,
  aboutRestore: '読んでいたページを戻す',

  labels: { body: '話したいこと', name: '名前', contact: '連絡先' } satisfies Record<
    ContactField,
    string
  >,
  /** 連絡先の例。メールでも SNS でもよいと伝える */
  contactPlaceholder: 'you@example.com、Twitter @id',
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

  /** 相談を送る前に、連絡先を確かめる（FR-010） */
  confirm: { before: '返事は、', after: ' に送ります。合っていますか？' },
  fix: '直す',

  send: { write: '送る', confirm: '合っています、送る', pending: '送っています' },

  /** 送れなかったとき（FR-019） */
  failed:
    'うまく送れませんでした。書いたものは、そのまま残っています。少しおいてもう一度送るか、DM で声をかけてください。',

  sentTitle: '届きました。',
  /** 送った後（FR-018）。返事の期限は、連絡先があるときだけ出す */
  sent: {
    withContact: (contact: string) =>
      `${contact} に返事します。3 営業日以内に返事が無いときは、DM でも声をかけてください。`,
    withoutContact: '読ませてもらいます。ありがとうございます。',
  },
  /** 連絡先が無かったときに、後から足す。読み込み直すと出なくなる */
  later: '連絡先がありませんでした。返事がほしいときは、ここに書いて送ってください。',
  back: { page: '読んでいたページへ戻る', top: 'トップへ戻る' },

  privacy: 'プライバシーポリシー',
} as const;
