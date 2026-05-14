/**
 * Tests for POST /api/profiles and PUT/DELETE /api/profiles/[id]
 *
 * Tests the route handler functions directly, mocking DB operations.
 */

import { NextRequest } from 'next/server';

// Mocks for DB operations
const mockFindFirst = jest.fn();
const mockInsert = jest.fn();
const mockInsertValues = jest.fn().mockResolvedValue(undefined);
mockInsert.mockReturnValue({ values: mockInsertValues });

const mockUpdate = jest.fn();
const mockUpdateSet = jest.fn();
const mockUpdateWhere = jest.fn().mockResolvedValue(undefined);
mockUpdateSet.mockReturnValue({ where: mockUpdateWhere });
mockUpdate.mockReturnValue({ set: mockUpdateSet });

const mockDelete = jest.fn();
const mockDeleteWhere = jest.fn().mockResolvedValue(undefined);
mockDelete.mockReturnValue({ where: mockDeleteWhere });

const mockOrderBy = jest.fn();
const mockFrom = jest.fn().mockReturnValue({ orderBy: mockOrderBy });
const mockSelect = jest.fn().mockReturnValue({ from: mockFrom });

jest.mock('@/lib/db/index', () => ({
  getDb: () => ({
    query: {
      profiles: { findFirst: mockFindFirst },
    },
    insert: mockInsert,
    update: mockUpdate,
    delete: mockDelete,
    select: mockSelect,
  }),
}));

// Mock uuid
let uuidCounter = 0;
jest.mock('uuid', () => ({
  v4: () => `profile-id-${++uuidCounter}`,
}));

// Import handlers after mocks
import { GET, POST } from './route';
import { PUT, DELETE } from './[id]/route';

