import type { Metadata } from 'next';
import { DeliveryTable } from '@/features/contact/components/delivery-table';
import { listContactDeliveries } from '@/features/contact/server/contact';
import { DashPage } from '@/shared/components/dash-page';
import { routes } from '@/shared/routes';

// 要求時のデータ（オーナーの確認と D1）を `<Suspense>` の外で読み、描画を終えてから
// 応答を返す（https://nextjs.org/docs/messages/blocking-prerender-dynamic）
export const instant = false;

export const metadata: Metadata = { title: '問い合わせの送信の記録 | synsk.me' };

const Page = async () => {
  // オーナーでなければ、読む前に 403 になる
  const deliveries = await listContactDeliveries();
  return (
    <DashPage
      back={{ href: routes.dash.index, label: '管理画面へ戻る' }}
      title="問い合わせの送信の記録"
    >
      <DeliveryTable deliveries={deliveries} />
    </DashPage>
  );
};

export default Page;
