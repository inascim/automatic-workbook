---
phase: 01-working-pipeline
plan: 03
subsystem: pipeline
tags: [ai-sdk, anthropic, openai, google, react-pdf, remark, md-to-docx, p-queue, sqlite, drizzle, pipeline]

# Dependency graph
requires:
  - phase: 01-working-pipeline
    plan: 01
    provides: "Next.js project scaffold, DB schema (jobs/profiles), getDb singleton"
  - phase: 01-working-pipeline
    plan: 02
    provides: "TranscriptProvider interface, YouTubeCaptionsProvider, WhisperProvider, generateChunkedWorkbook"
provides:
  - AIProvider interface (src/lib/pipeline/ai.ts)
  - getModel factory for claude/openai/gemini (src/lib/providers/model-factory.ts)
  - renderWorkbookPdf: remark AST-mapped markdown to PDF buffer (src/lib/pipeline/pdf.tsx)
  - renderWorkbookDocx: markdown to DOCX buffer via @mohtasham/md-to-docx (src/lib/pipeline/docx.ts)
  - saveJobFiles: writes PDF+DOCX to OUTPUT_DIR (src/lib/pipeline/storage.ts)
  - getQueue: globalThis p-queue singleton, concurrency=1 (src/lib/queue/index.ts)
  - enqueuePipelineJob: QUEUED->EXTRACTING->GENERATING->RENDERING->DONE state machine (src/lib/pipeline/index.ts)
affects: [01-04, 01-05]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "remark AST mapping: unified().use(remarkParse).parse() -> tree.children -> renderNode switch -> react-pdf primitives"
    - "Blob->Buffer conversion: blob.arrayBuffer() -> Buffer.from() for Node.js file I/O from browser-targeted libraries"
    - "globalThis singleton for p-queue (parallel to DB singleton pattern from plan 01)"
    - "State machine with setStatus helper and early return on failure at each pipeline step"
    - "toHumanError: step-specific error message translation for user-facing error display"

key-files:
  created:
    - src/lib/pipeline/ai.ts
    - src/lib/providers/model-factory.ts
    - src/lib/pipeline/pdf.tsx
    - src/lib/pipeline/docx.ts
    - src/lib/pipeline/storage.ts
    - src/lib/queue/index.ts
    - src/lib/pipeline/index.ts

key-decisions:
  - "pdf.tsx extension required (not .ts) — JSX in .ts files causes TS parse errors since jsx='react-jsx' only applies to .tsx"
  - "@mohtasham/md-to-docx returns Blob (browser target), not Buffer — convert via blob.arrayBuffer() + Buffer.from() for Node.js"
  - "LanguageModel type used (not LanguageModelV1) — consistent with plan 02 fix; ai SDK v6 renamed the type"
  - "ReactPDF imported as default and destructured — matches export=ReactPDF namespace declaration with esModuleInterop=true"

patterns-established:
  - "PDF renderer: parse markdown with remark, walk AST, map node types to react-pdf primitives (no raw markdown in PDF output)"
  - "Pipeline state machine: async setStatus helper, try/catch per step, early return on FAILED, human-readable error messages"

requirements-completed: [PIPE-04, PIPE-05, PIPE-06]

# Metrics
duration: 4min
completed: 2026-05-14
---

# Phase 1 Plan 03: AI Providers, Document Renderers, and Pipeline Orchestrator Summary

**Full pipeline wiring: getModel factory (claude/openai/gemini via Vercel AI SDK), remark-based PDF renderer, @mohtasham/md-to-docx DOCX renderer, and p-queue state machine (EXTRACTING->GENERATING->RENDERING->DONE)**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-05-14T00:42:52Z
- **Completed:** 2026-05-14T00:46:35Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments

- getModel factory covers all three AI providers (claude-3-5-sonnet-20241022, gpt-4o, gemini-2.0-flash-exp) with throws on unknown provider
- PDF renderer: parses markdown via remark AST, maps headings/paragraphs/lists/blockquotes/code blocks to react-pdf primitives — no raw markdown symbols in output
- DOCX renderer: delegates to @mohtasham/md-to-docx, converts Blob to Node.js Buffer via arrayBuffer()
- Pipeline orchestrator: enqueues to concurrency=1 p-queue singleton, progresses through four status states, stores failedStep + human-readable errorMessage on any failure

