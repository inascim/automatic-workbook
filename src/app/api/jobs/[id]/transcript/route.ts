import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db/index';
import { jobs } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const job = await db.query.jobs.findFirst({ where: eq(jobs.id, id) });
  if (!job) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!job.transcriptText) return NextResponse.json({ error: 'No transcript available' }, { status: 404 });
  return NextResponse.json({ transcript: job.transcriptText });
}
