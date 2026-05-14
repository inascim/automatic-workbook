# Requirements: Automatic Workbook

**Defined:** 2026-05-14
**Core Value:** Given one or more YouTube URLs, produce a downloadable study workbook PDF without any manual steps in between.

## v1 Requirements

### Core Pipeline

- [x] **PIPE-01**: User can submit a single YouTube URL to start a workbook job
- [x] **PIPE-02**: User can submit a list of YouTube URLs and receive one PDF per video
- [x] **PIPE-03**: User can select the transcription provider at submission time (YouTube captions, Whisper, Gemini)
- [x] **PIPE-04**: User can select the AI provider at submission time (Claude, OpenAI, Gemini)
- [x] **PIPE-05**: User can select a named prompt profile at submission time
- [x] **PIPE-06**: System generates a structured PDF study workbook from the transcript using the selected AI and profile
- [x] **PIPE-07**: User can download the generated PDF from the web UI

### Job Management

- [x] **JOB-01**: User sees live job progress during processing (extracting transcript → generating workbook → done)
- [x] **JOB-02**: User can view job history showing video title, provider, profile, status, and timestamp
- [x] **JOB-03**: User can re-download a completed PDF from job history without reprocessing
- [x] **JOB-04**: User sees a human-readable error message when a job fails (e.g., private video, quota exceeded)
- [x] **JOB-05**: User can preview the raw transcript for any completed job

### Prompt Profiles

- [x] **PROF-01**: User can create a named prompt profile with a custom workbook generation prompt
- [x] **PROF-02**: User can edit an existing prompt profile
- [x] **PROF-03**: User can delete a prompt profile
- [x] **PROF-04**: A default prompt profile is pre-seeded so the tool works out of the box

### Storage

- [x] **STOR-01**: Completed PDFs are automatically saved to a local output folder
- [ ] **STOR-02**: User can configure the local output folder path in settings
- [ ] **STOR-03**: User can optionally upload the PDF to Google Drive per run (opt-in checkbox at job submission)

## v2 Requirements

### Power Features

- **POW-01**: User can re-generate a workbook with a different profile without re-transcribing (re-run from cached transcript)
- **POW-02**: API key vault UI — manage provider API keys from the web UI instead of environment variables
- **POW-03**: Prompt profile import/export as JSON for sharing between instances

### Advanced Pipeline

- **ADV-01**: Transcript timestamping / section mapping — workbook sections linked to source video timestamps
- **ADV-02**: Batch job grouping — process a full playlist and generate a combined table of contents
- **ADV-03**: Workbook section preview before PDF render — review and edit AI output before committing

## Out of Scope

| Feature | Reason |
|---------|--------|
| Real-time collaborative editing | This is a generation tool, not a study platform; auth + permissions = massive scope |
| Video playback / embedding | Not needed to produce a workbook; link out to the YouTube URL |
| Automatic channel watching / scheduling | User-initiated is the right model; background always-on infra is out of scope |
| Mobile app / responsive PWA | Web-first; desktop browser is the target |
| Built-in PDF editor | Post-generation editing belongs in external tools |
| User accounts / multi-tenancy | Single-user personal productivity tool |
| Social sharing / public workbook gallery | Google Drive is the sharing mechanism |
| OCR / slide image extraction | Different pipeline from audio transcription; not the source of truth |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| PIPE-01 | Phase 1 | Complete |
| PIPE-02 | Phase 1 | Complete |
| PIPE-03 | Phase 1 | Complete (01-02) |
| PIPE-04 | Phase 1 | Complete (01-03) |
| PIPE-05 | Phase 1 | Complete (01-03) |
| PIPE-06 | Phase 1 | Complete (01-03) |
| PIPE-07 | Phase 1 | Complete |
| JOB-01 | Phase 1 | Complete |
| JOB-02 | Phase 2 | Complete |
| JOB-03 | Phase 2 | Complete |
| JOB-04 | Phase 1 | Complete |
| JOB-05 | Phase 2 | Complete |
| PROF-01 | Phase 2 | Complete |
| PROF-02 | Phase 2 | Complete |
| PROF-03 | Phase 2 | Complete |
| PROF-04 | Phase 1 | Complete (01-01) |
| STOR-01 | Phase 1 | Complete (01-01) |
| STOR-02 | Phase 3 | Pending |
| STOR-03 | Phase 3 | Pending |

**Coverage:**
- v1 requirements: 19 total
- Mapped to phases: 19
- Unmapped: 0 ✓

---
*Requirements defined: 2026-05-14*
*Last updated: 2026-05-14 after roadmap creation*
