'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Clock, ChefHat, CheckCircle2 } from 'lucide-react';
import { STATUS_LABELS } from '../lib/labels';
import type { Order, OrderStatus } from '../lib/types';
import { formatVnd, requestJson } from './clientApi';

type OrdersResponse = {
  orders: Order[];
};

const STATUSES: OrderStatus[] = ['pending', 'preparing', 'done'];

const STATUS_ICONS: Record<OrderStatus, React.ReactNode> = {
  pending: <Clock size={16} />,
  preparing: <ChefHat size={16} />,
  done: <CheckCircle2 size={16} />,
};

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [newOrderIds, setNewOrderIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const seenIds = useRef<Set<number>>(new Set());
  const hasLoaded = useRef(false);

  useEffect(() => {
    let isMounted = true;

    async function loadOrders() {
      try {
        const data = await requestJson<OrdersResponse>('/api/orders');

        if (!isMounted) {
          return;
        }

        const incomingIds = new Set(data.orders.map((order) => order.id));
        const freshIds = hasLoaded.current
          ? new Set(
              data.orders
                .filter((order) => !seenIds.current.has(order.id))
                .map((order) => order.id)
            )
          : new Set<number>();

        seenIds.current = incomingIds;
        hasLoaded.current = true;
        setOrders(data.orders);
        setNewOrderIds(freshIds);
        setError(null);
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Không tải được danh sách đơn.'
          );
        }
      }
    }

    void loadOrders();
    const timer = window.setInterval(() => void loadOrders(), 3000);

    return () => {
      isMounted = false;
      window.clearInterval(timer);
    };
  }, []);

  function updateStatus(orderId: number, status: OrderStatus) {
    startTransition(async () => {
      try {
        await requestJson(`/api/orders/${orderId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });

        setOrders((current) =>
          current.map((order) =>
            order.id === orderId ? { ...order, status } : order
          )
        );
        setError(null);
      } catch (updateError) {
        setError(
          updateError instanceof Error
            ? updateError.message
            : 'Không cập nhật được trạng thái đơn.'
        );
      }
    });
  }

  return (
    <section className="admin-workspace">
      <div className="admin-topline">
        <div>
          <p className="eyebrow">Hàng đợi realtime</p>
          <h1>Đơn gọi món</h1>
        </div>
        <p>Tự cập nhật mỗi 3 giây</p>
      </div>

      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}

      <div className="status-columns">
        {STATUSES.map((status) => {
          const statusOrders = orders.filter(
            (order) => order.status === status
          );

          return (
            <section className="status-column" key={status}>
              <header>
                <span className={`status-dot ${status}`} />
                <h2>{STATUS_LABELS[status]}</h2>
                <strong>{statusOrders.length}</strong>
              </header>

              {statusOrders.length === 0 ? (
                <p className="muted">Chưa có đơn.</p>
              ) : null}

              {statusOrders.map((order) => (
                <article
                  className={`order-ticket ${newOrderIds.has(order.id) ? 'is-new' : ''}`}
                  key={order.id}
                >
                  <div className="ticket-head">
                    <div>
                      <h3>#{order.id}</h3>
                      <p>{order.table_name ?? `Bàn ${order.table_id}`}</p>
                    </div>
                    <time>
                      {new Date(order.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </time>
                  </div>

                  <ul>
                    {order.items.map((item) => (
                      <li key={item.item_id}>
                        <span>
                          {item.quantity}x {item.name}
                        </span>
                        <span>{formatVnd(item.price * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="ticket-total">
                    <span>Tổng cộng</span>
                    <strong>{formatVnd(order.total)}</strong>
                  </div>

                  <div className="ticket-actions">
                    {STATUSES.map((nextStatus) => (
                      <button
                        type="button"
                        key={nextStatus}
                        className={nextStatus}
                        disabled={isPending || order.status === nextStatus}
                        onClick={() => updateStatus(order.id, nextStatus)}
                      >
                        {STATUS_ICONS[nextStatus]} {STATUS_LABELS[nextStatus]}
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </section>
  );
}
