---
phase: 01-working-pipeline
plan: 05
subsystem: ui
tags: [next.js, react, polling, ui, split-layout, job-list, submit-form]

# Dependency graph
requires:
  - phase: 01-working-pipeline
    plan: 04
    provides: "POST /api/jobs, GET /api/jobs/[id], GET /api/jobs/[id]/download, GET /api/profiles"
provides:
  - Split-layout root page (src/app/page.tsx)
  - SubmitForm component (src/components/submit-form.tsx)
  - JobList component (src/components/job-list.tsx)
  - JobRow component (src/components/job-row.tsx)
  - useJobs polling hook (src/hooks/use-jobs.ts)
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "base-ui CollapsibleTrigger has no asChild prop — style directly via className"
    - "base-ui Select onValueChange signature is (value: string | null, ...) — guard with if(v) before setState"
    - "useEffect polling pattern: derive activeIds from jobs state, setInterval in effect, return clearInterval cleanup"

key-files:
  created:
    - src/hooks/use-jobs.ts
    - src/components/job-row.tsx
    - src/components/job-list.tsx
    - src/components/submit-form.tsx
  modified:
    - src/app/page.tsx

key-decisions:
  - "base-ui CollapsibleTrigger has no asChild — removed asChild, styled trigger directly with className"
  - "base-ui Select onValueChange passes string|null — use if(v) guard instead of direct setState"
  - "polling in useEffect with activeIds derived from jobs state — stops automatically when all jobs reach terminal status"

patterns-established:
  - "Client polling hook: derive non-terminal IDs from state, setInterval in useEffect, clearInterval on cleanup"
  - "Job status badge using STATUS_LABELS/STATUS_VARIANT maps — extendable for new statuses"
  - "Download via window.open to new tab — browser handles Content-Disposition attachment"

requirements-completed: [PIPE-01, PIPE-02, PIPE-03, PIPE-04, PIPE-05, PIPE-07, JOB-01, JOB-04]

# Metrics
duration: 15min
completed: 2026-05-14
---

# Phase 1 Plan 05: UI (Split-Layout, Submit Form, Live Job List) Summary

**Split-layout Next.js UI with URL submission form on the left, live-polling job list on the right — closing the core pipeline loop so users can paste a YouTube URL and get a downloadable workbook without manual steps**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-05-14T01:24:41Z
- **Completed:** 2026-05-14 (pending human checkpoint)
- **Tasks:** 2 of 3 complete (Task 3 is human-verify checkpoint)
- **Files modified:** 5 (4 new + 1 replaced)

## Accomplishments

- `useJobs` hook: client-side polling at 1500ms intervals; derives active job IDs from state; stops automatically when all jobs reach DONE or FAILED; `addJobs` callback prepends new jobs to list
- `JobRow`: renders URL (truncated), status badge (QUEUED/EXTRACTING/GENERATING/RENDERING/DONE/FAILED), inline error message on FAILED, Download PDF and Download DOCX buttons on DONE
- `JobList`: empty state with descriptive placeholder; scrollable list of JobRow when jobs exist
- `SubmitForm`: URL textarea (multi-line, one URL per line), collapsed Advanced options (transcript provider, AI provider, profile selector), form validation, POST to /api/jobs, clears textarea on success
- `page.tsx`: split layout with `lg:grid-cols-2` — SubmitForm left, JobList right; wired via useJobs

## Task Commits

1. **Task 1: Polling hook, job row, and job list** - `e3231c1` (feat)
2. **Task 2: Submit form and split-layout page** - `ca879ab` (feat)
3. **Task 3: Human end-to-end verification** — CHECKPOINT (awaiting human)

## Files Created/Modified

- `src/hooks/use-jobs.ts` — client polling hook with addJobs callback
- `src/components/job-row.tsx` — single job row with badge, error, download buttons
- `src/components/job-list.tsx` — empty state + list of JobRow
- `src/components/submit-form.tsx` — URL textarea, Advanced options collapsible, submit handler
- `src/app/page.tsx` — split-layout root page (replaced Next.js default)

## Decisions Made

- base-ui `CollapsibleTrigger` has no `asChild` prop (unlike Radix) — removed `asChild`, styled the trigger directly with `className`
- base-ui `Select` `onValueChange` signature is `(value: string | null, eventDetails) => void` — used `if (v) setState(v)` guard instead of passing `setState` directly
- Polling uses `useEffect` with `jobs` as dependency — derives `activeIds` fresh each render, so new jobs are automatically picked up and terminal jobs stop being polled

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] CollapsibleTrigger asChild prop does not exist on base-ui**
- **Found during:** Task 2 npm run build TypeScript check
- **Issue:** Plan code used `<CollapsibleTrigger asChild>` but the project uses `@base-ui/react` not Radix, which does not support the `asChild` composition pattern
- **Fix:** Removed `asChild`, applied button styling directly via `className` on `CollapsibleTrigger`
- **Files modified:** src/components/submit-form.tsx
- **Commit:** ca879ab

**2. [Rule 1 - Bug] base-ui Select onValueChange passes string|null not string**
- **Found during:** Task 2 npm run build TypeScript check
- **Issue:** `onValueChange={setTranscriptProvider}` fails because base-ui passes `string | null` but `setState` expects `SetStateAction<string>`
- **Fix:** Wrapped with `v => { if (v) setState(v); }` for all three Select components
- **Files modified:** src/components/submit-form.tsx
- **Commit:** ca879ab

---

**Total deviations:** 2 auto-fixed (base-ui API differences from Radix assumptions in plan)
**Impact on plan:** Both fixes preserve identical UX. No scope creep.

## Self-Check: PENDING

Task 3 is a human checkpoint — self-check will be confirmed after human approval.
