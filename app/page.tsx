import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Hệ thống gọi món QR',
  description: 'Vui lòng quét mã QR tại bàn để gọi món.',
};

export default function HomePage() {
  return (
    <main className="home-shell">
      <p className="eyebrow">Xin chào quý khách</p>
      <h1>Hệ thống gọi món</h1>
      <p>
        Vui lòng sử dụng camera trên điện thoại để quét mã QR được đặt tại bàn
        của bạn. Hệ thống sẽ chuyển hướng bạn đến thực đơn để bắt đầu gọi món.
      </p>
    </main>
  );
}
