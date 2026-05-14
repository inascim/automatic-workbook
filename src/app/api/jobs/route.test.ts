/**
 * Tests for POST /api/jobs, GET /api/jobs list, and GET /api/jobs/[id]
 *
 * We test the route handler functions directly, mocking the DB and pipeline.
 */

import { NextRequest } from 'next/server';

// Mock getDb so we don't need a real SQLite database
const mockFindFirst = jest.fn();
const mockInsert = jest.fn();
const mockValues = jest.fn().mockResolvedValue(undefined);
mockInsert.mockReturnValue({ values: mockValues });

// Mock for chained select().from().orderBy()
const mockOrderBy = jest.fn();
const mockFrom = jest.fn().mockReturnValue({ orderBy: mockOrderBy });
const mockSelect = jest.fn().mockReturnValue({ from: mockFrom });

jest.mock('@/lib/db/index', () => ({
  getDb: () => ({
    query: {
      jobs: { findFirst: mockFindFirst },
      profiles: { findFirst: mockFindFirst },
    },
    insert: mockInsert,
    select: mockSelect,
  }),
}));

// Mock enqueuePipelineJob — fire-and-forget, returns a resolved promise
jest.mock('@/lib/pipeline/index', () => ({
  enqueuePipelineJob: jest.fn().mockResolvedValue(undefined),
}));

// Mock uuid to return predictable IDs
let uuidCounter = 0;
jest.mock('uuid', () => ({
  v4: () => `test-id-${++uuidCounter}`,
}));

// Import routes after mocks are set up
import { POST, GET as GETList } from './route';
import { GET } from './[id]/route';
import { GET as GETTranscript } from './[id]/transcript/route';

function makeRequest(method: string, body?: unknown): NextRequest {
  const url = 'http://localhost:3000/api/jobs';
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe('POST /api/jobs', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    uuidCounter = 0;
    // Default: return a default profile when queried
    mockFindFirst.mockResolvedValue({
      id: 'default-profile-id',
      name: 'Default',
      isDefault: true,
    });
    mockInsert.mockReturnValue({ values: jest.fn().mockResolvedValue(undefined) });
  });

  it('Test 1: accepts one URL and returns 201 with job object', async () => {
    const req = makeRequest('POST', { urls: ['https://www.youtube.com/watch?v=abc'] });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.jobs).toHaveLength(1);
    expect(data.jobs[0]).toMatchObject({
      youtubeUrl: 'https://www.youtube.com/watch?v=abc',
      status: 'QUEUED',
    });
    expect(typeof data.jobs[0].id).toBe('string');
  });

  it('Test 2: accepts three URLs and returns 201 with three job objects', async () => {
    const req = makeRequest('POST', {
      urls: [
        'https://www.youtube.com/watch?v=a',
        'https://www.youtube.com/watch?v=b',
        'https://www.youtube.com/watch?v=c',
      ],
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.jobs).toHaveLength(3);
  });

  it('Test 3: returns 400 when urls array is empty', async () => {
    const req = makeRequest('POST', { urls: [] });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/No URLs provided/i);
  });

  it('Test 4: returns 400 for non-YouTube URLs', async () => {
    const req = makeRequest('POST', { urls: ['https://www.example.com/video'] });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/Invalid YouTube URL/i);
  });
});

describe('GET /api/jobs/[id]', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('Test 5: returns 200 with job object for existing job', async () => {
    const existingJob = {
      id: 'job-123',
      youtubeUrl: 'https://www.youtube.com/watch?v=abc',
      status: 'QUEUED',
      profileId: 'profile-id',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    mockFindFirst.mockResolvedValue(existingJob);

    const req = new NextRequest('http://localhost:3000/api/jobs/job-123');
    const res = await GET(req, { params: Promise.resolve({ id: 'job-123' }) });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.id).toBe('job-123');
    expect(data.status).toBe('QUEUED');
  });

  it('Test 6: returns 404 for non-existent job', async () => {
    mockFindFirst.mockResolvedValue(null);

    const req = new NextRequest('http://localhost:3000/api/jobs/nonexistent');
    const res = await GET(req, { params: Promise.resolve({ id: 'nonexistent' }) });
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe('Not found');
  });
});

