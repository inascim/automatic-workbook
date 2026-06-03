import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { getDb } from '@/lib/db/index';
import { jobs, profiles } from '@/lib/db/schema';
import { enqueuePipelineJob } from '@/lib/pipeline/index';
import { eq, desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function DELETE() {
  const db = getDb();
  await db.delete(jobs);
  return NextResponse.json({ ok: true });
}

export async function GET(_req?: Request) {
  const db = getDb();
  const allJobs = await db
    .select({
      id: jobs.id,
      youtubeUrl: jobs.youtubeUrl,
      videoTitle: jobs.videoTitle,
      status: jobs.status,
      failedStep: jobs.failedStep,
      errorMessage: jobs.errorMessage,
      transcriptProvider: jobs.transcriptProvider,
      aiProvider: jobs.aiProvider,
      profileId: jobs.profileId,
      pdfPath: jobs.pdfPath,
      docxPath: jobs.docxPath,
      createdAt: jobs.createdAt,
      updatedAt: jobs.updatedAt,
    })
    .from(jobs)
    .orderBy(desc(jobs.createdAt));
  return NextResponse.json({ jobs: allJobs });
}

const AI_MODELS = [
  'claude-haiku-4-5-20251001',
  'claude-sonnet-4-5-20251001',
  'claude-opus-4-5-20251001',
  'gpt-4o',
  'gemini-2.0-flash',
] as const;

const urlSubmitSchema = z.object({
  mode: z.literal('youtube').optional(),
  urls: z.array(z.string().url()).min(1, 'No URLs provided'),
  transcriptProvider: z.enum(['youtube-captions', 'whisper', 'gemini']).default('youtube-captions'),
  aiProvider: z.enum(['claude', 'openai', 'gemini']).default('claude'),
  aiModel: z.enum(AI_MODELS).default('claude-haiku-4-5-20251001'),
  profileId: z.string().optional(),
});

const fileSubmitSchema = z.object({
  mode: z.literal('file'),
  transcriptText: z.string().min(1, 'File content is empty'),
  fileName: z.string().min(1),
  aiProvider: z.enum(['claude', 'openai', 'gemini']).default('claude'),
  aiModel: z.enum(AI_MODELS).default('claude-haiku-4-5-20251001'),
  profileId: z.string().optional(),
});

function isYouTubeUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.hostname === 'www.youtube.com' ||
      u.hostname === 'youtube.com' ||
      u.hostname === 'youtu.be'
    );
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const isFileMode = typeof body === 'object' && body !== null && (body as Record<string, unknown>).mode === 'file';

  if (isFileMode) {
    const parsed = fileSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
    }
    const { transcriptText, fileName, aiProvider, aiModel, profileId } = parsed.data;

    const db = getDb();
    let resolvedProfileId = profileId;
    if (!resolvedProfileId) {
      const defaultProfile = await db.query.profiles.findFirst({ where: eq(profiles.isDefault, true) });
      if (!defaultProfile) {
        return NextResponse.json({ error: 'No default profile found.' }, { status: 500 });
      }
      resolvedProfileId = defaultProfile.id;
    }

    const now = Date.now();
    const job = {
      id: uuidv4(),
      youtubeUrl: fileName,
      status: 'QUEUED',
      transcriptProvider: 'txt-file',
      aiProvider,
      aiModel,
      profileId: resolvedProfileId!,
      transcriptText,
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(jobs).values([job]);
    enqueuePipelineJob(job.id).catch(err => console.error(`[API] Failed to enqueue job ${job.id}:`, err));
    return NextResponse.json({ jobs: [job] }, { status: 201 });
  }

  const parsed = urlSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  }

  const { urls, transcriptProvider, aiProvider, aiModel, profileId } = parsed.data;

  // Validate all URLs are YouTube
  for (const url of urls) {
    if (!isYouTubeUrl(url)) {
      return NextResponse.json({ error: `Invalid YouTube URL: ${url}` }, { status: 400 });
    }
  }

  const db = getDb();

  // Resolve profileId: use provided, else use default profile
  let resolvedProfileId = profileId;
  if (!resolvedProfileId) {
    const defaultProfile = await db.query.profiles.findFirst({
      where: eq(profiles.isDefault, true),
    });
    if (!defaultProfile) {
      return NextResponse.json(
        { error: 'No default profile found. Database may not be initialized.' },
        { status: 500 }
      );
    }
    resolvedProfileId = defaultProfile.id;
  }

  const now = Date.now();
  const createdJobs = urls.map(url => ({
    id: uuidv4(),
    youtubeUrl: url,
    status: 'QUEUED',
    transcriptProvider,
    aiProvider,
    aiModel,
    profileId: resolvedProfileId!,
    createdAt: now,
    updatedAt: now,
  }));

  // Insert all jobs in one call
  await db.insert(jobs).values(createdJobs);

  // Enqueue all jobs (fire and forget — processing happens in p-queue)
  for (const job of createdJobs) {
    enqueuePipelineJob(job.id).catch(err =>
      console.error(`[API] Failed to enqueue job ${job.id}:`, err)
    );
  }

  return NextResponse.json({ jobs: createdJobs }, { status: 201 });
}
