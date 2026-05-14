---
phase: 01-working-pipeline
plan: 02
subsystem: pipeline
tags: [youtube-transcript, playzone-youtube-transcript, openai-whisper, ai-sdk, typescript, jest, ts-jest, chunking, tdd]

# Dependency graph
requires:
  - phase: 01-working-pipeline
    plan: 01
    provides: "Next.js project scaffold, DB schema with transcriptProvider field, AI SDK installed"
provides:
  - TranscriptProvider interface and TranscriptResult type (src/lib/pipeline/transcript.ts)
  - YouTubeCaptionsProvider with dual-library fallback (youtube-transcript -> @playzone/youtube-transcript)
  - WhisperProvider (Phase 1 stub with clear error messaging)
  - splitTranscript: overlapping sliding-window chunker
  - generateChunkedWorkbook: 1 AI call for short, N+1 calls for long transcripts
  - Jest + ts-jest test infrastructure (jest.config.ts)
affects: [01-03, 01-04, 01-05]

# Tech tracking
tech-stack:
  added:
    - jest@30.4.2 (test runner)
    - ts-jest@29.4.9 (TypeScript transformer for jest)
    - "@types/jest@30.0.0"
  patterns:
    - dual-library fallback: try primary, catch/empty -> fallback, catch -> throw clear error
    - chunk-and-combine: splitTranscript with overlap, parallel map per chunk, single merge call
    - TDD: RED (failing test for missing module) -> GREEN (implementation) -> TypeScript check

key-files:
  created:
    - src/lib/pipeline/transcript.ts
    - src/lib/providers/youtube-captions.ts
    - src/lib/providers/youtube-captions.test.ts
    - src/lib/pipeline/chunker.ts
    - src/lib/pipeline/chunker.test.ts
    - src/lib/providers/whisper.ts
    - jest.config.ts
  modified:
    - package.json (added jest, @types/jest, ts-jest devDependencies)

key-decisions:
  - "YouTubeCaptionsProvider uses @playzone/youtube-transcript class-based API (YouTubeTranscriptApi.fetch(videoId)) not the expected fetchTranscript - adapted after reading node_modules types"
  - "WhisperProvider is a Phase 1 stub: satisfies interface but throws a human-readable error - deferred to later task"
  - "LanguageModel used (not LanguageModelV1 which was renamed in ai v6) - fixed after TypeScript error"
  - "CHUNK_SIZE_CHARS=20000 (~5k tokens for Portuguese text), OVERLAP_CHARS=500 for boundary context preservation"

patterns-established:
  - "Dual-library fallback: try primary, on empty array or error silently warn+retry fallback, on both fail throw 'No captions available'"
  - "Chunker: sliding window with overlap; unique content reconstruction by stripping first OVERLAP_CHARS from chunk[i>0]"
  - "jest.config.ts with ts-jest preset and @/* -> ./src/* moduleNameMapper for Next.js path aliases"

requirements-completed: [PIPE-03]

# Metrics
duration: 10min
completed: 2026-05-14
---

# Phase 1 Plan 02: TranscriptProvider Interface, YouTube Captions, and Chunk-and-Combine Summary

**TranscriptProvider interface with YouTubeCaptionsProvider (dual youtube-transcript/@playzone fallback), WhisperProvider stub, and sliding-window chunker with parallel generateChunkedWorkbook**

## Performance

- **Duration:** ~10 min
- **Started:** 2026-05-14T00:35:00Z
- **Completed:** 2026-05-14T00:45:00Z
- **Tasks:** 2 (TDD)
- **Files modified:** 8

## Accomplishments

