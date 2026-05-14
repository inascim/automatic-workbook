import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { getDb } from '@/lib/db/index';
import { jobs, profiles } from '@/lib/db/schema';
import { enqueuePipelineJob } from '@/lib/pipeline/index';
import { eq } from 'drizzle-orm';

const submitSchema = z.object({
  urls: z.array(z.string().url()).min(1, 'No URLs provided'),
  transcriptProvider: z.enum(['youtube-captions', 'whisper', 'gemini']).default('youtube-captions'),
  aiProvider: z.enum(['claude', 'openai', 'gemini']).default('claude'),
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

  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  }

  const { urls, transcriptProvider, aiProvider, profileId } = parsed.data;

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
