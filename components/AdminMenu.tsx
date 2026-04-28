'use client';

import { FormEvent, useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Plus,
  Eye,
  EyeOff,
  Trash2,
  ShoppingBag,
  Upload,
  Loader2,
} from 'lucide-react';
import type { MenuItem, Category } from '../lib/types';
import { formatVnd, requestJson } from './clientApi';
import { LogoutButton } from './LogoutButton';
import { CategoryManager } from './CategoryManager';

type MenuResponse = {
  items: MenuItem[];
};

type CategoryResponse = {
  categories: Category[];
};

type MenuItemResponse = {
  item: MenuItem;
};

export function AdminMenu() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [uploadingItemId, setUploadingItemId] = useState<
    string | number | null
  >(null);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      requestJson<MenuResponse>('/api/menu'),
      requestJson<CategoryResponse>('/api/categories'),
    ])
      .then(([menuData, catData]) => {
        if (isMounted) {
          setItems(menuData.items);
          setCategories(catData.categories);
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Không tải được menu.'
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleImageUpload(
    file: File,
    itemId?: number
  ): Promise<string> {
    setUploadingItemId(itemId ?? 'new');
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        const MAX_SIZE = 1440;
        if (width > height) {
          if (width > MAX_SIZE) {
            height = Math.round(height * (MAX_SIZE / width));
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width = Math.round(width * (MAX_SIZE / height));
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setUploadingItemId(null);
          return reject(new Error('Lỗi khởi tạo Canvas'));
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              setUploadingItemId(null);
              return reject(new Error('Lỗi chuyển đổi ảnh'));
            }

            const formData = new FormData();
            formData.append('file', blob, 'image.webp');

            fetch('/api/upload', {
              method: 'POST',
              body: formData,
            })
              .then((res) => res.json())
              .then((data) => {
                setUploadingItemId(null);
                if (data.error) reject(new Error(data.error));
                else resolve(data.url);
              })
              .catch((err) => {
                setUploadingItemId(null);
                reject(err);
              });
          },
          'image/webp',
          1.0
        );
      };
      img.onerror = () => {
        setUploadingItemId(null);
        reject(new Error('File không hợp lệ'));
      };
      img.src = URL.createObjectURL(file);
    });
  }

  function createItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      try {
        const data = await requestJson<MenuItemResponse>('/api/menu', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            price: Number(price),
            image_url: imageUrl.trim() || null,
            category_id: categoryId === '' ? null : Number(categoryId),
          }),
        });

        setItems((current) => [data.item, ...current]);
        setName('');
        setPrice('');
        setImageUrl('');
        setError(null);
      } catch (createError) {
        setError(
          createError instanceof Error
            ? createError.message
            : 'Không tạo được món.'
        );
      }
    });
  }

  function toggleAvailability(item: MenuItem) {
    startTransition(async () => {
      try {
        const data = await requestJson<MenuItemResponse>(
          `/api/menu/${item.id}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_available: !item.is_available }),
          }
        );

        setItems((current) =>
          current.map((entry) => (entry.id === item.id ? data.item : entry))
        );
        setError(null);
      } catch (toggleError) {
        setError(
          toggleError instanceof Error
            ? toggleError.message
            : 'Không cập nhật được món.'
        );
      }
    });
  }

  function updateItem(
    item: MenuItem,
    field: 'name' | 'price' | 'image_url' | 'category_id',
    value: string | number | null
  ) {
    startTransition(async () => {
      try {
        const payload =
          field === 'price'
            ? { price: Number(value) }
            : field === 'image_url'
              ? { image_url: (value as string).trim() || null }
              : field === 'category_id'
                ? { category_id: value }
                : { name: value };
        const data = await requestJson<MenuItemResponse>(
          `/api/menu/${item.id}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }
        );

        setItems((current) =>
          current.map((entry) => (entry.id === item.id ? data.item : entry))
        );
        setError(null);
      } catch (updateError) {
        setError(
          updateError instanceof Error
            ? updateError.message
            : 'Không cập nhật được món.'
        );
      }
    });
  }

  function deleteItem(item: MenuItem) {
    if (!confirm('Bạn có chắc chắn muốn xoá món này?')) return;
    startTransition(async () => {
      try {
        await requestJson(`/api/menu/${item.id}`, { method: 'DELETE' });
        setItems((current) => current.filter((entry) => entry.id !== item.id));
        setError(null);
      } catch (deleteError) {
        setError(
          deleteError instanceof Error
            ? deleteError.message
            : 'Không xoá được món.'
        );
      }
    });
  }

  return (
    <main className="manager-shell">
      <div className="admin-topline">
        <div>
          <p className="eyebrow">Danh mục món</p>
          <h1>Thực đơn</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <CategoryManager categories={categories} onUpdate={setCategories} />
          <Link href="/admin" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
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

      <form className="manager-form compact" onSubmit={createItem}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Tên món mới"
            required
          />
          <input
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            placeholder="Giá"
            type="number"
            min="1"
            required
          />
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')}
            style={{
              padding: '10px 14px',
              borderRadius: '12px',
              border: '1px solid var(--line)',
              background: 'white',
            }}
          >
            <option value="">Chưa phân loại</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div
          className="admin-thumb-wrapper"
          style={{
            width: '100px',
            height: '100px',
            borderRadius: '16px',
            border: '1px dashed var(--line)',
            background: 'white',
          }}
          onClick={() =>
            !isPending && document.getElementById('new-item-upload')?.click()
          }
        >
          {uploadingItemId === 'new' ? (
            <Loader2 className="animate-spin" size={24} />
          ) : imageUrl ? (
            <img
              src={imageUrl}
              alt="preview"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                borderRadius: '15px',
              }}
            />
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                opacity: 0.5,
              }}
            >
              <Upload size={24} />
              <span style={{ fontSize: '0.7rem' }}>Thêm ảnh</span>
            </div>
          )}
          <input
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            id="new-item-upload"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                try {
                  const url = await handleImageUpload(file);
                  setImageUrl(url);
                } catch (err: any) {
                  setError(err.message);
                }
              }
            }}
          />
        </div>

        <button
          type="submit"
          disabled={isPending || uploadingItemId === 'new'}
          style={{ gridColumn: '1 / -1', marginTop: '8px' }}
        >
          <Plus size={18} /> Thêm món
        </button>
      </form>

      {categories.map((category) => {
        const categoryItems = items.filter((i) => i.category_id === category.id);
        if (categoryItems.length === 0) return null;
        return (
          <div key={category.id} style={{ marginBottom: '40px' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '16px', color: 'var(--accent)' }}>{category.name}</h2>
            <section className="manager-list">
              {categoryItems.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  categories={categories}
                  updateItem={updateItem}
                  toggleAvailability={toggleAvailability}
                  deleteItem={deleteItem}
                  handleImageUpload={handleImageUpload}
                  uploadingItemId={uploadingItemId}
                  isPending={isPending}
                />
              ))}
            </section>
          </div>
        );
      })}

      {(() => {
        const uncategorizedItems = items.filter((i) => !i.category_id);
        if (uncategorizedItems.length === 0) return null;
        return (
          <div style={{ marginBottom: '40px' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '16px', color: 'var(--muted)' }}>Chưa phân loại</h2>
            <section className="manager-list">
              {uncategorizedItems.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  categories={categories}
                  updateItem={updateItem}
                  toggleAvailability={toggleAvailability}
                  deleteItem={deleteItem}
                  handleImageUpload={handleImageUpload}
                  uploadingItemId={uploadingItemId}
                  isPending={isPending}
                />
              ))}
            </section>
          </div>
        );
      })()}
    </main>
  );
}

