import { YoutubeTranscript } from 'youtube-transcript';
import type { TranscriptProvider, TranscriptResult } from '@/lib/pipeline/transcript';

/**
 * Extracts a video ID from a YouTube URL or returns the string as-is if it looks like an ID.
 */
function extractVideoId(youtubeUrl: string): string {
  try {
    const url = new URL(youtubeUrl);
    const v = url.searchParams.get('v');
    if (v) return v;
    // Handle youtu.be/VIDEO_ID format
    const pathId = url.pathname.replace(/^\//, '');
    if (pathId) return pathId;
  } catch {
    // Not a valid URL — treat as raw video ID
  }
  return youtubeUrl;
}

export class YouTubeCaptionsProvider implements TranscriptProvider {
  name = 'youtube-captions';

  async fetchTranscript(youtubeUrl: string): Promise<TranscriptResult> {
    let text: string | null = null;

    // Primary: youtube-transcript (tries InnerTube API then web scraping)
    try {
      const segments = await YoutubeTranscript.fetchTranscript(youtubeUrl);
      if (segments && segments.length > 0) {
        text = segments.map((s) => s.text).join(' ');
      }
    } catch (primaryErr) {
      console.warn('[YouTubeCaptions] Primary provider failed, trying fallback:', primaryErr);
    }

    if (!text) {
      throw new Error(
        'No captions available for this video. Switch to Whisper transcription or try another URL.'
      );
    }

    return { text, source: 'youtube-captions' };
  }
}
