import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db/index';
import { profiles } from '@/lib/db/schema';
import { asc } from 'drizzle-orm';

// force-dynamic: profile list can change between requests (Phase 2 will add CRUD)
export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDb();
  const allProfiles = await db
    .select({ id: profiles.id, name: profiles.name, isDefault: profiles.isDefault })
    .from(profiles)
    .orderBy(asc(profiles.name));
  return NextResponse.json({ profiles: allProfiles });
}
