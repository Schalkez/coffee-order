import { getDb } from '../../../../lib/db';
import { isObject, jsonError, jsonOk, readJson } from '../../../../lib/api';
import { ORDER_STATUSES, type OrderStatus } from '../../../../lib/types';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ id: string }>;
};

function parseId(value: string) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === 'string' && ORDER_STATUSES.includes(value as OrderStatus)
  );
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);

  if (id === null) {
    return jsonError('bad_request', 'ID đơn không hợp lệ.', 400);
  }

  let body: unknown;

  try {
    body = await readJson(request);
  } catch {
    return jsonError('bad_json', 'Dữ liệu gửi lên phải là JSON hợp lệ.', 400);
  }

  if (!isObject(body) || !isOrderStatus(body.status)) {
    return jsonError(
      'bad_request',
      'Trạng thái phải là pending, preparing hoặc done.',
      400
    );
  }

  const row = await getDb()
    .prepare(
      'UPDATE orders SET status = ? WHERE id = ? RETURNING id, table_id, status, created_at'
    )
    .bind(body.status, id)
    .first<{
      id: number;
      table_id: number;
      status: OrderStatus;
      created_at: string;
    }>();

  if (!row) {
    return jsonError('not_found', 'Không tìm thấy đơn.', 404);
  }

  return jsonOk({ order: row });
}
