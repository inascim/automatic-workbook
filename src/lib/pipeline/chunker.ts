import { generateText } from 'ai';
import type { LanguageModel } from 'ai';

// Conservative chunk size: ~5k tokens for Portuguese text (1 token ≈ 3.5-4 chars)
export const CHUNK_SIZE_CHARS = 20000;
// Overlap preserves context at chunk boundaries
export const OVERLAP_CHARS = 500;

/**
 * Splits a transcript into overlapping chunks.
 * Each chunk is at most CHUNK_SIZE_CHARS characters.
 * Adjacent chunks overlap by OVERLAP_CHARS to preserve context at boundaries.
 */
export function splitTranscript(
  text: string,
  chunkSize = CHUNK_SIZE_CHARS,
  overlap = OVERLAP_CHARS
): string[] {
  if (text.length <= chunkSize) return [text];

  const chunks: string[] = [];
  let pos = 0;
  while (pos < text.length) {
    const end = Math.min(pos + chunkSize, text.length);
    chunks.push(text.slice(pos, end));
    pos += chunkSize - overlap;
    if (pos >= text.length) break;
  }
  return chunks;
}

/**
 * Generates a workbook from a (potentially long) transcript using chunk-and-combine.
 * Single-chunk transcripts call generateText once.
 * Multi-chunk transcripts: generate one section per chunk (parallel), then merge.
 */
export async function generateChunkedWorkbook(
  transcript: string,
  profile: { prompt: string },
  model: LanguageModel
): Promise<string> {
  const chunks = splitTranscript(transcript);

  if (chunks.length === 1) {
    const { text } = await generateText({
      model,
      system: profile.prompt,
      prompt: chunks[0],
    });
    return text;
  }

  // Map: generate workbook section per chunk (parallel, bounded by model rate limits)
  const sections = await Promise.all(
    chunks.map((chunk, i) =>
      generateText({
        model,
        system: profile.prompt,
        prompt: `Part ${i + 1} of ${chunks.length}:\n\n${chunk}`,
      }).then((r) => r.text)
    )
  );

  // Reduce: merge sections into one coherent document
  const { text: merged } = await generateText({
    model,
    system:
      'You are merging multiple workbook sections into one coherent document in Portuguese (pt-BR). ' +
      'Preserve all content, remove duplicate headings and repeated introductory sentences, ' +
      'ensure smooth transitions between sections, maintain the original formatting style.',
    prompt: sections.join('\n\n---\n\n'),
  });

  return merged;
}
