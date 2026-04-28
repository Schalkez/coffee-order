import type { D1PreparedStatement } from '@cloudflare/workers-types';
import { getDb } from '../../../lib/db';
import {
  asPositiveInteger,
  isObject,
  jsonError,
  jsonOk,
  readJson,
} from '../../../lib/api';
import {
  assertBatchSuccess,
  generateOrderId,
  groupOrderRows,
} from '../../../lib/orders';
import type { OrderStatus } from '../../../lib/types';

export const dynamic = 'force-dynamic';

type SubmittedOrderItem = {
  item_id: number;
  quantity: number;
};

type MenuAvailabilityRow = {
  id: number;
  is_available: number;
};

type OrderQueryRow = {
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

function normalizeItems(value: unknown): SubmittedOrderItem[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const merged = new Map<number, number>();

  for (const item of value) {
    if (!isObject(item)) {
      return null;
    }

    const itemId = asPositiveInteger(item.item_id);
    const quantity = asPositiveInteger(item.quantity);

    if (itemId === null || quantity === null) {
      return null;
    }

    merged.set(itemId, (merged.get(itemId) ?? 0) + quantity);
  }

  return Array.from(merged, ([item_id, quantity]) => ({ item_id, quantity }));
}

export async function GET() {
  const { results } = await getDb()
    .prepare(
      `SELECT
        o.id,
        o.table_id,
        t.name AS table_name,
        o.status,
        o.created_at,
        oi.item_id,
        mi.name AS item_name,
        mi.price,
        mi.image_url,
        oi.quantity
      FROM orders o
      LEFT JOIN tables t ON t.id = o.table_id
      LEFT JOIN order_items oi ON oi.order_id = o.id
      LEFT JOIN menu_items mi ON mi.id = oi.item_id
      ORDER BY datetime(o.created_at) DESC, o.id DESC`
    )
    .all<OrderQueryRow>();

  return jsonOk({ orders: groupOrderRows(results) });
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await readJson(request);
  } catch {
    return jsonError('bad_json', 'Dữ liệu gửi lên phải là JSON hợp lệ.', 400);
  }

  if (!isObject(body)) {
    return jsonError('bad_request', 'Dữ liệu gửi lên không hợp lệ.', 400);
  }

  const tableId = asPositiveInteger(body.table_id);
  const items = normalizeItems(body.items);

  if (tableId === null || !items) {
    return jsonError(
      'bad_request',
      'Đơn cần có mã bàn và ít nhất một món hợp lệ.',
      400
    );
  }

  const db = getDb();
  const table = await db
    .prepare('SELECT id FROM tables WHERE id = ?')
    .bind(tableId)
    .first<{ id: number }>();

  if (!table) {
    return jsonError('bad_request', 'Mã bàn không hợp lệ.', 400);
  }

  const placeholders = items.map(() => '?').join(', ');
  const menuRows = await db
    .prepare(
      `SELECT id, is_available FROM menu_items WHERE id IN (${placeholders})`
    )
    .bind(...items.map((item) => item.item_id))
    .all<MenuAvailabilityRow>();

  const menuById = new Map(menuRows.results.map((row) => [row.id, row]));
  const unavailable = items.some(
    (item) => menuById.get(item.item_id)?.is_available !== 1
  );

  if (menuRows.results.length !== items.length || unavailable) {
    return jsonError(
      'bad_request',
      'Một hoặc nhiều món đã tạm ngưng bán.',
      400
    );
  }

  const orderId = generateOrderId();
  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        "INSERT INTO orders (id, table_id, status) VALUES (?, ?, 'pending')"
      )
      .bind(orderId, tableId),
    ...items.map((item) =>
      db
        .prepare(
          'INSERT INTO order_items (order_id, item_id, quantity) VALUES (?, ?, ?)'
        )
        .bind(orderId, item.item_id, item.quantity)
    ),
  ];

  try {
    assertBatchSuccess(await db.batch(statements));
  } catch {
    return jsonError('server_error', 'Không tạo được đơn.', 500);
  }

  const { results } = await db
    .prepare(
      `SELECT
        o.id,
        o.table_id,
        t.name AS table_name,
        o.status,
        o.created_at,
        oi.item_id,
        mi.name AS item_name,
        mi.price,
        mi.image_url,
        oi.quantity
      FROM orders o
      LEFT JOIN tables t ON t.id = o.table_id
      LEFT JOIN order_items oi ON oi.order_id = o.id
      LEFT JOIN menu_items mi ON mi.id = oi.item_id
      WHERE o.id = ?`
    )
    .bind(orderId)
    .all<OrderQueryRow>();

  return jsonOk({ order: groupOrderRows(results)[0] }, { status: 201 });
}
