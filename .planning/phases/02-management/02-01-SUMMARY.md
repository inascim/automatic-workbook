---
phase: 02-management
plan: "01"
subsystem: api-routes
tags: [api, drizzle, tdd, jobs, profiles]
dependency_graph:
  requires: []
  provides: [GET /api/jobs, GET /api/jobs/[id]/transcript, POST /api/profiles, PUT /api/profiles/[id], DELETE /api/profiles/[id]]
  affects: [02-02, 02-03]
tech_stack:
  added: []
  patterns: [drizzle-select-columns, next15-async-params, zod-v4-issues, count-guard]
key_files:
  created:
    - src/app/api/jobs/[id]/transcript/route.ts
    - src/app/api/profiles/[id]/route.ts
    - src/app/api/profiles/route.test.ts
  modified:
    - src/app/api/jobs/route.ts
    - src/app/api/profiles/route.ts
    - src/app/api/jobs/route.test.ts
decisions:
  - "Drizzle column selection (not .omit()) used to exclude transcriptText from list response — explicit column list avoids any risk of accidental inclusion"
  - "DELETE guard: check isDefault first, then count — avoids count query for the common rejection case"
  - "PUT ignores isDefault in body rather than rejecting — safer and simpler than 400 error"
metrics:
  duration: 4 min
  completed: 2026-05-14
  tasks_completed: 2
  files_changed: 6
---

# Phase 2 Plan 01: Backend API Routes for Management Summary

**One-liner:** REST endpoints for job history list, transcript fetch, and profile CRUD using Drizzle ORM with explicit column selection and Zod v4 validation.

## Tasks Completed

| Task | Description | Commit | Tests |
|------|-------------|--------|-------|
| 1 | GET /api/jobs list + GET /api/jobs/[id]/transcript | 0fa120e | 6 new tests (Tests 7-12) |
| 2 | POST /api/profiles + PUT/DELETE /api/profiles/[id] | 8c50d6b | 12 new tests (Tests 1-12) |

## What Was Built

### GET /api/jobs
- Returns all jobs ordered newest-first (desc createdAt)
- Explicitly selects 13 columns, OMITS transcriptText (prevents 60KB+ list payloads)
- Added `export const dynamic = 'force-dynamic'` to existing route file

### GET /api/jobs/[id]/transcript
- New file at `src/app/api/jobs/[id]/transcript/route.ts`
- Returns 200 `{ transcript: string }` when transcript exists
- Returns 404 `{ error: 'No transcript available' }` when job exists but has no transcript
- Returns 404 `{ error: 'Not found' }` for unknown job ids

### POST /api/profiles
- Validates with Zod: name min 1 max 100 chars, prompt min 10 chars
- Creates profile with uuid v4 id, Date.now() createdAt, isDefault: false
- Returns 201 `{ profile: { id, name, prompt, isDefault, createdAt } }`

### PUT /api/profiles/[id]
- Validates name/prompt with Zod (both optional for partial updates)
- Fetches profile first — returns 404 if not found
- Updates only name and prompt fields (isDefault never touched regardless of body)

### DELETE /api/profiles/[id]
- Guard 1: 404 if profile not found
- Guard 2: 409 "Cannot delete the default profile" if isDefault=true
- Guard 3: 409 "Cannot delete the last profile" using `count()` from drizzle-orm

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] GET handler TypeScript signature — request parameter**
- **Found during:** Task 1 GREEN verification (tsc --noEmit)
- **Issue:** `export async function GET()` caused TS2554 errors when tests called `GETList(req)` — TypeScript enforced 0-argument constraint
- **Fix:** Changed to `export async function GET(_req?: Request)` to accept optional request argument
- **Files modified:** `src/app/api/jobs/route.ts`
- **Commit:** 8c50d6b (included with Task 2 commit)

## Pre-existing Out-of-Scope Issues

The following unstaged changes existed in the working tree before execution and were NOT touched:
- `src/lib/pipeline/chunker.ts` — causes 2 chunker tests to fail (TypeError on usage.inputTokens)
- `src/lib/pipeline/index.ts` — pipeline modifications
- `src/components/submit-form.tsx` — UI changes

These are deferred per deviation scope boundary rules. Logged to: `.planning/phases/02-management/deferred-items.md`

## Verification

- TypeScript: 0 errors (`npx tsc --noEmit | grep "error TS" | wc -l` → 0)
- New tests: 24 passed across 2 test suites
- Jobs route tests: 12 passed (Tests 1-12)
- Profiles route tests: 12 passed (Tests 1-12)

## Self-Check: PASSED
