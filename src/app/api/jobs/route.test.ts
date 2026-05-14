/**
 * Tests for POST /api/jobs and GET /api/jobs/[id]
 *
 * We test the route handler functions directly, mocking the DB and pipeline.
 */

import { NextRequest } from 'next/server';

// Mock getDb so we don't need a real SQLite database
const mockFindFirst = jest.fn();
const mockInsert = jest.fn();
const mockValues = jest.fn().mockResolvedValue(undefined);
mockInsert.mockReturnValue({ values: mockValues });

jest.mock('@/lib/db/index', () => ({
  getDb: () => ({
    query: {
      jobs: { findFirst: mockFindFirst },
      profiles: { findFirst: mockFindFirst },
    },
    insert: mockInsert,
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
import { POST } from './route';
import { GET } from './[id]/route';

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