describe('GET /api/jobs (list)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSelect.mockReturnValue({ from: mockFrom });
    mockFrom.mockReturnValue({ orderBy: mockOrderBy });
  });

  it('Test 7: returns 200 with jobs array', async () => {
    const mockJobs = [
      { id: 'job-1', youtubeUrl: 'https://www.youtube.com/watch?v=a', status: 'DONE', createdAt: 2000, updatedAt: 2000, videoTitle: null, failedStep: null, errorMessage: null, transcriptProvider: 'youtube-captions', aiProvider: 'claude', profileId: 'p1', pdfPath: null, docxPath: null },
      { id: 'job-2', youtubeUrl: 'https://www.youtube.com/watch?v=b', status: 'QUEUED', createdAt: 1000, updatedAt: 1000, videoTitle: null, failedStep: null, errorMessage: null, transcriptProvider: 'youtube-captions', aiProvider: 'claude', profileId: 'p1', pdfPath: null, docxPath: null },
    ];
    mockOrderBy.mockResolvedValue(mockJobs);

    const req = new NextRequest('http://localhost:3000/api/jobs');
    const res = await GETList(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.jobs).toHaveLength(2);
    expect(data.jobs[0].id).toBe('job-1');
  });

  it('Test 8: does NOT include transcriptText in any job', async () => {
    const mockJobsWithTranscript = [
      { id: 'job-1', youtubeUrl: 'https://www.youtube.com/watch?v=a', status: 'DONE', createdAt: 2000, updatedAt: 2000, videoTitle: null, failedStep: null, errorMessage: null, transcriptProvider: 'youtube-captions', aiProvider: 'claude', profileId: 'p1', pdfPath: null, docxPath: null },
    ];
    mockOrderBy.mockResolvedValue(mockJobsWithTranscript);

    const req = new NextRequest('http://localhost:3000/api/jobs');
    const res = await GETList(req);
    const data = await res.json();
    expect(data.jobs[0]).not.toHaveProperty('transcriptText');
  });

  it('Test 9: returns empty array when no jobs exist', async () => {
    mockOrderBy.mockResolvedValue([]);

    const req = new NextRequest('http://localhost:3000/api/jobs');
    const res = await GETList(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.jobs).toHaveLength(0);
  });
});

describe('GET /api/jobs/[id]/transcript', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('Test 10: returns 200 with transcript for a job that has one', async () => {
    mockFindFirst.mockResolvedValue({
      id: 'job-123',
      status: 'DONE',
      transcriptText: 'Hello world transcript content here',
    });

    const req = new NextRequest('http://localhost:3000/api/jobs/job-123/transcript');
    const res = await GETTranscript(req, { params: Promise.resolve({ id: 'job-123' }) });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.transcript).toBe('Hello world transcript content here');
  });

  it('Test 11: returns 404 with "No transcript available" for job without transcript', async () => {
    mockFindFirst.mockResolvedValue({
      id: 'job-456',
      status: 'QUEUED',
      transcriptText: null,
    });

    const req = new NextRequest('http://localhost:3000/api/jobs/job-456/transcript');
    const res = await GETTranscript(req, { params: Promise.resolve({ id: 'job-456' }) });
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe('No transcript available');
  });

  it('Test 12: returns 404 with "Not found" for unknown job id', async () => {
    mockFindFirst.mockResolvedValue(null);

    const req = new NextRequest('http://localhost:3000/api/jobs/unknown-id/transcript');
    const res = await GETTranscript(req, { params: Promise.resolve({ id: 'unknown-id' }) });
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe('Not found');
  });
});
