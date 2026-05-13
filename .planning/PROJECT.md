# Automatic Workbook

## What This Is

An automated ETL pipeline with a web UI that converts YouTube video classes into structured study workbook PDFs. The user pastes one or more YouTube URLs, picks a transcription provider and an AI provider, selects a prompt profile, and gets a ready-to-read (and optionally Google Drive-uploaded) PDF workbook — with no manual copy-pasting.

## Core Value

Given one or more YouTube URLs, produce a downloadable study workbook PDF without any manual steps in between.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] User can submit a single YouTube URL to generate a workbook PDF
- [ ] User can submit a list of YouTube URLs to generate one PDF per video
- [ ] User can choose the transcription provider per run (YouTube captions, Whisper, Gemini, etc.)
- [ ] User can choose the AI provider per run (Claude, OpenAI, Gemini, etc.)
- [ ] User can select a named prompt profile to control workbook style/structure
- [ ] User can preview the raw transcript before generating the workbook
- [ ] User can download the generated PDF from the web UI
- [ ] PDF is saved locally to a configured output folder
- [ ] PDF can optionally be uploaded to Google Drive
- [ ] User can create, edit, and delete named prompt profiles from the UI
- [ ] User can view job history with status and re-download past PDFs

### Out of Scope

- Real-time collaborative editing of workbooks — not a study platform, just generation
- Mobile app — web-first
- Video playback / embedding — we process the video, not host it
- Automatic scheduling / watching channels — user-initiated only

## Context

- User currently does this manually: upload to NotebookLM, extract text, paste into an AI prompt to get a workbook
- User already has a working prompt for workbook generation — it will seed the default profile
- The pipeline maps cleanly to ETL: Extract (transcription), Transform (AI workbook generation), Load (PDF + Drive)
- NotebookLM has no public automation API, so transcription must be handled by a different provider
- Pluggability is a first-class concern: users should be able to swap AI and transcription providers without code changes

## Constraints

- **Tech stack**: Web UI required (browser-based, not CLI-only)
- **Output format**: PDF is the primary output format
- **Providers**: Must support multiple transcription providers (YouTube captions, Whisper, Gemini) and multiple AI providers (Claude, OpenAI, Gemini) — pluggable architecture required
- **Storage**: Local filesystem output is required; Google Drive upload is optional per run
- **Prompts**: Workbook structure is controlled by named profiles (not hardcoded) — must be editable from UI

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Web UI over CLI | User wants a visual interface with job history and profile management | — Pending |
| Pluggable providers over hardcoded | User wants to swap transcription/AI providers without rebuilding | — Pending |
| Named prompt profiles | User already has a custom prompt; wants to extend to multiple workbook styles | — Pending |
| PDF as primary output | User's stated output format; familiar for study/print use | — Pending |

---
*Last updated: 2026-05-14 after initialization*