function makeRequest(method: string, url: string, body?: unknown): NextRequest {
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe('POST /api/profiles', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    uuidCounter = 0;
    mockInsert.mockReturnValue({ values: jest.fn().mockResolvedValue(undefined) });
  });

  it('Test 1: creates a profile and returns 201 with profile object', async () => {
    const req = makeRequest('POST', 'http://localhost:3000/api/profiles', {
      name: 'Study Guide',
      prompt: 'Create a comprehensive study guide from this content',
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.profile).toMatchObject({
      name: 'Study Guide',
      prompt: 'Create a comprehensive study guide from this content',
      isDefault: false,
    });
    expect(typeof data.profile.id).toBe('string');
    expect(typeof data.profile.createdAt).toBe('number');
  });

  it('Test 2: returns 400 when name is missing', async () => {
    const req = makeRequest('POST', 'http://localhost:3000/api/profiles', {
      prompt: 'Create a comprehensive study guide from this content',
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBeTruthy();
  });

  it('Test 3: returns 400 when prompt is missing', async () => {
    const req = makeRequest('POST', 'http://localhost:3000/api/profiles', {
      name: 'Study Guide',
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBeTruthy();
  });

  it('Test 4: returns 400 when name is empty string', async () => {
    const req = makeRequest('POST', 'http://localhost:3000/api/profiles', {
      name: '',
      prompt: 'Create a comprehensive study guide from this content',
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('Test 5: returns 400 when prompt is too short (less than 10 chars)', async () => {
    const req = makeRequest('POST', 'http://localhost:3000/api/profiles', {
      name: 'Study',
      prompt: 'Short',
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/profiles/[id]', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdate.mockReturnValue({ set: mockUpdateSet });
    mockUpdateSet.mockReturnValue({ where: mockUpdateWhere });
    mockUpdateWhere.mockResolvedValue(undefined);
  });

  it('Test 6: updates a profile and returns 200 { ok: true }', async () => {
    mockFindFirst.mockResolvedValue({
      id: 'profile-1',
      name: 'Old Name',
      prompt: 'Old prompt content here',
      isDefault: false,
    });

    const req = makeRequest('PUT', 'http://localhost:3000/api/profiles/profile-1', {
      name: 'New Name',
      prompt: 'New prompt content that is long enough',
    });
    const res = await PUT(req, { params: Promise.resolve({ id: 'profile-1' }) });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
  });

  it('Test 7: returns 404 for unknown profile id', async () => {
    mockFindFirst.mockResolvedValue(null);

    const req = makeRequest('PUT', 'http://localhost:3000/api/profiles/unknown', {
      name: 'New Name',
      prompt: 'New prompt content that is long enough',
    });
    const res = await PUT(req, { params: Promise.resolve({ id: 'unknown' }) });
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe('Not found');
  });

  it('Test 8: does not update isDefault field', async () => {
    mockFindFirst.mockResolvedValue({
      id: 'profile-1',
      name: 'Old Name',
      prompt: 'Old prompt content here',
      isDefault: false,
    });

    const mockSetCapture = jest.fn().mockReturnValue({ where: mockUpdateWhere });
    mockUpdate.mockReturnValue({ set: mockSetCapture });

    const req = makeRequest('PUT', 'http://localhost:3000/api/profiles/profile-1', {
      name: 'New Name',
      prompt: 'New prompt content that is long enough',
      isDefault: true,
    });
    await PUT(req, { params: Promise.resolve({ id: 'profile-1' }) });

    // isDefault should NOT be in the set call
    const setArgs = mockSetCapture.mock.calls[0]?.[0];
    expect(setArgs).not.toHaveProperty('isDefault');
  });
});

describe('DELETE /api/profiles/[id]', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDelete.mockReturnValue({ where: mockDeleteWhere });
    mockDeleteWhere.mockResolvedValue(undefined);

    // Default: count returns 2 (not last profile)
    const mockCountOrderBy = jest.fn().mockResolvedValue([{ value: 2 }]);
    const mockCountFrom = jest.fn().mockReturnValue({ orderBy: mockCountOrderBy });
    // For count queries we use select({ value: count() }).from(profiles)
    // The from() result needs to support being resolved directly too
    const mockCountFromResult = {
      orderBy: mockCountOrderBy,
      then: undefined as unknown,
    };
    // Re-mock select to handle both list (orderBy) and count (direct resolution)
    mockSelect.mockImplementation(() => ({
      from: jest.fn().mockResolvedValue([{ value: 2 }]),
    }));
  });

  it('Test 9: deletes a non-default non-last profile and returns 200 { ok: true }', async () => {
    mockFindFirst.mockResolvedValue({
      id: 'profile-2',
      name: 'Extra Profile',
      isDefault: false,
    });
    mockSelect.mockImplementation(() => ({
      from: jest.fn().mockResolvedValue([{ value: 2 }]),
    }));

    const req = makeRequest('DELETE', 'http://localhost:3000/api/profiles/profile-2');
    const res = await DELETE(req, { params: Promise.resolve({ id: 'profile-2' }) });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
  });

  it('Test 10: returns 404 for unknown profile id', async () => {
    mockFindFirst.mockResolvedValue(null);

    const req = makeRequest('DELETE', 'http://localhost:3000/api/profiles/unknown');
    const res = await DELETE(req, { params: Promise.resolve({ id: 'unknown' }) });
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe('Not found');
  });

  it('Test 11: returns 409 when trying to delete the default profile', async () => {
    mockFindFirst.mockResolvedValue({
      id: 'profile-default',
      name: 'Default',
      isDefault: true,
    });

    const req = makeRequest('DELETE', 'http://localhost:3000/api/profiles/profile-default');
    const res = await DELETE(req, { params: Promise.resolve({ id: 'profile-default' }) });
    expect(res.status).toBe(409);
    const data = await res.json();
    expect(data.error).toBe('Cannot delete the default profile');
  });

  it('Test 12: returns 409 when trying to delete the last remaining profile', async () => {
    mockFindFirst.mockResolvedValue({
      id: 'profile-only',
      name: 'Only Profile',
      isDefault: false,
    });
    mockSelect.mockImplementation(() => ({
      from: jest.fn().mockResolvedValue([{ value: 1 }]),
    }));

    const req = makeRequest('DELETE', 'http://localhost:3000/api/profiles/profile-only');
    const res = await DELETE(req, { params: Promise.resolve({ id: 'profile-only' }) });
    expect(res.status).toBe(409);
    const data = await res.json();
    expect(data.error).toBe('Cannot delete the last profile');
  });
});
