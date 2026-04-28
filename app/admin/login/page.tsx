'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn, Coffee } from 'lucide-react';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (res.ok) {
        router.push('/admin');
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error || 'Đăng nhập thất bại');
      }
    } catch (err) {
      setError('Lỗi kết nối máy chủ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="order-shell"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100svh',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '64px',
            height: '64px',
            background: 'var(--foreground)',
            color: 'var(--surface)',
            borderRadius: '20px',
            marginBottom: '16px',
          }}
        >
          <Coffee size={32} />
        </div>
        <h1
          style={{
            fontSize: '2.5rem',
            margin: '0 0 8px',
            letterSpacing: '-0.04em',
          }}
        >
          Quản trị hệ thống
        </h1>
        <p className="muted" style={{ margin: 0 }}>
          Vui lòng đăng nhập để tiếp tục
        </p>
      </div>

      <form
        onSubmit={handleLogin}
        className="manager-form compact"
        style={{
          width: '100%',
          maxWidth: '400px',
          display: 'flex',
          flexDirection: 'column',
          padding: '24px',
          gap: '16px',
        }}
      >
        {error && (
          <div className="error-banner" style={{ margin: '0' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label
            htmlFor="username"
            style={{ fontSize: '0.9rem', fontWeight: 700 }}
          >
            Tên đăng nhập
          </label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
            placeholder="Nhập tên đăng nhập"
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label
            htmlFor="password"
            style={{ fontSize: '0.9rem', fontWeight: 700 }}
          >
            Mật khẩu
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{ width: '100%', marginTop: '8px' }}
        >
          {loading ? (
            'Đang xử lý...'
          ) : (
            <>
              <LogIn size={18} /> Đăng nhập
            </>
          )}
        </button>
      </form>
    </main>
  );
}
