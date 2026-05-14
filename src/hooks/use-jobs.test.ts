/**
 * Tests for use-jobs hook logic.
 * Because this is a React hook we cannot render it in a node test env without jsdom.
 * We extract and test the pure merge / sort logic that addJobs relies on.
 *
 * These tests validate the behaviour described in the plan:
 *   - ID-based merge (no duplicates)
 *   - Newest-first sort order preserved after merge
 *   - videoTitle field presence on JobState
 */

import type { JobState } from './use-jobs';

// ── helper ────────────────────────────────────────────────────────────────────

/** Pure implementation of the addJobs merge logic extracted from the hook. */
function mergeJobs(prev: JobState[], incoming: JobState[]): JobState[] {
  const map = new Map(prev.map(j => [j.id, j]));
  incoming.forEach(j => map.set(j.id, j));
  return Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
}

function makeJob(overrides: Partial<JobState> & { id: string }): JobState {
  return {
    youtubeUrl: 'https://youtube.com/watch?v=abc',
    status: 'DONE',
    errorMessage: null,
    pdfPath: null,
    docxPath: null,
    transcriptProvider: 'youtube',
    aiProvider: 'openai',
    profileId: 'profile-1',
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  };
}

// ── tests ─────────────────────────────────────────────────────────────────────

describe('mergeJobs (addJobs logic)', () => {
  it('returns incoming jobs when prev is empty', () => {
    const incoming = [makeJob({ id: 'a', createdAt: 2000 })];
    const result = mergeJobs([], incoming);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('a');
  });

  it('deduplicates jobs by ID — incoming wins', () => {
    const existing = makeJob({ id: 'a', status: 'QUEUED', createdAt: 2000 });
    const update = makeJob({ id: 'a', status: 'DONE', createdAt: 2000 });
    const result = mergeJobs([existing], [update]);
    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('DONE');
  });

  it('keeps non-conflicting jobs from prev', () => {
    const prev = [makeJob({ id: 'a', createdAt: 2000 })];
    const incoming = [makeJob({ id: 'b', createdAt: 3000 })];
    const result = mergeJobs(prev, incoming);
    expect(result).toHaveLength(2);
    expect(result.map(j => j.id)).toContain('a');
    expect(result.map(j => j.id)).toContain('b');
  });

  it('sorts newest-first by createdAt', () => {
    const prev = [
      makeJob({ id: 'old', createdAt: 1000 }),
      makeJob({ id: 'mid', createdAt: 2000 }),
    ];
    const incoming = [makeJob({ id: 'new', createdAt: 3000 })];
    const result = mergeJobs(prev, incoming);
    expect(result[0].id).toBe('new');
    expect(result[1].id).toBe('mid');
    expect(result[2].id).toBe('old');
  });

  it('handles empty incoming without touching prev', () => {
    const prev = [makeJob({ id: 'a', createdAt: 1000 })];
    const result = mergeJobs(prev, []);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('a');
  });
});

describe('JobState interface', () => {
  it('accepts videoTitle as optional field', () => {
    // This is a compile-time check: if JobState gains videoTitle the type assignment compiles.
    const withTitle: JobState = makeJob({ id: 'x', videoTitle: 'My Video' });
    const withoutTitle: JobState = makeJob({ id: 'y' });
    const withNullTitle: JobState = makeJob({ id: 'z', videoTitle: null });
    expect(withTitle.videoTitle).toBe('My Video');
    expect(withoutTitle.videoTitle).toBeUndefined();
    expect(withNullTitle.videoTitle).toBeNull();
  });
});
