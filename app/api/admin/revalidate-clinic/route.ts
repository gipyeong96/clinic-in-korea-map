import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'no-store, private' };

function isSafeId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 200 &&
    !value.includes('/') &&
    !value.includes('\\') &&
    !value.includes('..') &&
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

function secretsMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected) {
    return NextResponse.json(
      { error: 'Revalidation endpoint is not configured.' },
      { status: 503, headers }
    );
  }

  const provided = request.headers.get('x-revalidate-secret') || '';
  if (!provided || !secretsMatch(provided, expected)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401, headers });
  }

  let body: { id?: unknown; hiraCode?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400, headers });
  }

  if (!isSafeId(body.id)) {
    return NextResponse.json({ error: 'Invalid clinic id.' }, { status: 400, headers });
  }

  const targets = [body.id];
  if (isSafeId(body.hiraCode) && body.hiraCode !== body.id) {
    targets.push(body.hiraCode);
  }

  // Only invalidate the targeted clinic profile tag and path — never shared caches.
  const revalidated: string[] = [];
  for (const target of targets) {
    revalidateTag(`public-clinic-detail:${target}`);
    const path = `/clinics/detail/${encodeURIComponent(target)}`;
    revalidatePath(path);
    revalidated.push(path);
  }

  return NextResponse.json({ ok: true, revalidated }, { status: 200, headers });
}
