import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await getDb()
    .prepare('SELECT 1 AS ok')
    .first<{ ok: number }>();

  return NextResponse.json({
    ok: result?.ok === 1,
    database: 'DB',
  });
}
