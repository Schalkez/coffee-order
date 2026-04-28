import { getDb } from '../../../lib/db';
import {
  asNonEmptyString,
  isObject,
  jsonError,
  jsonOk,
  readJson,
} from '../../../lib/api';
import type { CafeTable } from '../../../lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { results } = await getDb()
    .prepare('SELECT id, name FROM tables ORDER BY id DESC')
    .all<CafeTable>();
  return jsonOk({ tables: results });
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

  if (!name) {
    return jsonError('bad_request', 'Bàn cần có tên.', 400);
  }

  const row = await getDb()
    .prepare('INSERT INTO tables (name) VALUES (?) RETURNING id, name')
    .bind(name)
    .first<CafeTable>();

  if (!row) {
    return jsonError('server_error', 'Không tạo được bàn.', 500);
  }

  return jsonOk(
    { table: row, qr_url: `/order?table=${row.id}` },
    { status: 201 }
  );
}
