import { splitTranscript, generateChunkedWorkbook, CHUNK_SIZE_CHARS, OVERLAP_CHARS } from './chunker';

jest.mock('ai', () => ({
  generateText: jest.fn(),
}));

import { generateText } from 'ai';
const mockGenerateText = generateText as jest.MockedFunction<typeof generateText>;

describe('splitTranscript', () => {
  test('Test 1: text shorter than CHUNK_SIZE_CHARS returns single-element array', () => {
    const shortText = 'a'.repeat(CHUNK_SIZE_CHARS - 1);
    const result = splitTranscript(shortText);
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(shortText);
  });

  test('Test 2: text longer than CHUNK_SIZE_CHARS returns multiple chunks each <= CHUNK_SIZE_CHARS', () => {
    const longText = 'a'.repeat(CHUNK_SIZE_CHARS * 3);
    const result = splitTranscript(longText);
    expect(result.length).toBeGreaterThan(1);
    result.forEach((chunk) => {
      expect(chunk.length).toBeLessThanOrEqual(CHUNK_SIZE_CHARS);
    });
  });

  test('Test 3: adjacent chunks overlap by approximately OVERLAP_CHARS characters', () => {
    const longText = 'x'.repeat(CHUNK_SIZE_CHARS * 2 + 1000);
    const result = splitTranscript(longText);
    expect(result.length).toBeGreaterThan(1);

    // Last OVERLAP_CHARS of chunk[0] should equal the first OVERLAP_CHARS of chunk[1]
    const endOfFirst = result[0].slice(-OVERLAP_CHARS);
    const startOfSecond = result[1].slice(0, OVERLAP_CHARS);
    expect(endOfFirst).toBe(startOfSecond);
  });

  test('Test 4: concatenating unique content from chunks reconstructs full transcript', () => {
    const longText = 'abcdefghij'.repeat(CHUNK_SIZE_CHARS / 2);
    const result = splitTranscript(longText);

    // Reconstruct by taking each chunk's non-overlapping new content
    // chunk[0] = full, chunk[i>0] = everything after the overlap portion
    let reconstructed = result[0];
    for (let i = 1; i < result.length; i++) {
      reconstructed += result[i].slice(OVERLAP_CHARS);
    }

    expect(reconstructed).toBe(longText);
  });
});

describe('generateChunkedWorkbook', () => {
  const fakeModel = {} as Parameters<typeof generateChunkedWorkbook>[2];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Test 5: single-chunk transcript calls generateText exactly once (no merge)', async () => {
    const shortTranscript = 'Short transcript that fits in one chunk.';
    mockGenerateText.mockResolvedValue({ text: 'workbook output' } as ReturnType<typeof generateText> extends Promise<infer T> ? T : never);

    const result = await generateChunkedWorkbook(
      shortTranscript,
      { prompt: 'Generate a workbook.' },
      fakeModel
    );

    expect(mockGenerateText).toHaveBeenCalledTimes(1);
    expect(result).toBe('workbook output');
  });

  test('Test 6: multi-chunk transcript calls generateText N+1 times (N sections + 1 merge)', async () => {
    // Create a transcript that needs exactly 2 chunks (total 3 generateText calls: 2 sections + 1 merge)
    const longTranscript = 'w'.repeat(CHUNK_SIZE_CHARS + OVERLAP_CHARS + 1);
    let callCount = 0;
    mockGenerateText.mockImplementation(async () => {
      callCount++;
      return { text: `section-${callCount}` } as Awaited<ReturnType<typeof generateText>>;
    });

    const chunks = splitTranscript(longTranscript);
    expect(chunks.length).toBeGreaterThan(1);
    const N = chunks.length;

    await generateChunkedWorkbook(
      longTranscript,
      { prompt: 'Generate a workbook.' },
      fakeModel
    );

    // N chunk sections + 1 merge call
    expect(mockGenerateText).toHaveBeenCalledTimes(N + 1);
  });
});
