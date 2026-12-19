import type { ContactSourceType } from '@/features/contact/domain/contact';
import type { DeliveryRecord } from '@/features/contact/domain/delivery-repository';

const KIND_LABELS: Record<DeliveryRecord['kind'], string> = { inquiry: '相談', feedback: '感想' };

const STATUS_LABELS: Record<DeliveryRecord['status'], string> = {
  sending: '結果が不明',
  sent: '送れた',
  failed: '送れなかった',
};

const SOURCE_LABELS: Record<ContactSourceType, string> = {
  home: 'トップ',
  about: 'about',
  project: '実績',
  note: 'note',
  'life-event': 'life event',
  resume: '職務経歴書',
  lab: '実験ページ',
  direct: '直接開いた',
  removed: '訪問者が外した',
  unverified: '確かめられなかった',
};

const REASON_LABELS: Record<string, string> = {
  'rate-limited': '同じ送り手が短い間に続けて送った',
  'daily-limit': '1 日に送れる数の上限に達した',
  'sender-unknown': '送り手が分からない',
  bot: '自動のプログラムと判断した',
  'not-configured': 'メールの宛先が設定されていない',
  unknown: 'メールの送信で、原因の分からないエラーが起きた',
};

const reasonText = (reason: string) =>
  REASON_LABELS[reason] ?? `メールの送信でエラーが起きた（${reason}）`;

const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat('ja-JP', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'Asia/Tokyo',
  }).format(new Date(value));

/** 管理画面の、問い合わせの送信の記録（specs/006-contact の FR-033） */
export const DeliveryTable = ({ deliveries }: { deliveries: DeliveryRecord[] }) =>
  deliveries.length === 0 ? (
    <p>送信の記録はありません</p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-small [&_td]:py-2 [&_td]:pr-6 [&_td]:align-top [&_th]:py-2 [&_th]:pr-6">
        <thead className="text-dash-text-secondary">
          <tr>
            <th scope="col">日時</th>
            <th scope="col">照合 ID</th>
            <th scope="col">種類</th>
            <th scope="col">来たページ</th>
            <th scope="col">結果</th>
          </tr>
        </thead>
        <tbody>
          {deliveries.map((delivery) => (
            <tr key={delivery.reference} className="border-t border-dash-separator">
              <td>
                <time dateTime={delivery.createdAt}>{formatDateTime(delivery.createdAt)}</time>
              </td>
              <td className="font-mono">{delivery.reference}</td>
              <td>{KIND_LABELS[delivery.kind]}</td>
              <td>
                {SOURCE_LABELS[delivery.source]}
                {delivery.pagePath !== null && (
                  <a
                    href={delivery.pagePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-dash-focus"
                  >
                    {delivery.pageTitle}
                  </a>
                )}
                {delivery.pagePath !== null && (
                  <span className="block text-caption text-dash-text-secondary">
                    {delivery.pagePath}
                  </span>
                )}
              </td>
              <td>
                {STATUS_LABELS[delivery.status]}
                {delivery.failureReason !== null && (
                  <span className="block text-caption text-dash-text-secondary">
                    {reasonText(delivery.failureReason)}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
