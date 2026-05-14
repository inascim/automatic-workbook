---
phase: 01-working-pipeline
plan: 01
subsystem: database
tags: [next.js, drizzle-orm, better-sqlite3, sqlite, shadcn, typescript, drizzle-kit, p-queue, react-pdf]

# Dependency graph
requires: []
provides:
  - Next.js 15 project scaffold with TypeScript, Tailwind CSS, App Router
  - SQLite schema with jobs and profiles tables
  - globalThis DB singleton (getDb) using better-sqlite3 + drizzle-orm
  - Idempotent seed for default "Concurso MP" profile with verbatim Portuguese prompt
  - Server startup instrumentation (migrations + seed on NEXT_RUNTIME=nodejs)
  - Initial Drizzle migration SQL
  - shadcn/ui component library initialized with button, textarea, select, badge, card, collapsible
affects: [01-02, 01-03, 01-04, 01-05]

# Tech tracking
tech-stack:
  added:
    - next@16.2.6
    - drizzle-orm + drizzle-kit (SQLite via better-sqlite3)
    - ai + @ai-sdk/anthropic + @ai-sdk/openai + @ai-sdk/google
    - p-queue@9.2.0 (ESM-only, handled via serverComponentsExternalPackages)
    - @react-pdf/renderer
    - @mohtasham/md-to-docx
    - youtube-transcript + @playzone/youtube-transcript
    - zod + react-hook-form
    - remark + remark-parse
    - uuid
    - shadcn/ui (tailwind v4, App Router)
  patterns:
    - globalThis DB singleton pattern for Next.js hot-reload safety
    - WAL mode on SQLite for concurrent reads
    - Drizzle instrumentation.ts for server-startup migration + seed
    - Idempotent seed (check before insert)

key-files:
  created:
    - src/lib/db/schema.ts
    - src/lib/db/index.ts
    - src/lib/db/seed.ts
    - src/instrumentation.ts
    - drizzle.config.ts
    - drizzle/migrations/0000_fearless_triathlon.sql
    - .env.local.example
  modified:
    - next.config.ts
    - package.json
    - .gitignore

key-decisions:
  - "Used serverComponentsExternalPackages for better-sqlite3 to handle native bindings in Next.js"
  - "globalThis singleton for DB prevents multiple connections during Next.js dev hot-reload"
  - "WAL journal mode enabled for SQLite to support concurrent reads alongside writes"
  - "Drizzle instrumentation.ts wires migrations + seed to server startup, not to CLI"

patterns-established:
  - "globalThis singleton: declare global { var __db: ... } pattern for DB connection"
  - "Idempotent seed: select existing before insert, return early if found"
  - "instrumentation.ts: gated on NEXT_RUNTIME === 'nodejs' to prevent Edge runtime errors"

requirements-completed: [PROF-04, STOR-01]

# Metrics
duration: 5min
completed: 2026-05-14
---

# Phase 1 Plan 01: Project Scaffold, DB Schema, and Instrumentation Summary

**Next.js 15 project bootstrapped with SQLite/Drizzle schema, globalThis DB singleton, idempotent "Concurso MP" profile seed, and server-startup instrumentation via instrumentation.ts**

## Performance

- **Duration:** 5 min
- **Started:** 2026-05-14T00:30:12Z
- **Completed:** 2026-05-14T00:34:55Z
- **Tasks:** 2
- **Files modified:** 34 (26 scaffolded, 8 created/modified)

## Accomplishments

- Scaffolded Next.js 15 project with TypeScript, Tailwind v4, App Router, shadcn/ui initialized and 6 UI components installed
- Created Drizzle + SQLite schema defining `jobs` (14 columns) and `profiles` (5 columns) tables with TypeScript type exports
- Wired DB initialization, migrations, and seed to Next.js `instrumentation.ts` so the server self-configures on startup with no manual steps

## Task Commits

Each task was committed atomically:

1. **Task 1: Scaffold project and install dependencies** - `42e37a3` (chore)
2. **Task 2: DB schema, seed, and instrumentation** - `e233bc9` (feat)

**Plan metadata:** committed with docs commit below

## Files Created/Modified

- `src/lib/db/schema.ts` - SQLite table definitions for jobs and profiles with type exports
- `src/lib/db/index.ts` - globalThis DB singleton using better-sqlite3 + drizzle-orm with WAL mode
- `src/lib/db/seed.ts` - Idempotent seedDefaultProfile() inserting "Concurso MP" default profile with verbatim Portuguese prompt
- `src/instrumentation.ts` - Next.js server startup hook: runs Drizzle migrations, creates output/ dir, seeds profile
- `drizzle.config.ts` - Drizzle Kit config pointing to SQLite + migration output dir
- `drizzle/migrations/0000_fearless_triathlon.sql` - Initial migration creating jobs and profiles tables
- `.env.local.example` - Template with DATABASE_PATH, OUTPUT_DIR, ANTHROPIC_API_KEY, OPENAI_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY
- `next.config.ts` - Added serverComponentsExternalPackages for better-sqlite3
- `package.json` - Added db:generate, db:migrate, db:studio scripts; renamed to automatic-workbook
- `.gitignore` - Added *.db, /output/, !.env*.example rules

## Decisions Made

- Used `serverComponentsExternalPackages: ['better-sqlite3']` in next.config.ts to allow native bindings in Next.js server components
- Chose globalThis singleton pattern (not module-level) to survive Next.js dev hot-reloads without creating multiple DB connections
- WAL mode enabled on SQLite for safe concurrent read access alongside writes
- Drizzle migrations run via `instrumentation.ts` (not manual CLI) so the server is always self-consistent

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] create-next-app refused to scaffold into existing directory**
- **Found during:** Task 1 (scaffold project)
- **Issue:** `create-next-app` rejected the project root because `.planning/` already existed
- **Fix:** Scaffolded into `/tmp/nextapp-scaffold/` then rsynced all files to project root (excluding `.git`, `.planning/`, `node_modules`)
- **Files modified:** All scaffolded files
- **Verification:** `npm run build` succeeds, all files present
- **Committed in:** `42e37a3` (Task 1 commit)

**2. [Rule 2 - Missing Critical] Added db and output gitignore rules**
- **Found during:** Task 1 (post-scaffold .gitignore review)
- **Issue:** .gitignore from create-next-app didn't exclude *.db files or /output/ directory; also suppressed .env*.example from being tracked
- **Fix:** Added `*.db`, `*.db-shm`, `*.db-wal`, `/output/`, and `!.env*.example` negation to .gitignore
- **Files modified:** .gitignore
- **Verification:** `git check-ignore -v .env.local.example` confirms it's tracked; workbook.db will be excluded
- **Committed in:** `42e37a3` (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing critical)
**Impact on plan:** Both fixes necessary for correct operation. No scope creep.

## Issues Encountered

None beyond the auto-fixed deviations above.

## User Setup Required

Copy `.env.local.example` to `.env.local` and fill in at least one AI provider API key before running the server:

```bash
cp .env.local.example .env.local
# Then edit .env.local to add your API key
```

No other external service configuration required for this plan.

## Next Phase Readiness

- Project runs with `npm run dev` (starts Next.js, creates workbook.db, runs migrations, seeds "Concurso MP" profile)
- `jobs` and `profiles` tables ready for 01-02 (TranscriptProvider interface and pipeline)
- All shadcn/ui components installed for 01-05 (UI layer)
- DB singleton pattern and instrumentation established as the pattern for all future server-side DB access

---
*Phase: 01-working-pipeline*
*Completed: 2026-05-14*
