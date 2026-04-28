import type { D1Result } from '@cloudflare/workers-types';
import type { Order, OrderStatus } from './types';

type OrderRow = {
  id: number;
  table_id: number;
  table_name: string | null;
  status: OrderStatus;
  created_at: string;
  item_id: number | null;
  item_name: string | null;
  price: number | null;
  image_url: string | null;
  quantity: number | null;
};

export function generateOrderId(): number {
  const suffix = new Uint32Array(1);
  crypto.getRandomValues(suffix);
  return Date.now() * 4096 + (suffix[0] % 4096);
}

export function groupOrderRows(rows: OrderRow[]): Order[] {
  const orders = new Map<number, Order>();

  for (const row of rows) {
    let order = orders.get(row.id);

    if (!order) {
      order = {
        id: row.id,
        table_id: row.table_id,
        table_name: row.table_name,
        status: row.status,
        created_at: row.created_at,
        items: [],
        total: 0,
      };
      orders.set(row.id, order);
    }

    if (
      row.item_id !== null &&
      row.item_name !== null &&
      row.price !== null &&
      row.quantity !== null
    ) {
      order.items.push({
        item_id: row.item_id,
        name: row.item_name,
        price: row.price,
        image_url: row.image_url,
        quantity: row.quantity,
      });
      order.total += row.price * row.quantity;
    }
  }

  return Array.from(orders.values());
}

export function assertBatchSuccess(results: D1Result<unknown>[]) {
  for (const result of results) {
    if (!result.success) {
      throw new Error(result.error ?? 'D1 batch failed');
    }
  }
}
