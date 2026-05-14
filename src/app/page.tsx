'use client';

import Link from 'next/link';
import { SubmitForm } from '@/components/submit-form';
import { JobList } from '@/components/job-list';
import { useJobs } from '@/hooks/use-jobs';

export default function HomePage() {
  const { jobs, addJobs, clearJobs } = useJobs();

  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold">Automatic Workbook</h1>
          <Link
            href="/profiles"
            className="text-sm text-muted-foreground hover:text-foreground hover:underline transition-colors"
          >
            Manage Profiles →
          </Link>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left panel: Submit form */}
          <div className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">New Workbook</h2>
            <SubmitForm onJobsCreated={addJobs} />
          </div>

          {/* Right panel: Job history */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Jobs
                {jobs.length > 0 && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    ({jobs.length})
                  </span>
                )}
              </h2>
              {jobs.length > 0 && (
                <button
                  onClick={clearJobs}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                >
                  Clear history
                </button>
              )}
            </div>
            <JobList jobs={jobs} />
          </div>
        </div>
      </div>
    </main>
  );
}
