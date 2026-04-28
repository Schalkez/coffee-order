import { OrderApp } from '../../components/OrderApp';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Gọi món | Gọi món QR',
  description: 'Chọn món và gửi đơn trực tiếp cho nhân viên.',
};

export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string }>;
}) {
  const { table } = await searchParams;
  const tableId =
    table && Number.isInteger(Number(table)) && Number(table) > 0
      ? Number(table)
      : null;

  return <OrderApp tableId={tableId} />;
}
