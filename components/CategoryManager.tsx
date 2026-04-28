import { useState, useTransition } from 'react';
import { Plus, Trash2, Edit2, Check, X, Tags } from 'lucide-react';
import { requestJson } from './clientApi';
import type { Category } from '../lib/types';

export function CategoryManager({
  categories,
  onUpdate,
}: {
  categories: Category[];
  onUpdate: (categories: Category[]) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [sortOrder, setSortOrder] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editSortOrder, setEditSortOrder] = useState('');

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        const data = await requestJson<{ category: Category }>('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            sort_order: sortOrder ? parseInt(sortOrder, 10) : 0,
          }),
        });
        const newCats = [...categories, data.category].sort((a, b) => a.sort_order - b.sort_order);
        onUpdate(newCats);
        setName('');
        setSortOrder('');
        setError(null);
      } catch (err: any) {
        setError(err.message || 'Không tạo được danh mục.');
      }
    });
  }

  function handleUpdate(cat: Category) {
    startTransition(async () => {
      try {
        const data = await requestJson<{ category: Category }>(`/api/categories/${cat.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: editName,
            sort_order: parseInt(editSortOrder, 10),
          }),
        });
        const newCats = categories
          .map((c) => (c.id === cat.id ? data.category : c))
          .sort((a, b) => a.sort_order - b.sort_order);
        onUpdate(newCats);
        setEditingId(null);
        setError(null);
      } catch (err: any) {
        setError(err.message || 'Không cập nhật được danh mục.');
      }
    });
  }

  function handleDelete(cat: Category) {
    if (!confirm(`Bạn có chắc chắn muốn xoá danh mục "${cat.name}"? Các món thuộc danh mục này sẽ chuyển về "Chưa phân loại".`)) return;
    startTransition(async () => {
      try {
        await requestJson(`/api/categories/${cat.id}`, { method: 'DELETE' });
        onUpdate(categories.filter((c) => c.id !== cat.id));
        setError(null);
      } catch (err: any) {
        setError(err.message || 'Không xoá được danh mục.');
      }
    });
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        style={{
          background: 'var(--surface)',
          color: 'var(--foreground)',
          border: '1px solid var(--line)',
          padding: '8px 16px',
          borderRadius: '24px',
          fontWeight: 600,
        }}
      >
        <Tags size={16} /> Quản lý Danh mục
      </button>
    );
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: '20px',
      }}
    >
      <div
        style={{
          background: 'var(--surface)',
          padding: '24px',
          borderRadius: '24px',
          width: '100%',
          maxWidth: '500px',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: 0 }}>Quản lý Danh mục</h2>
          <button onClick={() => setIsOpen(false)} style={{ background: 'transparent', color: 'var(--muted)' }}>
            <X size={24} />
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleCreate} style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên danh mục"
            required
            style={{ flex: 2, padding: '10px 14px', borderRadius: '12px', border: '1px solid var(--line)' }}
            disabled={isPending}
          />
          <input
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            placeholder="Thứ tự (0)"
            type="number"
            style={{ flex: 1, padding: '10px 14px', borderRadius: '12px', border: '1px solid var(--line)' }}
            disabled={isPending}
          />
          <button
            type="submit"
            disabled={isPending}
            style={{
              background: 'var(--foreground)',
              color: 'white',
              padding: '10px 16px',
              borderRadius: '12px',
            }}
          >
            <Plus size={18} />
          </button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {categories.map((cat) => (
            <div
              key={cat.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px',
                background: 'white',
                borderRadius: '12px',
                border: '1px solid var(--line)',
              }}
            >
              {editingId === cat.id ? (
                <>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    style={{ flex: 2, padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--line)' }}
                    autoFocus
                  />
                  <input
                    value={editSortOrder}
                    onChange={(e) => setEditSortOrder(e.target.value)}
                    type="number"
                    style={{ flex: 1, padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--line)' }}
                  />
                  <button
                    onClick={() => handleUpdate(cat)}
                    disabled={isPending}
                    style={{ background: 'var(--done)', color: 'white', padding: '8px', borderRadius: '8px' }}
                  >
                    <Check size={16} />
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    disabled={isPending}
                    style={{ background: 'var(--line)', color: 'var(--foreground)', padding: '8px', borderRadius: '8px' }}
                  >
                    <X size={16} />
                  </button>
                </>
              ) : (
                <>
                  <div style={{ flex: 2, fontWeight: 600 }}>{cat.name}</div>
                  <div style={{ flex: 1, color: 'var(--muted)', fontSize: '0.85rem' }}>Thứ tự: {cat.sort_order}</div>
                  <button
                    onClick={() => {
                      setEditingId(cat.id);
                      setEditName(cat.name);
                      setEditSortOrder(cat.sort_order.toString());
                    }}
                    style={{ background: 'transparent', color: 'var(--muted)', padding: '4px' }}
                    disabled={isPending}
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(cat)}
                    style={{ background: 'transparent', color: 'var(--danger)', padding: '4px' }}
                    disabled={isPending}
                  >
                    <Trash2 size={16} />
                  </button>
                </>
              )}
            </div>
          ))}
          {categories.length === 0 && (
            <p style={{ textAlign: 'center', color: 'var(--muted)', padding: '20px 0' }}>
              Chưa có danh mục nào.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
