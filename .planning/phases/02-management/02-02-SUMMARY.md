---
phase: 02-management
plan: "02"
subsystem: ui-hooks
tags: [ui, hooks, react, base-ui, dialog, job-history, transcript]
dependency_graph:
  requires: [02-01]
  provides: [job-history-persistence, transcript-preview-dialog]
  affects: [02-03, 02-04]
tech_stack:
  added: []
  patterns: [base-ui-render-prop, map-id-merge, effect-on-open]
key_files:
  created:
    - src/hooks/use-jobs.test.ts
  modified:
    - src/hooks/use-jobs.ts
    - src/components/job-row.tsx
decisions:
  - "ID-merge via Map(prev).set(incoming) preserves newest-first sort without duplicates across refresh cycles"
  - "@base-ui Dialog.Trigger/Close use render prop (not asChild) — base-ui does not support asChild pattern"
  - "Transcript fetch triggered by transcriptOpen in useEffect — lazy load avoids N requests on list render"
  - "videoTitle optional (string | null | undefined) — older history rows may lack it; fall back to truncated URL"
metrics:
  duration: 3 min
  completed: 2026-05-14
  tasks_completed: 2
  files_changed: 3
---

# Phase 2 Plan 02: Job History Persistence and Transcript Preview Summary

**One-liner:** Extended useJobs hook to load server history on mount with Map-based ID deduplication, and added @base-ui Dialog transcript preview to each DONE job row.

## Tasks Completed

| Task | Description | Commit | Tests |
|------|-------------|--------|-------|
| 1 | Extend useJobs: mount fetch, ID-merge, videoTitle field | 442b205 | 6 new unit tests |
| 2 | Add transcript preview Dialog to JobRow | b66ddc3 | — |

## What Was Built

### useJobs Hook (src/hooks/use-jobs.ts)

- Added `videoTitle?: string | null` to `JobState` interface
- New mount useEffect: `fetch('/api/jobs')` → seeds `setJobs(data.jobs)` on success, silently ignores errors
- `addJobs` now uses Map-based ID-merge instead of blind prepend:
  ```
  Map(prev).set(each incoming) → sort by createdAt desc
  ```
  Prevents duplicate rows when a freshly-submitted job later appears in server history

### useJobs Tests (src/hooks/use-jobs.test.ts)

Tests validate pure merge logic (React hooks not renderable in node env without jsdom):
- Empty prev → returns incoming
- Duplicate ID → incoming wins (status update)
- Non-conflicting IDs → both preserved
- Sort order: newest-first by createdAt
- Empty incoming → prev unchanged
- `videoTitle` optional field compiles and accepts string/null/undefined

### JobRow Component (src/components/job-row.tsx)

- Title display: `job.videoTitle ?? truncateUrl(job.youtubeUrl)` — shows video title when available
- Added local state: `transcriptOpen`, `transcript`, `transcriptLoading`
- useEffect fetches `/api/jobs/{id}/transcript` when `transcriptOpen` becomes true (lazy)
- "View Transcript" button added inside `isDone` section alongside download buttons
- @base-ui Dialog structure:
  - `Dialog.Root` with `open`/`onOpenChange` controlled state
  - `Dialog.Trigger` with `render={<Button>}` prop (not asChild)
  - `Dialog.Portal > Dialog.Backdrop + Dialog.Popup`
  - Loading / content / empty states inside popup
  - `Dialog.Close` with `render={<Button>}` prop

## Deviations from Plan

None — plan executed exactly as written.

## Verification

- TypeScript: 0 errors (`npx tsc --noEmit | grep "error TS" | wc -l` → 0)
- Tests: 6 passed (`src/hooks/use-jobs.test.ts`)
- Build: `npx next build` succeeded — all 9 routes compiled

## Self-Check: PASSED
