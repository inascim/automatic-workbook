'use client';

import { useState, useEffect, useCallback } from 'react';

export interface JobState {
  id: string;
  youtubeUrl: string;
  status: string;
  errorMessage: string | null;
  pdfPath: string | null;
  docxPath: string | null;
  transcriptProvider: string;
  aiProvider: string;
  profileId: string;
  createdAt: number;
  updatedAt: number;
  videoTitle?: string | null;
}

const TERMINAL_STATUSES = new Set(['DONE', 'FAILED']);
const POLL_INTERVAL_MS = 1500;

export function useJobs() {
  const [jobs, setJobs] = useState<JobState[]>([]);

  // Load persisted job history from the server on mount
  useEffect(() => {
    fetch('/api/jobs')
      .then(r => r.json())
      .then(data => {
        if (data.jobs && Array.isArray(data.jobs)) {
          setJobs(data.jobs as JobState[]);
        }
      })
      .catch(() => {}); // non-fatal — empty state is acceptable
  }, []);

  const addJobs = useCallback((newJobs: JobState[]) => {
    setJobs(prev => {
      const map = new Map(prev.map(j => [j.id, j]));
      newJobs.forEach(j => map.set(j.id, j));
      return Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
    });
  }, []);

  useEffect(() => {
    // Find all non-terminal jobs and poll for updates
    const activeIds = jobs
      .filter(j => !TERMINAL_STATUSES.has(j.status))
      .map(j => j.id);

    if (activeIds.length === 0) return;

    const interval = setInterval(async () => {
      const updates = await Promise.allSettled(
        activeIds.map(id =>
          fetch(`/api/jobs/${id}`).then(r => r.json() as Promise<JobState>)
        )
      );

      setJobs(prev => {
        const map = new Map(prev.map(j => [j.id, j]));
        updates.forEach(result => {
          if (result.status === 'fulfilled' && result.value?.id) {
            map.set(result.value.id, result.value);
          }
        });
        return Array.from(map.values());
      });
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [jobs]);

  const clearJobs = useCallback(async () => {
    await fetch('/api/jobs', { method: 'DELETE' });
    setJobs([]);
  }, []);

  return { jobs, addJobs, clearJobs };
}
