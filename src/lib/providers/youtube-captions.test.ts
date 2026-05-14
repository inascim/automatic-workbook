import { YouTubeCaptionsProvider } from './youtube-captions';

// Mock both transcript libraries
jest.mock('youtube-transcript', () => ({
  YoutubeTranscript: {
    fetchTranscript: jest.fn(),
  },
}));

jest.mock('@playzone/youtube-transcript', () => {
  const mockInstance = {
    fetch: jest.fn(),
  };
  const MockClass = jest.fn(() => mockInstance);
  (MockClass as any).__mockInstance = mockInstance;
  return { YouTubeTranscriptApi: MockClass, default: MockClass };
});

import { YoutubeTranscript } from 'youtube-transcript';
import { YouTubeTranscriptApi } from '@playzone/youtube-transcript';

const mockYoutubeTranscript = YoutubeTranscript as jest.Mocked<typeof YoutubeTranscript>;
const mockPlayzoneClass = YouTubeTranscriptApi as jest.MockedClass<typeof YouTubeTranscriptApi>;

function getPlayzoneMockInstance() {
  return (mockPlayzoneClass as any).__mockInstance;
}

describe('YouTubeCaptionsProvider', () => {
  let provider: YouTubeCaptionsProvider;

  beforeEach(() => {
    provider = new YouTubeCaptionsProvider();
    jest.clearAllMocks();
    // Reset the mock instance fetch
    getPlayzoneMockInstance().fetch.mockReset();
  });

  test('Test 1: returns TranscriptResult with non-empty text when youtube-transcript succeeds', async () => {
    mockYoutubeTranscript.fetchTranscript.mockResolvedValue([
      { text: 'Hello world', duration: 2, offset: 0 },
      { text: 'how are you', duration: 2, offset: 2 },
    ]);

    const result = await provider.fetchTranscript('https://youtube.com/watch?v=test123');
    expect(result.text).toBeTruthy();
    expect(result.text.length).toBeGreaterThan(0);
  });

  test('Test 2: returns TranscriptResult with source="youtube-captions" on success', async () => {
    mockYoutubeTranscript.fetchTranscript.mockResolvedValue([
      { text: 'Hello world', duration: 2, offset: 0 },
    ]);

    const result = await provider.fetchTranscript('https://youtube.com/watch?v=test123');
    expect(result.source).toBe('youtube-captions');
  });

  test('Test 3: falls back to @playzone when youtube-transcript returns empty array', async () => {
    mockYoutubeTranscript.fetchTranscript.mockResolvedValue([]);

    const mockSnippets = {
      snippets: [
        { text: 'Fallback text', start: 0, duration: 2 },
        { text: 'more fallback', start: 2, duration: 2 },
      ],
      [Symbol.iterator]: function* () {
        yield* this.snippets;
      },
    };
    getPlayzoneMockInstance().fetch.mockResolvedValue(mockSnippets);

    const result = await provider.fetchTranscript('https://youtube.com/watch?v=test123');
    expect(result.text).toContain('Fallback text');
    expect(result.source).toBe('youtube-captions');
  });

  test('Test 4: falls back to @playzone when youtube-transcript throws', async () => {
    mockYoutubeTranscript.fetchTranscript.mockRejectedValue(new Error('Primary failed'));

    const mockSnippets = {
      snippets: [{ text: 'Fallback after throw', start: 0, duration: 2 }],
      [Symbol.iterator]: function* () {
        yield* this.snippets;
      },
    };
    getPlayzoneMockInstance().fetch.mockResolvedValue(mockSnippets);

    const result = await provider.fetchTranscript('https://youtube.com/watch?v=test123');
    expect(result.text).toContain('Fallback after throw');
  });

  test('Test 5: throws error with message matching "No captions available" when both fail', async () => {
    mockYoutubeTranscript.fetchTranscript.mockRejectedValue(new Error('Primary failed'));
    getPlayzoneMockInstance().fetch.mockRejectedValue(new Error('Fallback also failed'));

    await expect(
      provider.fetchTranscript('https://youtube.com/watch?v=test123')
    ).rejects.toThrow(/No captions available/);
  });
});