## Task Commits

Each task was committed atomically:

1. **Task 1: AI providers, model factory, PDF renderer, and DOCX renderer** - `b421116` (feat)
2. **Task 2: Storage helper, p-queue singleton, and pipeline orchestrator** - `1e15cf1` (feat)

**Plan metadata:** committed with docs commit below

## Files Created/Modified

- `src/lib/pipeline/ai.ts` - AIProvider interface
- `src/lib/providers/model-factory.ts` - getModel factory for claude/openai/gemini
- `src/lib/pipeline/pdf.tsx` - renderWorkbookPdf: remark AST -> react-pdf primitives -> Buffer
- `src/lib/pipeline/docx.ts` - renderWorkbookDocx: markdown -> DOCX Blob -> Buffer
- `src/lib/pipeline/storage.ts` - saveJobFiles: writes PDF+DOCX to OUTPUT_DIR, returns paths
- `src/lib/queue/index.ts` - getQueue: globalThis p-queue singleton (concurrency=1)
- `src/lib/pipeline/index.ts` - enqueuePipelineJob: full EXTRACTING->GENERATING->RENDERING->DONE orchestrator

## Decisions Made

- Used `.tsx` extension for `pdf.tsx` (not `.ts` as planned) — JSX syntax in `.ts` files causes TypeScript parse errors since the `jsx: "react-jsx"` compiler option only activates for `.tsx` files
- `@mohtasham/md-to-docx` exports `convertMarkdownToDocx` (not `mdToDocx`) and returns a `Blob`, not a `Buffer` — the plan assumed `mdToDocx` based on an earlier API. Fixed by reading the actual type declarations before writing the import.
- `ReactPDF` imported as default then destructured — the package uses `export = ReactPDF` (CommonJS namespace declaration) which works with `esModuleInterop: true` as a default import

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Renamed pdf.ts to pdf.tsx for JSX support**
- **Found during:** Task 1 TypeScript verification
- **Issue:** Plan specified `src/lib/pipeline/pdf.ts` but the file contains JSX. TypeScript's `jsx: "react-jsx"` setting only applies to `.tsx` files; `.ts` files with JSX produce parse errors (TS1005, TS1161)
- **Fix:** Created `src/lib/pipeline/pdf.tsx` instead of `pdf.ts`
- **Files modified:** src/lib/pipeline/pdf.tsx
- **Verification:** `npx tsc --noEmit` passes with zero errors
- **Committed in:** b421116 (Task 1 commit)

**2. [Rule 1 - Bug] Adapted @mohtasham/md-to-docx import and return type**
- **Found during:** Task 1 pre-implementation (read node_modules types before writing)
- **Issue:** Plan assumed `import { mdToDocx } from '@mohtasham/md-to-docx'` returning a Buffer. Actual API: `convertMarkdownToDocx(markdown)` returning `Promise<Blob>`. Blob is browser-targeted; Node.js file I/O requires Buffer.
- **Fix:** Used `convertMarkdownToDocx`, then `blob.arrayBuffer()` + `Buffer.from()` to convert to Node.js Buffer
- **Files modified:** src/lib/pipeline/docx.ts
- **Verification:** `npx tsc --noEmit` passes with zero errors
- **Committed in:** b421116 (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (2 bugs — incorrect file extension, incorrect import API)
**Impact on plan:** Both fixes required for correct TypeScript compilation and runtime behavior. No scope creep.

## Issues Encountered

None beyond the auto-fixed deviations above.

## User Setup Required

None — pipeline modules compile without external service configuration. API keys (ANTHROPIC_API_KEY, OPENAI_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY) are needed at runtime but not for compilation or testing.

## Next Phase Readiness

- enqueuePipelineJob is ready for API route integration (plan 01-04)
- Full pipeline tested via TypeScript compilation; runtime integration test requires API keys
- OUTPUT_DIR environment variable defaults to `./output` if unset
- GeminiTranscriptProvider (if needed) can be added to getTranscriptProvider switch in index.ts

---
*Phase: 01-working-pipeline*
*Completed: 2026-05-14*
