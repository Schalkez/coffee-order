'use client';

import { FormEvent, useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Download, ExternalLink, Trash2 } from 'lucide-react';
import QRCode from 'qrcode';
import type { CafeTable } from '../lib/types';
import { requestJson } from './clientApi';
import { LogoutButton } from './LogoutButton';

type TablesResponse = {
  tables: CafeTable[];
};

type TableResponse = {
  table: CafeTable;
  qr_url: string;
};

export function AdminTables() {
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [qrCodes, setQrCodes] = useState<Record<number, string>>({});
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let isMounted = true;

    requestJson<TablesResponse>('/api/tables')
      .then((data) => {
        if (isMounted) {
          setTables(data.tables);
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Không tải được danh sách bàn.'
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function generateQrCodes() {
      const entries = await Promise.all(
        tables.map(async (table) => {
          const url = `${window.location.origin}/order?table=${table.id}`;
          const qr = await QRCode.toDataURL(url, {
            margin: 1,
            scale: 7,
            color: {
              dark: '#211812',
              light: '#fffaf2',
            },
          });

          return [table.id, qr] as const;
        })
      );

      if (isMounted) {
        setQrCodes(Object.fromEntries(entries));
      }
    }

    void generateQrCodes();

    return () => {
      isMounted = false;
    };
  }, [tables]);

  function createTable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      try {
        const data = await requestJson<TableResponse>('/api/tables', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });

        setTables((current) => [data.table, ...current]);
        setName('');
        setError(null);
      } catch (createError) {
        setError(
          createError instanceof Error
            ? createError.message
            : 'Không tạo được bàn.'
        );
      }
    });
  }

  function deleteTable(table: CafeTable) {
    startTransition(async () => {
      try {
        await requestJson(`/api/tables/${table.id}`, { method: 'DELETE' });
        setTables((current) =>
          current.filter((entry) => entry.id !== table.id)
        );
        setError(null);
      } catch (deleteError) {
        setError(
          deleteError instanceof Error
            ? deleteError.message
            : 'Không xoá được bàn.'
        );
      }
    });
  }

  return (
    <main className="manager-shell">
      <div className="admin-topline">
        <div>
          <p className="eyebrow">Sơ đồ bàn</p>
          <h1>Bàn & mã QR</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link href="/admin">
            <ArrowLeft size={18} /> Về màn hình đơn
          </Link>
          <LogoutButton />
        </div>
      </div>

      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}

      <form className="manager-form compact" onSubmit={createTable}>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Tên bàn"
          required
        />
        <button type="submit" disabled={isPending}>
          <Plus size={18} /> Thêm bàn
        </button>
      </form>

      <p className="qr-note">
        Quy trình ngoài đời: tạo bàn, tải hoặc in mã QR tương ứng, rồi dán đúng
        mã đó lên đúng bàn. Khách quét QR sẽ vào thẳng trang gọi món của bàn.
      </p>

      <section className="table-list">
        {tables.map((table) => {
          const qrUrl = `/order?table=${table.id}`;
          const qrImage = qrCodes[table.id];

          return (
            <article className="table-row" key={table.id}>
              {qrImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrImage} alt={`Mã QR cho ${table.name}`} />
              ) : (
                <div className="qr-placeholder" aria-label="Đang tạo mã QR" />
              )}
              <strong>{table.name}</strong>
              <code>{qrUrl}</code>
              <span>In QR từ URL này và dán lên đúng bàn.</span>
              {qrImage ? (
                <a href={qrImage} download={`qr-ban-${table.id}.png`}>
                  <Download size={18} /> Tải QR
                </a>
              ) : null}
              <Link href={`/order?table=${table.id}`} target="_blank">
                <ExternalLink size={18} /> Mở thử
              </Link>
              <button
                type="button"
                className="danger"
                onClick={() => deleteTable(table)}
                disabled={isPending}
              >
                <Trash2 size={18} /> Xoá
              </button>
            </article>
          );
        })}
      </section>
    </main>
  );
}
