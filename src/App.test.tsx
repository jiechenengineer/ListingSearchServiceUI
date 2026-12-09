import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

/** Build a valid API page response with optional overrides for edge cases. */
function pageResponse(overrides: Record<string, unknown> = {}) {
  return {
    results: [{
      listing: {
        id: 'listing-1',
        source: 'MLS_A',
        address: '12 Example Street',
        city: 'Seattle',
        state: 'WA',
        zip: '98101',
        price: 650000,
        bedrooms: 3,
        bathrooms: 2,
        sqft: 1500,
        listedDate: '2026-12-01',
        status: 'active',
        description: 'Bright updated home',
      },
      relevanceScore: 90,
      budgetFitScore: 92,
      recencyScore: 86,
    }],
    page: 0,
    pageSize: 6,
    totalElements: 1,
    totalPages: 1,
    hasPrevious: false,
    hasNext: false,
    ...overrides,
  };
}

/** Create a fetch-compatible JSON response for a mocked API call. */
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Install a successful default API response before each isolated component test. */
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(pageResponse())));
});

/** Remove rendered trees and global overrides after every case. */
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('renders a validated listing and backend scores', async () => {
    render(<App />);
    expect(await screen.findByText('12 Example Street')).toBeTruthy();
    expect(screen.getByText('90.00%')).toBeTruthy();
    expect(screen.getByText('92.0%')).toBeTruthy();
    expect(screen.getByText('86.0%')).toBeTruthy();
  });

  it('shows loading placeholders and disables search while the API request is pending', () => {
    vi.mocked(fetch).mockImplementationOnce(() => new Promise(() => undefined));
    render(<App />);
    expect(screen.getByLabelText('Loading listings')).toBeTruthy();
    expect((screen.getByRole('button', { name: /Search listings/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows dashes for null scores without coercing null to zero', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(pageResponse({
      results: [{ listing: { address: '12 Example Street' }, relevanceScore: null, budgetFitScore: null, recencyScore: null }],
    })));
    render(<App />);
    expect(await screen.findByText('12 Example Street')).toBeTruthy();
    const scores = document.querySelector('.score-block')?.textContent ?? '';
    expect(scores.match(/—/g)).toHaveLength(3);
    expect(screen.queryByText('0.00%')).toBeNull();
  });

  it.each([
    ['non-text listing address', { address: {} }],
    ['non-finite listing price', { price: '650000' }],
    ['invalid listing ID', { id: {} }],
    ['array-valued listing status', { status: ['active'] }],
  ])('rejects a response containing a %s', async (_caseName, listingPatch) => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(pageResponse({
      results: [{ listing: { address: '12 Example Street', ...listingPatch } }],
    })));
    render(<App />);
    expect(await screen.findByText('Search request failed')).toBeTruthy();
    expect(screen.getByText(/does not match the expected page structure/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Try again/ })).toBeTruthy();
  });

  it('rejects scores outside the documented 0–100 range', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(pageResponse({
      results: [{ listing: { address: '12 Example Street' }, relevanceScore: 101 }],
    })));
    render(<App />);
    expect(await screen.findByText('Search request failed')).toBeTruthy();
    expect(screen.getByText(/does not match the expected page structure/)).toBeTruthy();
  });

  it.each([Infinity, NaN])('rejects a numeric listing ID of %s', async (numericId) => {
    const invalidPage = pageResponse({
      results: [{ listing: { address: '12 Example Street', id: numericId } }],
    });
    vi.spyOn(JSON, 'parse').mockReturnValue(invalidPage);
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => 'mock API response',
    } as Response);
    render(<App />);
    expect(await screen.findByText('Search request failed')).toBeTruthy();
    expect(screen.getByText(/does not match the expected page structure/)).toBeTruthy();
  });

  it.each([
    ['null result entry', { results: [null] }],
    ['negative page index', { page: -1 }],
    ['fractional page size', { pageSize: 1.5 }],
    ['missing navigation boolean', { hasNext: 'false' }],
  ])('rejects a response with a %s', async (_caseName, overrides) => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(pageResponse(overrides)));
    render(<App />);
    expect(await screen.findByText('Search request failed')).toBeTruthy();
    expect(screen.getByText(/does not match the expected page structure/)).toBeTruthy();
  });

  it.each(['active', 'pending', 'sold'])('uses the supported status style for %s listings', async (statusValue) => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(pageResponse({
      results: [{ listing: { address: '12 Example Street', status: statusValue } }],
    })));
    render(<App />);
    expect(await screen.findByText('12 Example Street')).toBeTruthy();
    expect(screen.getByText(statusValue).className).toContain(`status-${statusValue}`);
  });

  it('does not offer retry for invalid form criteria', async () => {
    render(<App />);
    await screen.findByText('12 Example Street');
    fireEvent.change(screen.getByLabelText('Minimum price'), { target: { value: '800000' } });
    fireEvent.change(screen.getByLabelText('Maximum price'), { target: { value: '500000' } });
    fireEvent.click(screen.getByRole('button', { name: /Search listings/ }));
    expect(await screen.findByText('Check your search criteria')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Try again/ })).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('offers retry after a request failure and retries the applied search', async () => {
    vi.mocked(fetch)
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce(jsonResponse(pageResponse()));
    render(<App />);
    const retry = await screen.findByRole('button', { name: /Try again/ });
    fireEvent.click(retry);
    expect(await screen.findByText('12 Example Street')).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('maps an unexpected listing status to the unknown styling', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(pageResponse({
      results: [{ listing: { address: '12 Example Street', status: 'forged-class' } }],
    })));
    render(<App />);
    expect(await screen.findByText('12 Example Street')).toBeTruthy();
    const status = screen.getByText('unknown');
    expect(status.className).toContain('status-unknown');
    expect(status.className).not.toContain('forged-class');
  });

  it('does not count whitespace-only city or keyword values as filters', async () => {
    render(<App />);
    await screen.findByText('12 Example Street');
    fireEvent.change(screen.getByLabelText('City'), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText('Description keyword'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /Search listings/ }));
    await waitFor(() => expect(screen.getByText(/1 property found/).textContent).not.toContain('filters applied'));
  });

  it('shows the empty-page recovery state when the catalog shrinks', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(pageResponse({ totalPages: 3, hasNext: true })))
      .mockResolvedValueOnce(jsonResponse(pageResponse({ page: 1, totalPages: 3, hasPrevious: true, hasNext: true })))
      .mockResolvedValueOnce(jsonResponse(pageResponse({
        results: [], page: 2, totalElements: 2, totalPages: 2, hasPrevious: true, hasNext: false,
      })));
    render(<App />);
    await screen.findByText('12 Example Street');
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByText('12 Example Street');
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('No listings on this page')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Go to the last available page/ })).toBeTruthy();
  });

  it('uses the API page for ranks, summary, page display, and subsequent navigation', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(pageResponse({ totalPages: 3, hasNext: true })))
      .mockResolvedValueOnce(jsonResponse(pageResponse({ page: 1, totalPages: 3, hasPrevious: true, hasNext: true })))
      .mockResolvedValueOnce(jsonResponse(pageResponse({ page: 1, totalElements: 12, totalPages: 2, hasPrevious: true, hasNext: false })));
    render(<App />);
    await screen.findByText('12 Example Street');
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByText('12 Example Street');
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(await screen.findByText('#07')).toBeTruthy();
    expect(document.querySelector('.page-count')?.textContent).toBe('Page 2 of 2');
    expect(document.querySelector('.pagination-summary')?.textContent).toContain('7–12');
    expect(document.querySelector('.pagination-summary')?.textContent).toContain('12');
    expect(screen.getByRole('button', { name: 'Next page' }).hasAttribute('disabled')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(4));
    const previousPageRequest = vi.mocked(fetch).mock.calls[3][0] as URL;
    expect(new URL(previousPageRequest.toString()).searchParams.get('page')).toBe('0');
  });
});
