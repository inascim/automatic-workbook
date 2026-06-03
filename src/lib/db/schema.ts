import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const jobs = sqliteTable('jobs', {
  id: text('id').primaryKey(),
  youtubeUrl: text('youtube_url').notNull(),
  videoTitle: text('video_title'),
  status: text('status').notNull().default('QUEUED'),
  // status values: QUEUED | EXTRACTING | GENERATING | RENDERING | DONE | FAILED
  failedStep: text('failed_step'),
  // failedStep values: EXTRACT | GENERATE | RENDER
  errorMessage: text('error_message'),
  transcriptProvider: text('transcript_provider').notNull().default('youtube-captions'),
  // transcriptProvider values: youtube-captions | whisper | gemini
  aiModel: text('ai_model').notNull().default('claude-haiku-4-5-20251001'),
  aiProvider: text('ai_provider').notNull().default('claude'),
  // aiProvider values: claude | openai | gemini
  profileId: text('profile_id').notNull(),
  transcriptText: text('transcript_text'),
  pdfPath: text('pdf_path'),
  docxPath: text('docx_path'),
  mdPath: text('md_path'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export const profiles = sqliteTable('profiles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  prompt: text('prompt').notNull(),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at').notNull(),
});

export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;
export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
