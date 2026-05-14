# Automatic Workbook

Turn any YouTube video (or plain-text transcript) into a structured study workbook — exported as **PDF**, **DOCX**, and **Markdown** — using your choice of AI provider.

## How it works

1. Paste one or more YouTube URLs (or upload a `.txt` transcript file).
2. The app extracts the transcript via YouTube Captions or OpenAI Whisper.
3. An AI model (Claude, GPT-4o, or Gemini) generates a structured workbook from the transcript.
4. The workbook is rendered and saved as PDF, DOCX, and Markdown files ready to download.

Jobs run in a background queue with live status updates in the UI.

## Features

- **Batch processing** — submit multiple YouTube URLs at once.
- **Multiple transcript providers** — YouTube Captions (free, no key needed) or OpenAI Whisper.
- **Multiple AI providers** — Claude (Anthropic), GPT-4o (OpenAI), Gemini (Google).
- **Prompt profiles** — create and manage custom system-prompt profiles to control workbook style and focus.
- **Three output formats** — PDF, DOCX, Markdown, all downloadable from the UI.
- **Persistent job history** — all jobs and outputs are stored in a local SQLite database.

## Requirements

- Node.js 20+
- At least one AI provider API key (Anthropic, OpenAI, or Google)

## Installation

### 1. Clone and install dependencies

```bash
git clone <repository-url>
cd automatic-workbook
npm install
```

### 2. Configure environment variables

Copy the example env file and fill in your values:

```bash
cp .env.local.example .env.local
```

Open `.env.local` and set the variables:

```env
# Path for the SQLite database file
DATABASE_PATH=./workbook.db

# Directory where generated PDF/DOCX/MD files are saved
OUTPUT_DIR=./output

# Set at least one AI provider key
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
GOOGLE_GENERATIVE_AI_API_KEY=AIza...
```

You only need to provide the key(s) for the AI provider(s) you plan to use. The app will return a clear error if you try to use a provider with a missing or invalid key.

### 3. Run database migrations

```bash
npm run db:migrate
```

This creates the SQLite database and applies all schema migrations. The database file is created at the path set in `DATABASE_PATH` (default: `./workbook.db`).

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### Generating a workbook

1. On the home page, paste one or more YouTube URLs into the text area (one per line), or switch to **Text file** mode and upload a `.txt` transcript.
2. Click **Generate Workbook**.
3. The job appears in the **Jobs** panel with a live status indicator:
   - `QUEUED` → `EXTRACTING` → `GENERATING` → `RENDERING` → `DONE`
4. Once done, click the job to expand it and download the PDF, DOCX, or Markdown file.

### Advanced options

Expand **Advanced options** before submitting to change:

| Option | Default | Description |
|---|---|---|
| Transcript provider | YouTube Captions | How the transcript is fetched. Use Whisper for videos without captions. |
| AI provider | Claude | Which model generates the workbook content. |
| Prompt profile | Default | Which system prompt is used for generation. |

### Managing prompt profiles

Navigate to **Manage Profiles** (top-right link on the home page) to create, edit, or delete profiles. Each profile contains a custom system prompt that controls the tone, structure, and focus of generated workbooks. One profile can be marked as the default.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run db:generate` | Generate Drizzle migration files after schema changes |
| `npm run db:migrate` | Apply pending database migrations |
| `npm run db:studio` | Open Drizzle Studio (database GUI) |

## Tech stack

- **Next.js 16** — App Router, API Routes, Server Components
- **SQLite + Drizzle ORM** — local persistent storage
- **Vercel AI SDK** — unified interface to Anthropic, OpenAI, and Google models
- **React PDF + md-to-docx** — PDF and DOCX rendering
- **p-queue** — in-process job queue
- **Tailwind CSS v4 + shadcn/ui** — UI components
