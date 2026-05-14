export interface TranscriptResult {
  text: string;
  source: 'youtube-captions' | 'whisper' | 'gemini';
  language?: string;
}

export interface TranscriptProvider {
  name: string;
  fetchTranscript(youtubeUrl: string): Promise<TranscriptResult>;
}
