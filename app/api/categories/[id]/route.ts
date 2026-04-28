import { getDb } from '../../../../lib/db';
import { asNonEmptyString, isObject, jsonError, jsonOk, readJson } from '../../../../lib/api';
import type { Category } from '../../../../lib/types';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ id: string }>;
};

function parseId(value: string) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);

  if (id === null) {
    return jsonError('bad_request', 'ID danh mục không hợp lệ.', 400);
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
    .prepare('SELECT id FROM categories WHERE id = ?')
    .bind(id)
    .first<{ id: number }>();

  if (!existing) {
    return jsonError('not_found', 'Không tìm thấy danh mục.', 404);
  }

  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if ('name' in body) {
    const name = asNonEmptyString(body.name);
    if (!name) {
      return jsonError('bad_request', 'Tên danh mục không được để trống.', 400);
    }
    updates.push('name = ?');
    values.push(name);
  }

  if ('sort_order' in body) {
    let sort_order = body.sort_order;
    if (typeof sort_order !== 'number' || !Number.isInteger(sort_order)) {
      return jsonError('bad_request', 'Thứ tự hiển thị (sort_order) phải là số nguyên.', 400);
    }
    updates.push('sort_order = ?');
    values.push(sort_order);
  }

  if (updates.length === 0) {
    return jsonError('bad_request', 'Không có trường hợp lệ để cập nhật.', 400);
  }

  values.push(id);

  const row = await getDb()
    .prepare(
      `UPDATE categories SET ${updates.join(', ')} WHERE id = ? RETURNING id, name, sort_order`
    )
    .bind(...values)
    .first<Category>();

  if (!row) {
    return jsonError('server_error', 'Không cập nhật được danh mục.', 500);
  }

  return jsonOk({ category: row });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);

  if (id === null) {
    return jsonError('bad_request', 'ID danh mục không hợp lệ.', 400);
  }

  // Optional: check if the category exists first, but DELETE handles it if it doesn't.
  // SQLite with ON DELETE SET NULL on the foreign key will automatically set the category_id to NULL for related menu_items.
  
  const result = await getDb()
    .prepare('DELETE FROM categories WHERE id = ?')
    .bind(id)
    .run();

  if (result.meta.changes === 0) {
    return jsonError('not_found', 'Không tìm thấy danh mục.', 404);
  }

  return jsonOk({ ok: true });
}
