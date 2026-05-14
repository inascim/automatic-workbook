CREATE TABLE `jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`youtube_url` text NOT NULL,
	`video_title` text,
	`status` text DEFAULT 'QUEUED' NOT NULL,
	`failed_step` text,
	`error_message` text,
	`transcript_provider` text DEFAULT 'youtube-captions' NOT NULL,
	`ai_provider` text DEFAULT 'claude' NOT NULL,
	`profile_id` text NOT NULL,
	`transcript_text` text,
	`pdf_path` text,
	`docx_path` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`prompt` text NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL
);
