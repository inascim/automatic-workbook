---
phase: 01-working-pipeline
plan: 04
subsystem: api-routes
tags: [next.js, api-routes, zod, drizzle, sqlite, pipeline, download, profiles]

# Dependency graph
requires:
  - phase: 01-working-pipeline
    plan: 01
    provides: "getDb singleton, jobs/profiles schema"
  - phase: 01-working-pipeline
    plan: 03
    provides: "enqueuePipelineJob pipeline orchestrator"
provides:
  - POST /api/jobs — multi-URL job submission entry point (src/app/api/jobs/route.ts)
  - GET /api/jobs/[id] — job status polling with force-dynamic (src/app/api/jobs/[id]/route.ts)
  - GET /api/jobs/[id]/download — PDF/DOCX file streaming (src/app/api/jobs/[id]/download/route.ts)
  - GET /api/profiles — profile list for UI selector (src/app/api/profiles/route.ts)
affects: [01-05]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Zod v4 validation: use .issues not .errors for ZodError issue array access"
    - "Next.js 15 dynamic params: await params (Promise) before destructuring"
    - "force-dynamic export on polling routes to prevent Next.js response caching"
    - "Buffer to Uint8Array conversion for NextResponse body (TypeScript BodyInit type)"
    - "Fire-and-forget enqueue with .catch() logging for non-blocking job submission"

key-files:
  created:
    - src/app/api/jobs/route.ts
    - src/app/api/jobs/[id]/route.ts
    - src/app/api/jobs/[id]/download/route.ts
    - src/app/api/profiles/route.ts
    - src/app/api/jobs/route.test.ts

key-decisions:
  - "Zod v4 uses .issues not .errors — ZodError no longer has .errors property; must access via .issues array"
  - "Buffer not assignable to BodyInit in TypeScript — wrap with new Uint8Array(buffer) for NextResponse"
  - "fire-and-forget enqueue with .catch() logging — keeps POST response fast while pipeline runs async in p-queue"

patterns-established:
  - "Next.js 15 route params pattern: { params }: { params: Promise<{ id: string }> } with await params"
  - "force-dynamic on any route that returns live data (job status, profile list)"
  - "Content-Disposition attachment download: stream via Uint8Array with explicit Content-Type header"

requirements-completed: [PIPE-01, PIPE-02, PIPE-07, JOB-01, JOB-04]

# Metrics
duration: 23min
completed: 2026-05-14
---

# Phase 1 Plan 04: API Routes (Job Submission, Status, Download, Profiles) Summary

**Four Next.js API route handlers wiring the pipeline to the UI: multi-URL job submission via Zod-validated POST, force-dynamic status polling, PDF/DOCX file streaming, and profile list endpoint**

## Performance

- **Duration:** ~23 min
- **Started:** 2026-05-14T00:49:07Z
- **Completed:** 2026-05-14T01:12:15Z
- **Tasks:** 2
- **Files modified:** 5 (4 routes + 1 test file)

## Accomplishments

- POST /api/jobs: Zod schema validates URLs (min=1, YouTube hostname check), resolves default profile if none provided, inserts all jobs in one DB call, enqueues each via fire-and-forget to keep response fast, returns 201 with all created job objects
- GET /api/jobs/[id]: returns full job row from SQLite via Drizzle; force-dynamic set to prevent polling from returning stale cached responses; 404 for unknown IDs
- GET /api/jobs/[id]/download: validates format parameter (pdf/docx), checks job.status === DONE (409 otherwise), reads file from disk path stored in DB, streams as Uint8Array with correct Content-Type and Content-Disposition headers
- GET /api/profiles: returns sorted profile list with id/name/isDefault fields; force-dynamic for future CRUD support

## Task Commits

Each task was committed atomically:

1. **Task 1 (TDD RED): Failing tests for job submission and status routes** - `dc6e742` (test)
2. **Task 1 (TDD GREEN): Job submission and status routes** - `60a97f1` (feat)
3. **Task 2: Download route and profiles route** - `8c43aac` (feat)

## Files Created/Modified

- `src/app/api/jobs/route.ts` — POST /api/jobs: Zod validation, YouTube URL check, multi-job insert, enqueue
- `src/app/api/jobs/[id]/route.ts` — GET /api/jobs/[id]: status polling with force-dynamic
- `src/app/api/jobs/[id]/download/route.ts` — GET download: PDF/DOCX streaming with Content-Disposition
- `src/app/api/profiles/route.ts` — GET /api/profiles: sorted profile list with force-dynamic
- `src/app/api/jobs/route.test.ts` — 6 tests covering POST validation and GET status (all passing)

## Decisions Made

- Zod v4 changed `.errors` to `.issues` for ZodError — the plan's code sample used `.errors[0]?.message` which throws `TypeError: Cannot read properties of undefined (reading '0')`. Fixed to `.issues[0]?.message`.
- `Buffer` is not assignable to `BodyInit` in TypeScript's lib.dom type definitions — `NextResponse` constructor expects `BodyInit`. Fixed by wrapping: `new Uint8Array(buffer)`.
- `fire-and-forget` pattern for `enqueuePipelineJob` — calling `.catch()` to log errors without blocking the HTTP response; the queue processes jobs independently.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] ZodError.errors → ZodError.issues (Zod v4 API change)**
- **Found during:** Task 1 TDD GREEN phase (test for empty array returned 500)
- **Issue:** Plan code used `parsed.error.errors[0]?.message` but Zod v4 renamed `.errors` to `.issues`. The property `.errors` is `undefined` in v4, causing TypeError at runtime.
- **Fix:** Changed to `parsed.error.issues[0]?.message`
- **Files modified:** src/app/api/jobs/route.ts
- **Commit:** 60a97f1 (included in Task 1 feat commit)

**2. [Rule 1 - Bug] Buffer not assignable to NextResponse BodyInit**
- **Found during:** Task 2 TypeScript verification
- **Issue:** `new NextResponse(buffer, ...)` where `buffer: Buffer` fails TypeScript with `TS2345: Argument of type 'Buffer<ArrayBufferLike>' is not assignable to parameter of type 'BodyInit | null | undefined'`
- **Fix:** Converted with `new Uint8Array(buffer)` — accepted as BodyInit
- **Files modified:** src/app/api/jobs/[id]/download/route.ts
- **Commit:** 8c43aac (included in Task 2 feat commit)

---

**Total deviations:** 2 auto-fixed (Zod v4 API change + TypeScript type compatibility)
**Impact on plan:** Both fixes were required for correctness. No scope creep.

## Test Results

- 17 tests passing across 3 test suites (6 new tests in route.test.ts)
- `npm run build` exits 0 — all 4 routes compile and appear in `.next/server/app/api/`

## Next Phase Readiness

- All four API endpoints are ready for UI integration (plan 01-05)
- POST /api/jobs is the primary pipeline entry point — UI submits here, receives job IDs for polling
- Polling interval recommended: 2-3s for GET /api/jobs/[id] during active processing
- Download URL pattern: `/api/jobs/{id}/download?format=pdf` or `?format=docx`

---
*Phase: 01-working-pipeline*
*Completed: 2026-05-14*
