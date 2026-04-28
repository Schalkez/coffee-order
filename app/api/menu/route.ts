import { getDb } from '../../../lib/db';
import {
  asNonEmptyString,
  asPositiveInteger,
  isObject,
  jsonError,
  jsonOk,
  readJson,
} from '../../../lib/api';
import type { MenuItem } from '../../../lib/types';

export const dynamic = 'force-dynamic';

type MenuItemRow = Omit<MenuItem, 'is_available'> & {
  is_available: number;
  category_id: number | null;
};

function toMenuItem(row: MenuItemRow): MenuItem {
  return {
    ...row,
    is_available: row.is_available === 1,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const availableOnly = url.searchParams.get('available') === '1';
  const db = getDb();

  const query = availableOnly
    ? 'SELECT id, name, price, image_url, is_available, category_id FROM menu_items WHERE is_available = 1 ORDER BY id DESC'
    : 'SELECT id, name, price, image_url, is_available, category_id FROM menu_items ORDER BY id DESC';

  const { results } = await db.prepare(query).all<MenuItemRow>();

  return jsonOk({ items: results.map(toMenuItem) });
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
  const price = asPositiveInteger(body.price);
  const imageUrl =
    typeof body.image_url === 'string' && body.image_url.trim()
      ? body.image_url.trim()
      : null;
  const isAvailable =
    typeof body.is_available === 'boolean' ? body.is_available : true;
  const categoryId =
    typeof body.category_id === 'number' && Number.isInteger(body.category_id)
      ? body.category_id
      : null;

  if (!name || price === null) {
    return jsonError(
      'bad_request',
      'Món cần có tên và giá là số nguyên dương.',
      400
    );
  }

  const row = await getDb()
    .prepare(
      'INSERT INTO menu_items (name, price, image_url, is_available, category_id) VALUES (?, ?, ?, ?, ?) RETURNING id, name, price, image_url, is_available, category_id'
    )
    .bind(name, price, imageUrl, isAvailable ? 1 : 0, categoryId)
    .first<MenuItemRow>();

  if (!row) {
    return jsonError('server_error', 'Không tạo được món.', 500);
  }

  return jsonOk({ item: toMenuItem(row) }, { status: 201 });
}
