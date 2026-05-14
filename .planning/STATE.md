# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-05-14)

**Core value:** Given one or more YouTube URLs, produce a downloadable study workbook PDF without any manual steps in between.
**Current focus:** Phase 2 - Management

## Current Position

Phase: 2 of 3 (Management)
Plan: 4 of 4 in current phase
Status: Complete
Last activity: 2026-05-14 — 02-04 complete: home page "Manage Profiles →" nav link; all Phase 2 features human-verified end-to-end

Progress: [██████████] 100% (Phase 2 complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 5
- Average duration: 8.6 min
- Total execution time: 46 min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 1. Working Pipeline | 4 | 42 min | 10.5 min |
| 2. Management | 2 | 7 min | 3.5 min |

**Recent Trend:**
- Last 5 plans: 01-03 (4 min), 01-04 (23 min), 01-05 (5 min), 02-01 (4 min), 02-02 (3 min)
- Trend: stable (UI hook/component tasks run fast)

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Project init: Web UI over CLI — visual interface with job history and profile management
- Project init: Pluggable providers — swap transcription/AI providers without rebuilding
- Project init: Named prompt profiles — seeded default; user can extend to multiple styles
- Project init: PDF as primary output — familiar for study/print use
- 01-01: serverComponentsExternalPackages for better-sqlite3 — native bindings require external packaging in Next.js
- 01-01: globalThis DB singleton — survives Next.js dev hot-reloads without duplicate connections
- 01-01: WAL mode on SQLite — concurrent reads safe alongside writes
- 01-01: instrumentation.ts for migrations — server self-configures on startup, no manual migration step
- 01-02: @playzone/youtube-transcript uses class-based API (YouTubeTranscriptApi.fetch(videoId)) not fetchTranscript() — read types before assuming
- 01-02: WhisperProvider is Phase 1 stub (yt-dlp audio extraction deferred to later task)
- 01-02: LanguageModel replaces LanguageModelV1 in ai SDK v6
- 01-02: jest + ts-jest added as test infrastructure for TDD tasks
- 01-03: pdf.tsx extension required (JSX in .ts causes TS parse errors with jsx="react-jsx")
- 01-03: @mohtasham/md-to-docx returns Blob not Buffer — convert via blob.arrayBuffer() + Buffer.from()
- 01-03: ReactPDF default import then destructure (export=ReactPDF namespace + esModuleInterop=true)
- 01-04: Zod v4 uses .issues not .errors — ZodError.errors is undefined in Zod v4; access validation issues via .issues
- 01-04: Buffer not assignable to BodyInit — wrap Buffer with new Uint8Array(buffer) for NextResponse constructor
- 01-04: Next.js 15 route params are a Promise — always await params before destructuring { id }
- 01-05: base-ui CollapsibleTrigger has no asChild prop (unlike Radix) — style directly via className
- 01-05: base-ui Select onValueChange passes string|null — guard with if(v) before setState
- 02-01: Drizzle explicit column selection (not .omit()) used for GET /api/jobs to exclude transcriptText from list
- 02-01: GET route handler typed as _req?: Request (optional) to allow tests to pass NextRequest without TS errors
- 02-01: DELETE profile guards in order: existence check → isDefault check → count check (avoids count query for common cases)
- 02-04: Next.js Link component (not anchor) used for /profiles navigation — preserves client-side routing
- 02-04: Flex justify-between header pattern for title + nav link layout on home page

### Pending Todos

(none)

### Session Continuity

Last session: 2026-05-14
Stopped at: Completed 02-04-PLAN.md — Phase 2 complete
Resume file: None
Next step: /gsd:plan-phase 3

### Blockers/Concerns

- [Pre-Phase 1]: `youtube-transcript` npm maintenance status — verify before pinning; yt-dlp is the recommended fallback for audio extraction
- [Pre-Phase 1]: Transcript chunking strategy (hierarchical vs. sliding window) — decide before first AI call; 1hr video ≈ 15k tokens
- [Pre-Phase 3]: Google OAuth "Testing → Production" requirements — verify whether Drive write scope triggers security review before starting Phase 3

## Session Continuity

Last session: 2026-05-14T20:41:53Z
Stopped at: Completed 02-04-PLAN.md — home nav link + Phase 2 human verification
Resume file: None
