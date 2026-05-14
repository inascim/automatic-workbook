import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db/index';
import { profiles } from '@/lib/db/schema';
import { eq, count } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  prompt: z.string().min(10).optional(),
});

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  }

  const db = getDb();
  const existing = await db.query.profiles.findFirst({ where: eq(profiles.id, id) });
  if (!existing) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const { name, prompt } = parsed.data;
  const updates: { name?: string; prompt?: string; updatedAt?: number } = {};
  if (name !== undefined) updates.name = name;
  if (prompt !== undefined) updates.prompt = prompt;

  if (Object.keys(updates).length > 0) {
    await db.update(profiles).set(updates).where(eq(profiles.id, id));
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  const profile = await db.query.profiles.findFirst({ where: eq(profiles.id, id) });
  if (!profile) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  if (profile.isDefault) {
    return NextResponse.json({ error: 'Cannot delete the default profile' }, { status: 409 });
  }

  const [{ value }] = await db.select({ value: count() }).from(profiles);
  if (value <= 1) {
    return NextResponse.json({ error: 'Cannot delete the last profile' }, { status: 409 });
  }

  await db.delete(profiles).where(eq(profiles.id, id));
  return NextResponse.json({ ok: true });
}
