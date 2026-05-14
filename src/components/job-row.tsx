'use client';

import { useState, useEffect } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { JobState } from '@/hooks/use-jobs';

const STATUS_LABELS: Record<string, string> = {
  QUEUED: 'Waiting...',
  EXTRACTING: 'Extracting transcript',
  GENERATING: 'Generating workbook',
  RENDERING: 'Rendering PDF',
  DONE: 'Done',
  FAILED: 'Failed',
};

const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  QUEUED: 'secondary',
  EXTRACTING: 'secondary',
  GENERATING: 'secondary',
  RENDERING: 'secondary',
  DONE: 'default',
  FAILED: 'destructive',
};

function truncateUrl(url: string, maxLen = 50): string {
  try {
    const u = new URL(url);
    const display = u.hostname + u.pathname + (u.search || '');
    return display.length > maxLen ? display.slice(0, maxLen) + '…' : display;
  } catch {
    return url.slice(0, maxLen);
  }
}

function handleDownload(jobId: string, format: 'pdf' | 'docx' | 'md') {
  window.open(`/api/jobs/${jobId}/download?format=${format}`, '_blank');
}

export function JobRow({ job }: { job: JobState }) {
  const isDone = job.status === 'DONE';
  const isFailed = job.status === 'FAILED';

  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [transcriptLoading, setTranscriptLoading] = useState(false);

  useEffect(() => {
    if (!transcriptOpen) return;
    setTranscriptLoading(true);
    setTranscript(null);
    fetch(`/api/jobs/${job.id}/transcript`)
      .then(r => r.json())
      .then(data => setTranscript(data.transcript ?? null))
      .catch(() => setTranscript(null))
      .finally(() => setTranscriptLoading(false));
  }, [transcriptOpen, job.id]);

  const displayTitle = job.videoTitle ?? truncateUrl(job.youtubeUrl);

  const providerLabel = [job.aiProvider, job.transcriptProvider]
    .filter(Boolean)
    .join(' · ');

  const timestamp = new Date(job.createdAt).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  return (
    <div className="flex flex-col gap-2 p-4 border rounded-lg bg-card">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium truncate flex-1" title={job.youtubeUrl}>
          {displayTitle}
        </span>
        <Badge variant={STATUS_VARIANT[job.status] ?? 'secondary'}>
          {STATUS_LABELS[job.status] ?? job.status}
        </Badge>
      </div>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span>{timestamp}</span>
        {providerLabel && <span>{providerLabel}</span>}
      </div>

      {isFailed && job.errorMessage && (
        <p className="text-sm text-destructive">{job.errorMessage}</p>
      )}

      {isDone && (
        <div className="flex gap-2 mt-1 flex-wrap">
          <Button
            size="sm"
            variant="default"
            onClick={() => handleDownload(job.id, 'pdf')}
          >
            Download PDF
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleDownload(job.id, 'docx')}
          >
            Download DOCX
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleDownload(job.id, 'md')}
          >
            Download MD
          </Button>

          <Dialog.Root open={transcriptOpen} onOpenChange={(o) => setTranscriptOpen(o)}>
            <Dialog.Trigger render={<Button size="sm" variant="outline">View Transcript</Button>} />
            <Dialog.Portal>
              <Dialog.Backdrop className="fixed inset-0 bg-black/50 z-40" />
              <Dialog.Popup className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background border rounded-xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto z-50 shadow-lg">
                <Dialog.Title className="text-lg font-semibold mb-2">
                  Transcript — {job.videoTitle ?? truncateUrl(job.youtubeUrl)}
                </Dialog.Title>
                {transcriptLoading && (
                  <p className="text-sm text-muted-foreground">Loading transcript...</p>
                )}
                {!transcriptLoading && transcript && (
                  <pre className="text-sm whitespace-pre-wrap font-mono">{transcript}</pre>
                )}
                {!transcriptLoading && !transcript && (
                  <p className="text-sm text-muted-foreground">No transcript available for this job.</p>
                )}
                <Dialog.Close render={<Button variant="outline" className="mt-4">Close</Button>} />
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      )}
    </div>
  );
}
