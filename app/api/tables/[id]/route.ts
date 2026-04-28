import { getDb } from '../../../../lib/db';
import { jsonError, jsonOk } from '../../../../lib/api';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ id: string }>;
};

function parseId(value: string) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const id = parseId(rawId);

  if (id === null) {
    return jsonError('bad_request', 'ID bàn không hợp lệ.', 400);
  }

  try {
    const result = await getDb()
      .prepare('DELETE FROM tables WHERE id = ?')
      .bind(id)
      .run();

    if (result.meta.changes === 0) {
      return jsonError('not_found', 'Không tìm thấy bàn.', 404);
    }

    return jsonOk({ ok: true });
  } catch {
    return jsonError('conflict', 'Bàn đã có đơn cũ nên không thể xoá.', 409);
  }
}
