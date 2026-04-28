'use client';

import { useEffect, useState, useTransition } from 'react';
import { Plus, Minus, Send, ShoppingBag } from 'lucide-react';
import { STATUS_LABELS } from '../lib/labels';
import type { MenuItem, Order, Category } from '../lib/types';
import { formatVnd, requestJson } from './clientApi';

type Props = {
  tableId: number | null;
};

type Cart = Record<number, number>;

type MenuResponse = {
  items: MenuItem[];
};

type CategoryResponse = {
  categories: Category[];
};

type OrderResponse = {
  order: Order;
};

export function OrderApp({ tableId }: Props) {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<Cart>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let isMounted = true;

    async function loadMenu() {
      setLoading(true);
      setError(null);

      try {
        const [menuData, catData] = await Promise.all([
          requestJson<MenuResponse>('/api/menu?available=1'),
          requestJson<CategoryResponse>('/api/categories')
        ]);

        if (isMounted) {
          setItems(menuData.items);
          setCategories(catData.categories);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Không tải được menu.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadMenu();

    return () => {
      isMounted = false;
    };
  }, []);

  const lines = items
    .map((item) => ({ item, quantity: cart[item.id] ?? 0 }))
    .filter((line) => line.quantity > 0);
  const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce(
    (sum, line) => sum + line.item.price * line.quantity,
    0
  );
  const canSubmit =
    tableId !== null && totalQuantity > 0 && !isPending && !placedOrder;

  function changeQuantity(itemId: number, delta: number) {
    setCart((current) => {
      const nextQuantity = Math.max(0, (current[itemId] ?? 0) + delta);
      const next = { ...current };

      if (nextQuantity === 0) {
        delete next[itemId];
      } else {
        next[itemId] = nextQuantity;
      }

      return next;
    });
  }

  function submitOrder() {
    if (!canSubmit || tableId === null) {
      return;
    }

    setError(null);

    startTransition(async () => {
      try {
        const data = await requestJson<OrderResponse>('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            table_id: tableId,
            items: lines.map((line) => ({
              item_id: line.item.id,
              quantity: line.quantity,
            })),
          }),
        });

        setPlacedOrder(data.order);
        setCart({});
      } catch (submitError) {
        setError(
          submitError instanceof Error
            ? submitError.message
            : 'Không gửi được đơn. Vui lòng thử lại.'
        );
      }
    });
  }

  return (
    <main className="order-shell">
      <section className="order-hero">
        <p className="eyebrow">Gọi món tại bàn</p>
        <h1>Chọn món ngay tại bàn.</h1>
        <p>
          {tableId
            ? `Bàn ${tableId}`
            : 'Thiếu mã bàn. Vui lòng quét lại mã QR được dán trên bàn hoặc nhờ nhân viên hỗ trợ.'}
        </p>
      </section>

      {placedOrder ? (
        <section className="success-panel" aria-live="polite">
          <p className="eyebrow">Đã gửi đơn</p>
          <h2>#{placedOrder.id}</h2>
          <p>
            Nhân viên đã nhận đơn. Trạng thái hiện tại:{' '}
            {STATUS_LABELS[placedOrder.status]}.
          </p>
          <button type="button" onClick={() => setPlacedOrder(null)}>
            <Plus size={18} /> Gọi thêm món
          </button>
        </section>
      ) : null}

      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}

      <section className="menu-list" aria-busy={loading}>
        {loading ? <p className="muted">Đang tải menu...</p> : null}
        {!loading && items.length === 0 ? (
          <p className="muted">Hiện chưa có món nào đang bán.</p>
        ) : null}
        
        {categories.map((category) => {
          const categoryItems = items.filter((i) => i.category_id === category.id);
          if (categoryItems.length === 0) return null;
          
          return (
            <div key={category.id} style={{ marginBottom: '32px' }}>
              <h2 style={{ fontSize: '1.2rem', marginBottom: '16px', color: 'var(--accent)', position: 'sticky', top: 0, background: 'var(--background)', padding: '10px 0', zIndex: 10 }}>{category.name}</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {categoryItems.map((item) => {
                  const quantity = cart[item.id] ?? 0;
                  return (
                    <article className="menu-row" key={item.id}>
                      <div className="menu-item-visual">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.name} loading="lazy" />
                        ) : (
                          <ShoppingBag size={24} />
                        )}
                      </div>
                      <div className="menu-item-info">
                        <h3>{item.name}</h3>
                        <p>{formatVnd(item.price)}</p>
                      </div>
                      <div
                        className="quantity-control"
                        aria-label={`Số lượng ${item.name}`}
                      >
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.id, -1)}
                          disabled={quantity === 0}
                        >
                          <Minus size={18} />
                        </button>
                        <span>{quantity}</span>
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.id, 1)}
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })}

        {(() => {
          const uncategorizedItems = items.filter((i) => !i.category_id);
          if (uncategorizedItems.length === 0) return null;
          
          return (
            <div style={{ marginBottom: '32px' }}>
              <h2 style={{ fontSize: '1.2rem', marginBottom: '16px', color: 'var(--muted)', position: 'sticky', top: 0, background: 'var(--background)', padding: '10px 0', zIndex: 10 }}>Món khác</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {uncategorizedItems.map((item) => {
                  const quantity = cart[item.id] ?? 0;
                  return (
                    <article className="menu-row" key={item.id}>
                      <div className="menu-item-visual">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.name} loading="lazy" />
                        ) : (
                          <ShoppingBag size={24} />
                        )}
                      </div>
                      <div className="menu-item-info">
                        <h3>{item.name}</h3>
                        <p>{formatVnd(item.price)}</p>
                      </div>
                      <div
                        className="quantity-control"
                        aria-label={`Số lượng ${item.name}`}
                      >
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.id, -1)}
                          disabled={quantity === 0}
                        >
                          <Minus size={18} />
                        </button>
                        <span>{quantity}</span>
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.id, 1)}
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </section>

      <footer className="cart-bar">
        <div>
          <strong>{formatVnd(total)}</strong>
          <span>{totalQuantity} món</span>
        </div>
        <button type="button" onClick={submitOrder} disabled={!canSubmit}>
          {isPending ? <span className="loader" /> : <Send size={18} />}
          {isPending ? 'Đang gửi...' : 'Gửi đơn'}
        </button>
      </footer>
    </main>
  );
}
