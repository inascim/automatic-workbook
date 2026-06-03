import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db/index';
import { jobs, profiles } from '@/lib/db/schema';
import { getQueue } from '@/lib/queue/index';
import { YouTubeCaptionsProvider } from '@/lib/providers/youtube-captions';
import { WhisperProvider } from '@/lib/providers/whisper';
import { getModel, type AIProviderName, type AIModelId } from '@/lib/providers/model-factory';
import { generateChunkedWorkbook } from '@/lib/pipeline/chunker';
import { renderWorkbookPdf } from '@/lib/pipeline/pdf';
import { renderWorkbookDocx } from '@/lib/pipeline/docx';
import { saveJobFiles } from '@/lib/pipeline/storage';
import type { TranscriptProvider } from '@/lib/pipeline/transcript';

async function fetchVideoTitle(youtubeUrl: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(youtubeUrl)}&format=json`
    );
    if (!res.ok) return null;
    const data = await res.json() as { title?: string };
    return data.title ?? null;
  } catch {
    return null;
  }
}

function getTranscriptProvider(providerName: string): TranscriptProvider {
  switch (providerName) {
    case 'whisper':
      return new WhisperProvider();
    case 'youtube-captions':
    default:
      return new YouTubeCaptionsProvider();
  }
}

function toHumanError(step: string, err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (step === 'EXTRACT') {
    if (msg.includes('private') || msg.includes('unavailable')) return 'Video is private or unavailable.';
    if (msg.includes('No captions')) return msg; // already human-readable from provider
    return `Failed to extract transcript: ${msg}`;
  }
  if (step === 'GENERATE') {
    if (msg.includes('quota') || msg.includes('rate limit') || msg.includes('429'))
      return 'AI quota exceeded — check your API key and billing limits.';
    if (msg.includes('API key') || msg.includes('401') || msg.includes('403'))
      return 'Invalid or missing AI API key — check your environment variables.';
    return `Workbook generation failed: ${msg}`;
  }
  if (step === 'RENDER') {
    return `PDF generation failed: ${msg}`;
  }
  return msg;
}

export async function enqueuePipelineJob(jobId: string): Promise<void> {
  const queue = getQueue();

  queue.add(async () => {
    const db = getDb();

    // Helper: update job status and updatedAt
    async function setStatus(
      status: string,
      extra?: Partial<{
        failedStep: string;
        errorMessage: string;
        transcriptText: string;
        pdfPath: string;
        docxPath: string;
        mdPath: string;
      }>
    ) {
      await db
        .update(jobs)
        .set({ status, updatedAt: Date.now(), ...extra })
        .where(eq(jobs.id, jobId));
    }

    // Load job and profile
    const job = await db.query.jobs.findFirst({ where: eq(jobs.id, jobId) });
    if (!job) {
      console.error(`[Pipeline] Job ${jobId} not found`);
      return;
    }
    const profile = await db.query.profiles.findFirst({ where: eq(profiles.id, job.profileId) });
    if (!profile) {
      await setStatus('FAILED', {
        failedStep: 'GENERATE',
        errorMessage: `Profile not found: ${job.profileId}`,
      });
      return;
    }

    // Fetch video title in the background (best-effort, non-blocking)
    if (job.transcriptProvider !== 'txt-file') {
      fetchVideoTitle(job.youtubeUrl).then(title => {
        if (title) {
          db.update(jobs).set({ videoTitle: title, updatedAt: Date.now() }).where(eq(jobs.id, jobId)).catch(() => {});
        }
      });
    }

    // Step 1: Extract transcript (skip if already provided via file upload)
    let transcriptText: string;
    if (job.transcriptProvider === 'txt-file' && job.transcriptText) {
      transcriptText = job.transcriptText;
    } else {
      await setStatus('EXTRACTING');
      try {
        const provider = getTranscriptProvider(job.transcriptProvider);
        const result = await provider.fetchTranscript(job.youtubeUrl);
        transcriptText = result.text;
        await db.update(jobs).set({ transcriptText, updatedAt: Date.now() }).where(eq(jobs.id, jobId));
      } catch (err) {
        await setStatus('FAILED', {
          failedStep: 'EXTRACT',
          errorMessage: toHumanError('EXTRACT', err),
        });
        return;
      }
    }

    // Step 2: Generate workbook markdown
    await setStatus('GENERATING');
    let markdown: string;
    try {
      const model = getModel(job.aiProvider as AIProviderName, job.aiModel as AIModelId);
      markdown = await generateChunkedWorkbook(transcriptText, profile, model);
    } catch (err) {
      console.error('[Pipeline] GENERATE error:', err);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const e = err as any;
      console.error('[Pipeline] GENERATE error data:', JSON.stringify(e?.data?.error));
      console.error('[Pipeline] GENERATE error data:', JSON.stringify(e?.responseBody));
      await setStatus('FAILED', {
        failedStep: 'GENERATE',
        errorMessage: toHumanError('GENERATE', err),
      });
      return;
    }

    // Step 3: Render PDF and DOCX
    await setStatus('RENDERING');
    try {
      const [pdfBuffer, docxBuffer] = await Promise.all([
        renderWorkbookPdf(markdown),
        renderWorkbookDocx(markdown),
      ]);
      const { pdfPath, docxPath, mdPath } = await saveJobFiles(jobId, pdfBuffer, docxBuffer, markdown);
      await setStatus('DONE', { pdfPath, docxPath, mdPath });
    } catch (err) {
      await setStatus('FAILED', {
        failedStep: 'RENDER',
        errorMessage: toHumanError('RENDER', err),
      });
    }
  });
}
