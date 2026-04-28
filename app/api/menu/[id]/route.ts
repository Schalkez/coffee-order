import { getDb } from '../../../../lib/db';
import {
  asNonEmptyString,
  asPositiveInteger,
  isObject,
  jsonError,
  jsonOk,
  readJson,
} from '../../../../lib/api';
import type { MenuItem } from '../../../../lib/types';

export const dynamic = 'force-dynamic';

type MenuItemRow = Omit<MenuItem, 'is_available'> & {
  is_available: number;
  category_id: number | null;
};

type RouteContext = {
  params: Promise<{ id: string }>;
};

function parseId(value: string) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function toMenuItem(row: MenuItemRow): MenuItem {
  return {
    ...row,
    is_available: row.is_available === 1,
  };
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);

  if (id === null) {
    return jsonError('bad_request', 'ID món không hợp lệ.', 400);
  }

  let body: unknown;

  try {
    body = await readJson(request);
  } catch {
    return jsonError('bad_json', 'Dữ liệu gửi lên phải là JSON hợp lệ.', 400);
  }

  if (!isObject(body)) {
    return jsonError('bad_request', 'Dữ liệu gửi lên không hợp lệ.', 400);
  }

  const existing = await getDb()
    .prepare('SELECT id FROM menu_items WHERE id = ?')
    .bind(id)
    .first<{ id: number }>();

  if (!existing) {
    return jsonError('not_found', 'Không tìm thấy món.', 404);
  }

  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if ('name' in body) {
    const name = asNonEmptyString(body.name);
    if (!name) {
      return jsonError('bad_request', 'Tên món không được để trống.', 400);
    }
    updates.push('name = ?');
    values.push(name);
  }

  if ('price' in body) {
    const price = asPositiveInteger(body.price);
    if (price === null) {
      return jsonError('bad_request', 'Giá phải là số nguyên dương.', 400);
    }
    updates.push('price = ?');
    values.push(price);
  }

  if ('image_url' in body) {
    if (body.image_url !== null && typeof body.image_url !== 'string') {
      return jsonError('bad_request', 'URL ảnh phải là chuỗi hoặc null.', 400);
    }
    updates.push('image_url = ?');
    values.push(
      typeof body.image_url === 'string' && body.image_url.trim()
        ? body.image_url.trim()
        : null
    );
  }

  if ('is_available' in body) {
    if (typeof body.is_available !== 'boolean') {
      return jsonError('bad_request', 'Trạng thái bán phải là boolean.', 400);
    }
    updates.push('is_available = ?');
    values.push(body.is_available ? 1 : 0);
  }

  if ('category_id' in body) {
    if (body.category_id !== null && (typeof body.category_id !== 'number' || !Number.isInteger(body.category_id))) {
      return jsonError('bad_request', 'ID danh mục phải là số nguyên hoặc null.', 400);
    }
    updates.push('category_id = ?');
    values.push(body.category_id);
  }

  if (updates.length === 0) {
    return jsonError('bad_request', 'Không có trường hợp lệ để cập nhật.', 400);
  }

  values.push(id);

  const row = await getDb()
    .prepare(
      `UPDATE menu_items SET ${updates.join(', ')} WHERE id = ? RETURNING id, name, price, image_url, is_available, category_id`
    )
    .bind(...values)
    .first<MenuItemRow>();

  if (!row) {
    return jsonError('server_error', 'Không cập nhật được món.', 500);
  }

  return jsonOk({ item: toMenuItem(row) });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);

  if (id === null) {
    return jsonError('bad_request', 'ID món không hợp lệ.', 400);
  }

  try {
    const result = await getDb()
      .prepare('DELETE FROM menu_items WHERE id = ?')
      .bind(id)
      .run();

    if (result.meta.changes === 0) {
      return jsonError('not_found', 'Không tìm thấy món.', 404);
    }

    return jsonOk({ ok: true });
  } catch {
    return jsonError(
      'conflict',
      'Món đã nằm trong đơn cũ. Hãy tạm ẩn món thay vì xoá.',
      409
    );
  }
}
