import { getDb } from '../../../lib/db';
import { asNonEmptyString, asPositiveInteger, isObject, jsonError, jsonOk, readJson } from '../../../lib/api';
import type { Category } from '../../../lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDb();
  const { results } = await db.prepare('SELECT id, name, sort_order FROM categories ORDER BY sort_order ASC, id ASC').all<Category>();
  return jsonOk({ categories: results });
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

  const name = asNonEmptyString(body.name);
  let sort_order = body.sort_order;
  
  if (typeof sort_order !== 'number' || !Number.isInteger(sort_order)) {
    sort_order = 0;
  }

  if (!name) {
    return jsonError('bad_request', 'Danh mục cần có tên.', 400);
  }

  const row = await getDb()
    .prepare('INSERT INTO categories (name, sort_order) VALUES (?, ?) RETURNING id, name, sort_order')
    .bind(name, sort_order)
    .first<Category>();

  if (!row) {
    return jsonError('server_error', 'Không tạo được danh mục.', 500);
  }

  return jsonOk({ category: row }, { status: 201 });
}
