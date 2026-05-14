'use client';

import { JobRow } from './job-row';
import type { JobState } from '@/hooks/use-jobs';

export function JobList({ jobs }: { jobs: JobState[] }) {
  if (jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground text-sm">
        <p>No jobs yet.</p>
        <p className="mt-1">Paste a YouTube URL on the left and click Generate Workbook.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 overflow-y-auto">
      {jobs.map(job => (
        <JobRow key={job.id} job={job} />
      ))}
    </div>
  );
}