function MenuItemCard({
  item,
  categories,
  updateItem,
  toggleAvailability,
  deleteItem,
  handleImageUpload,
  uploadingItemId,
  isPending,
}: {
  item: MenuItem;
  categories: Category[];
  updateItem: (
    item: MenuItem,
    field: 'name' | 'price' | 'image_url' | 'category_id',
    value: string | number | null
  ) => void;
  toggleAvailability: (item: MenuItem) => void;
  deleteItem: (item: MenuItem) => void;
  handleImageUpload: (file: File, itemId?: number) => Promise<string>;
  uploadingItemId: string | number | null;
  isPending: boolean;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(item.name);
  const [editPrice, setEditPrice] = useState(item.price.toString());
  const [editCategoryId, setEditCategoryId] = useState<number | ''>(item.category_id || '');
  const [error, setError] = useState<string | null>(null);

  const isUploading = uploadingItemId === item.id;

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setError(null);
        const url = await handleImageUpload(file, item.id);
        updateItem(item, 'image_url', url);
      } catch (err: any) {
        setError(err.message);
      }
    }
  }

  function handleSave() {
    if (editName !== item.name) updateItem(item, 'name', editName);
    if (Number(editPrice) !== item.price) updateItem(item, 'price', editPrice);
    
    const newCategoryId = editCategoryId === '' ? null : Number(editCategoryId);
    if (newCategoryId !== item.category_id) updateItem(item, 'category_id', newCategoryId);
    
    setIsEditing(false);
  }

  return (
    <article
      className="manager-card"
      style={{ opacity: !item.is_available ? 0.6 : 1 }}
    >
      <div
        className="admin-thumb-wrapper"
        onClick={() => {
          if (!isPending && !isUploading) {
            document.getElementById(`upload-${item.id}`)?.click();
          }
        }}
      >
        {item.image_url ? (
          <img src={item.image_url} alt={item.name} loading="lazy" />
        ) : (
          <ShoppingBag size={32} />
        )}
        <div className="admin-thumb-overlay">
          {isUploading ? (
            <Loader2 className="animate-spin" size={24} />
          ) : (
            <>
              <Upload size={24} />
              <span>Đổi ảnh</span>
            </>
          )}
        </div>
        <input
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          id={`upload-${item.id}`}
          onChange={handleUpload}
        />
      </div>

      <div className="manager-card-content">
        <div className="manager-card-header">
          <div className="manager-card-info">
            {isEditing ? (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
              >
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Tên món"
                  autoFocus
                />
                <input
                  type="number"
                  min="1"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  placeholder="Giá"
                />
                <select
                  value={editCategoryId}
                  onChange={(e) => setEditCategoryId(e.target.value ? Number(e.target.value) : '')}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--line)',
                    background: 'white',
                  }}
                >
                  <option value="">Chưa phân loại</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <h3>{item.name}</h3>
                <p>{formatVnd(item.price)}</p>
              </>
            )}
            {error && (
              <span
                style={{
                  color: 'var(--danger)',
                  fontSize: '0.8rem',
                  display: 'block',
                  marginTop: '4px',
                }}
              >
                {error}
              </span>
            )}
          </div>
        </div>

        <div className="manager-card-actions">
          {isEditing ? (
            <button
              type="button"
              onClick={handleSave}
              style={{
                flex: 1,
                background: 'var(--foreground)',
                color: 'white',
              }}
              disabled={isPending}
            >
              Lưu
            </button>
          ) : (
            <button
              type="button"
              className="secondary"
              style={{ flex: 1 }}
              onClick={() => setIsEditing(true)}
              disabled={isPending}
            >
              Sửa
            </button>
          )}

          <button
            type="button"
            className="secondary"
            onClick={() => toggleAvailability(item)}
            disabled={isPending}
            title={item.is_available ? 'Đang bán' : 'Tạm ẩn'}
          >
            {item.is_available ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
          <button
            type="button"
            className="danger"
            onClick={() => deleteItem(item)}
            disabled={isPending}
            title="Xoá"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}
