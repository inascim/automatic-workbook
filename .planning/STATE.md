# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-05-14)

**Core value:** Given one or more YouTube URLs, produce a downloadable study workbook PDF without any manual steps in between.
**Current focus:** Phase 1 - Working Pipeline

## Current Position

Phase: 1 of 3 (Working Pipeline)
Plan: 3 of 5 in current phase
Status: In progress
Last activity: 2026-05-14 — Completed 01-03-PLAN.md (AI providers, PDF/DOCX renderers, pipeline orchestrator)

Progress: [███░░░░░░░] 30%

## Performance Metrics

**Velocity:**
- Total plans completed: 3
- Average duration: 6.3 min
- Total execution time: 19 min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 1. Working Pipeline | 3 | 19 min | 6.3 min |

**Recent Trend:**
- Last 5 plans: 01-01 (5 min), 01-02 (10 min), 01-03 (4 min)
- Trend: steady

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

### Pending Todos

None yet.

### Blockers/Concerns

- [Pre-Phase 1]: `youtube-transcript` npm maintenance status — verify before pinning; yt-dlp is the recommended fallback for audio extraction
- [Pre-Phase 1]: Transcript chunking strategy (hierarchical vs. sliding window) — decide before first AI call; 1hr video ≈ 15k tokens
- [Pre-Phase 3]: Google OAuth "Testing → Production" requirements — verify whether Drive write scope triggers security review before starting Phase 3

## Session Continuity

Last session: 2026-05-14T00:46:35Z
Stopped at: Completed 01-03-PLAN.md — AI providers, PDF/DOCX renderers, p-queue singleton, pipeline orchestrator
Resume file: None
