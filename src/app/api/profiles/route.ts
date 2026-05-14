import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { getDb } from '@/lib/db/index';
import { profiles } from '@/lib/db/schema';
import { asc } from 'drizzle-orm';

// force-dynamic: profile list can change between requests
export const dynamic = 'force-dynamic';

const createProfileSchema = z.object({
  name: z.string().min(1).max(100),
  prompt: z.string().min(10),
});

export async function GET() {
  const db = getDb();
  const allProfiles = await db
    .select({ id: profiles.id, name: profiles.name, prompt: profiles.prompt, isDefault: profiles.isDefault })
    .from(profiles)
    .orderBy(asc(profiles.name));
  return NextResponse.json({ profiles: allProfiles });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = createProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  }

  const { name, prompt } = parsed.data;
  const db = getDb();
  const now = Date.now();
  const profile = {
    id: uuidv4(),
    name,
    prompt,
    isDefault: false,
    createdAt: now,
  };

  await db.insert(profiles).values([profile]);
  return NextResponse.json({ profile }, { status: 201 });
}
