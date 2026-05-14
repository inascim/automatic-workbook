# Roadmap: Automatic Workbook

## Overview

Three phases deliver the complete ETL pipeline. Phase 1 closes the core loop end-to-end: paste a URL, get a PDF. Phase 2 makes it usable day-to-day with job history, transcript preview, and a profile editor. Phase 3 adds storage convenience with a configurable output folder and optional Google Drive upload.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Working Pipeline** - URL in, PDF out — close the core loop end-to-end
- [x] **Phase 2: Management** - Job history, transcript preview, and full profile CRUD
- [ ] **Phase 3: Storage & Drive** - Configurable output folder and optional Google Drive upload

## Phase Details

### Phase 1: Working Pipeline
**Goal**: User can paste a YouTube URL, pick providers and a profile, and download a generated PDF workbook with no manual steps
**Depends on**: Nothing (first phase)
**Requirements**: PIPE-01, PIPE-02, PIPE-03, PIPE-04, PIPE-05, PIPE-06, PIPE-07, JOB-01, JOB-04, PROF-04, STOR-01
**Success Criteria** (what must be TRUE):
  1. User submits a YouTube URL in the web UI and a job starts processing without any manual steps
  2. User sees live progress through the pipeline stages (extracting transcript, generating workbook, done)
  3. User can download the completed PDF from the web UI
  4. User sees a human-readable error message when a job fails (private video, quota exceeded, etc.)
  5. A default prompt profile exists and produces a structured workbook without any profile configuration
**Plans**: 5 plans

Plans:
- [x] 01-01-PLAN.md — Project scaffolding, DB schema, seed profile, instrumentation
- [x] 01-02-PLAN.md — TranscriptProvider interface, YouTube captions (dual-library fallback), Whisper stub, chunker
- [x] 01-03-PLAN.md — AI providers, model factory, PDF/DOCX renderers, pipeline orchestrator
- [x] 01-04-PLAN.md — API routes: job submission, status polling, file download, profiles
- [ ] 01-05-PLAN.md — Split-layout UI, submit form, live job list, polling hook, end-to-end verify (Tasks 1 & 2 done; awaiting human checkpoint)

### Phase 2: Management
**Goal**: User can review past jobs, re-download PDFs, inspect transcripts, and manage prompt profiles from the UI
**Depends on**: Phase 1
**Requirements**: JOB-02, JOB-03, JOB-05, PROF-01, PROF-02, PROF-03
**Success Criteria** (what must be TRUE):
  1. User can view a job history list showing video title, provider, profile, status, and timestamp for each past job
  2. User can re-download a completed PDF from job history without submitting the URL again
  3. User can open and read the raw transcript for any completed job
  4. User can create a new named prompt profile with a custom workbook generation prompt
  5. User can edit or delete an existing prompt profile from the UI
**Plans**: 4 plans

Plans:
- [x] 02-01-PLAN.md — Backend API routes: GET /api/jobs list, GET transcript, POST/PUT/DELETE profiles
- [x] 02-02-PLAN.md — Job history UI: server-load on mount, transcript preview dialog in JobRow
- [x] 02-03-PLAN.md — Profiles UI: /profiles page, ProfileList, ProfileForm with create/edit/delete
- [x] 02-04-PLAN.md — Nav wiring: Manage Profiles link on home page + end-to-end human verify

### Phase 3: Storage & Drive
**Goal**: User controls where PDFs are saved locally and can optionally push them to Google Drive per run
**Depends on**: Phase 2
**Requirements**: STOR-02, STOR-03
**Success Criteria** (what must be TRUE):
  1. User can change the local output folder path in settings and subsequent PDFs are saved there
  2. User can check an opt-in checkbox at job submission and the completed PDF is uploaded to their Google Drive
**Plans**: 6 plans

Plans:
- [ ] 03-01-PLAN.md — DB schema: settings table + driveUpload/driveUrl columns + migration + instrumentation update
- [ ] 03-02-PLAN.md — Settings API: GET/POST /api/settings, POST /api/settings/test-drive, getEffectiveOutputDir() helper
- [ ] 03-03-PLAN.md — Drive library: googleapis install, uploadToDrive(), saveJobFiles() DB-first path, pipeline Drive step
- [ ] 03-04-PLAN.md — Settings UI: /settings page with Local Storage + Google Drive sections, Settings → nav link
- [ ] 03-05-PLAN.md — Drive UI: Drive checkbox in submit form, View in Drive link + warning in job-row, JobState update
- [ ] 03-06-PLAN.md — Human verification: end-to-end Phase 3 UAT

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Working Pipeline | 5/5 | Complete | 2026-05-14 |
| 2. Management | 4/4 | Complete    | 2026-05-14 |
| 3. Storage & Drive | 0/? | Not started | - |
