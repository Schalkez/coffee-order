import Link from 'next/link';
import { Coffee, Settings, QrCode } from 'lucide-react';
import { AdminOrders } from '../../components/AdminOrders';
import { LogoutButton } from '../../components/LogoutButton';

export default function AdminPage() {
  return (
    <main>
      <nav className="admin-nav">
        <strong>
          <Coffee size={18} /> Gọi món QR
        </strong>
        <span />
        <Link href="/admin/menu">
          <Settings size={18} /> Quản lý menu
        </Link>
        <Link href="/admin/tables">
          <QrCode size={18} /> Quản lý bàn & QR
        </Link>
        <LogoutButton />
      </nav>
      <AdminOrders />
    </main>
  );
}
