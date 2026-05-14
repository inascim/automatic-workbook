import type { TranscriptProvider, TranscriptResult } from '@/lib/pipeline/transcript';

export class WhisperProvider implements TranscriptProvider {
  name = 'whisper';

  async fetchTranscript(_youtubeUrl: string): Promise<TranscriptResult> {
    // Whisper requires audio extraction. In Phase 1 we surface a clear error
    // if OPENAI_API_KEY is not set, as audio download is not yet implemented.
    if (!process.env.OPENAI_API_KEY) {
      throw new Error(
        'No captions available. Configure a Whisper API key (OPENAI_API_KEY) to enable audio transcription.'
      );
    }
    // Phase 1 stub: Whisper transcription requires yt-dlp audio extraction
    // which is deferred to a later task. For now, surface a clear error.
    throw new Error(
      'Whisper transcription is not yet implemented. Use YouTube captions for now.'
    );
  }
}
