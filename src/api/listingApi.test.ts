import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchListings } from './listingApi';
import { DEFAULT_FILTERS } from '../types/listing';

/** Create the minimal valid API response envelope used by request tests. */
function validPage(overrides: Record<string, unknown> = {}) {
  return { results: [], page: 0, pageSize: 6, totalElements: 0, totalPages: 0, hasPrevious: false, hasNext: false, ...overrides };
}

/** Mock a fetch response with the specified status and text body. */
function fetchResponse(body: string, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, text: async () => body } as Response;
}

/** Replace global fetch for each API-focused case. */
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('searchListings', () => {
  it('loads a valid page and omits blank filters while trimming text filters', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fetchResponse(JSON.stringify(validPage()))));
    const filters = { ...DEFAULT_FILTERS, city: ' Seattle ', keyword: ' garden ', targetBudget: '700000' };
    const result = await searchListings(filters, 2, new AbortController().signal);
    expect(result.page).toBe(0);
    const [requestUrl, options] = vi.mocked(fetch).mock.calls[0];
    const url = new URL(String(requestUrl));
    expect(url.pathname).toBe('/api/listings/search');
    expect(url.searchParams.get('city')).toBe('Seattle');
    expect(url.searchParams.get('keyword')).toBe('garden');
    expect(url.searchParams.get('targetBudget')).toBe('700000');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.has('minPrice')).toBe(false);
    expect((options as RequestInit).signal).toBeInstanceOf(AbortSignal);
  });

  it('extracts a useful message from HTTP error responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fetchResponse(JSON.stringify({ message: 'Invalid page size.' }), 400)));
    await expect(searchListings(DEFAULT_FILTERS, 0, new AbortController().signal)).rejects.toThrow('Invalid page size.');
  });

  it('uses an HTTP status fallback when an error body has no message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fetchResponse('{}', 503)));
    await expect(searchListings(DEFAULT_FILTERS, 0, new AbortController().signal)).rejects.toThrow('HTTP 503');
  });

  it('rejects malformed JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fetchResponse('{broken json')));
    await expect(searchListings(DEFAULT_FILTERS, 0, new AbortController().signal)).rejects.toThrow('unexpected response');
  });

  it.each([
    ['an invalid result entry', { results: [null] }],
    ['a non-positive page size', { pageSize: 0 }],
    ['a non-boolean pagination flag', { hasNext: 1 }],
  ])('rejects a structurally malformed API response with %s', async (_description, overrides) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fetchResponse(JSON.stringify(validPage(overrides)))));
    await expect(searchListings(DEFAULT_FILTERS, 0, new AbortController().signal)).rejects.toThrow('expected page structure');
  });

  it('propagates network failures for the application to display', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(searchListings(DEFAULT_FILTERS, 0, new AbortController().signal)).rejects.toThrow('offline');
  });
});
