'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/admin/login' as any);
      router.refresh();
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={loading}
      style={{
        background: '#ffe5e1',
        color: 'var(--danger)',
        padding: '10px 14px',
        borderRadius: '999px',
        fontWeight: 800,
        fontSize: '0.9rem',
      }}
    >
      <LogOut size={16} /> Thoát
    </button>
  );
}