- Defined TranscriptProvider interface + TranscriptResult type as the contract for all transcript sources
- YouTubeCaptionsProvider: tries youtube-transcript first, silently falls back to @playzone/youtube-transcript on empty result or error; throws "No captions available" when both fail
- Chunker: splitTranscript with overlapping sliding window; generateChunkedWorkbook uses 1 AI call for short transcripts and N+1 for N chunks (parallel map + merge reduce)
- Bootstrapped Jest + ts-jest test infrastructure with @/* path alias support; 11 tests across 2 suites

## Task Commits

Each task was committed atomically:

1. **Task 1: TranscriptProvider interface and YouTubeCaptionsProvider with fallback** - `5b5cd91` (feat)
2. **Task 2: Whisper provider and chunk-and-combine logic** - `1f30b57` (feat)

## Files Created/Modified

- `src/lib/pipeline/transcript.ts` - TranscriptProvider interface + TranscriptResult type
- `src/lib/providers/youtube-captions.ts` - YouTubeCaptionsProvider with dual-library fallback
- `src/lib/providers/youtube-captions.test.ts` - 5 unit tests (primary success, source field, empty->fallback, throw->fallback, both-fail->error)
- `src/lib/pipeline/chunker.ts` - splitTranscript (sliding window with overlap) + generateChunkedWorkbook (chunk-and-combine)
- `src/lib/pipeline/chunker.test.ts` - 6 unit tests (single chunk, multi chunks, overlap, reconstruction, 1-call, N+1-calls)
- `src/lib/providers/whisper.ts` - WhisperProvider Phase 1 stub satisfying TranscriptProvider interface
- `jest.config.ts` - Jest configuration with ts-jest and @/* module alias
- `package.json` - Added jest, @types/jest, ts-jest devDependencies

## Decisions Made

- Adapted @playzone/youtube-transcript usage after reading package types: uses class-based `new YouTubeTranscriptApi().fetch(videoId)` returning `FetchedTranscript` with iterable snippets, not the `fetchTranscript(url)` API pattern shown in plan comments
- WhisperProvider deferred as Phase 1 stub — audio extraction (yt-dlp) is a separate complex task; stub provides clear error rather than silent failure
- Used `LanguageModel` (not `LanguageModelV1`) after TypeScript compilation revealed the type was renamed in ai SDK v6

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed LanguageModelV1 -> LanguageModel type in chunker.ts**
- **Found during:** Task 2 (TypeScript noEmit check post-implementation)
- **Issue:** `LanguageModelV1` was renamed to `LanguageModel` in ai SDK v6; import caused TS2724 error
- **Fix:** Updated import and parameter type to `LanguageModel` in src/lib/pipeline/chunker.ts
- **Files modified:** src/lib/pipeline/chunker.ts
- **Verification:** `npx tsc --noEmit` passes with no errors; all 11 tests still pass
- **Committed in:** `1f30b57` (Task 2 commit)

**2. [Rule 3 - Blocking] Installed jest + ts-jest (test infrastructure missing)**
- **Found during:** Task 1 (pre-RED TDD phase)
- **Issue:** No test runner installed; plan calls `npx jest` but jest was not in devDependencies
- **Fix:** Installed jest@30, @types/jest, ts-jest; created jest.config.ts with ts-jest preset and path alias mapper
- **Files modified:** package.json, package-lock.json, jest.config.ts
- **Verification:** Both test suites run and pass
- **Committed in:** `5b5cd91` (Task 1 commit)

**3. [Rule 1 - Bug] Adapted @playzone/youtube-transcript API from plan's assumed shape**
- **Found during:** Task 1 implementation
- **Issue:** Plan assumed `@playzone/youtube-transcript` exports `fetchTranscript()` as a top-level function mirroring `youtube-transcript`. Actual API is class-based: `new YouTubeTranscriptApi().fetch(videoId)` returning `FetchedTranscript` with iterable snippets
- **Fix:** Read `node_modules/@playzone/youtube-transcript/dist/api/index.d.ts`, adapted implementation to use class instance `.fetch()` and iterate `FetchedTranscript` with `Array.from()`
- **Files modified:** src/lib/providers/youtube-captions.ts
- **Verification:** All 5 YouTube captions tests pass including fallback scenarios
- **Committed in:** `5b5cd91` (Task 1 commit)

---

**Total deviations:** 3 auto-fixed (1 blocking, 2 bugs)
**Impact on plan:** All fixes necessary for correct operation. The API shape adaptation was the highest-risk item — correctly resolved by reading actual package types rather than guessing.

## Issues Encountered

None beyond the auto-fixed deviations above.

## User Setup Required

None - no external service configuration required for this plan. Existing `.env.local.example` already lists `OPENAI_API_KEY` for when Whisper is fully implemented.

## Next Phase Readiness

- TranscriptProvider interface ready for 01-03 (pipeline orchestration: provider selection + job status updates)
- YouTubeCaptionsProvider can be used directly in the pipeline action
- Chunker ready for integration with AI model calls in 01-03/01-04
- Test infrastructure (jest + ts-jest) available for all subsequent TDD tasks
- WhisperProvider stub satisfies interface — full implementation deferred to later phase

---
*Phase: 01-working-pipeline*
*Completed: 2026-05-14*
