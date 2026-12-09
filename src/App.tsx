import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';

type SearchFilters = {
  minPrice: string;
  maxPrice: string;
  minBedrooms: string;
  city: string;
  keyword: string;
  targetBudget: string;
  pageSize: string;
};

type Listing = {
  id?: string | number | null;
  source?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  price?: number | string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  sqft?: number | null;
  listedDate?: string | null;
  status?: string | null;
  description?: string | null;
};

type ListingSearchResult = {
  listing?: Listing | null;
  relevanceScore?: number | null;
  budgetFitScore?: number | null;
  recencyScore?: number | null;
};

type PageResponse = {
  results: ListingSearchResult[];
  page: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
};

type SearchError = { title: string; message: string };
type ApiErrorPayload = { message?: unknown; error?: unknown } | null;

const DEFAULT_FILTERS: SearchFilters = {
  minPrice: '',
  maxPrice: '',
  minBedrooms: '',
  city: '',
  keyword: '',
  targetBudget: '',
  pageSize: '6',
};

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const BUDGET_FIT_WEIGHT = 65;
const RECENCY_WEIGHT = 35;

function toFiniteScore(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const score = Number(value);
  return Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isPageResponse(value: unknown): value is PageResponse {
  if (!isRecord(value) || !Array.isArray(value.results)) return false;
  if (!value.results.every((result) => isRecord(result) &&
    (result.listing === undefined || result.listing === null || isRecord(result.listing)))) return false;
  return isNonNegativeInteger(value.page) && isNonNegativeInteger(value.pageSize) && value.pageSize > 0 &&
    isNonNegativeInteger(value.totalElements) && isNonNegativeInteger(value.totalPages) &&
    typeof value.hasPrevious === 'boolean' && typeof value.hasNext === 'boolean';
}

function buildSearchUrl(filters: SearchFilters, page: number): URL {
  const url = new URL(`${API_BASE_URL}/api/listings/search`, window.location.origin);
  const query = {
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    minBedrooms: filters.minBedrooms,
    city: filters.city.trim(),
    keyword: filters.keyword.trim(),
    targetBudget: filters.targetBudget,
    page: String(page),
    pageSize: filters.pageSize,
  };

  Object.entries(query).forEach(([key, value]) => {
    if (value !== '') url.searchParams.set(key, value);
  });

  return url;
}

function validateFilters(filters: SearchFilters): string {
  const minPrice = filters.minPrice === '' ? null : Number(filters.minPrice);
  const maxPrice = filters.maxPrice === '' ? null : Number(filters.maxPrice);
  const minBedrooms = filters.minBedrooms === '' ? null : Number(filters.minBedrooms);
  const targetBudget = filters.targetBudget === '' ? null : Number(filters.targetBudget);
  const pageSize = Number(filters.pageSize);

  if (minPrice !== null && (!Number.isFinite(minPrice) || minPrice < 0)) {
    return 'Minimum price must be a valid non-negative number.';
  }
  if (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0)) {
    return 'Maximum price must be a valid non-negative number.';
  }
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    return 'Minimum price cannot be greater than maximum price.';
  }
  if (minBedrooms !== null && (!Number.isInteger(minBedrooms) || minBedrooms < 0)) {
    return 'Minimum bedrooms must be a non-negative whole number.';
  }
  if (targetBudget !== null && (!Number.isFinite(targetBudget) || targetBudget <= 0)) {
    return 'Target budget must be greater than zero.';
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    return 'Page size must be a whole number between 1 and 100.';
  }
  if (filters.city.length > 100) return 'City must be 100 characters or fewer.';
  if (filters.keyword.length > 200) return 'Keyword must be 200 characters or fewer.';

  return '';
}

function formatCurrency(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const number = Number(value);
  return Number.isFinite(number) ? new Intl.NumberFormat('en-US').format(number) : '—';
}

function formatDate(value: string | null | undefined): string {
  if (!value) return 'Date unavailable';
  const parsed = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

function getErrorMessage(payload: ApiErrorPayload, status: number): string {
  if (payload && typeof payload.message === 'string' && payload.message.trim()) {
    return payload.message;
  }
  if (payload && typeof payload.error === 'string' && payload.error.trim()) {
    return payload.error;
  }
  return `The search request failed (HTTP ${status}).`;
}

function App(): ReactNode {
  const [form, setForm] = useState(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<SearchError | null>(null);
  const [requestVersion, setRequestVersion] = useState(0);

  const loadListings = useCallback(async (signal: AbortSignal): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const url = buildSearchUrl(appliedFilters, page);
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      });

      let payload: unknown;
      const responseText = await response.text();
      try {
        payload = responseText ? JSON.parse(responseText) : null;
      } catch {
        throw new Error(`The API returned an unexpected response (HTTP ${response.status}).`);
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(payload as ApiErrorPayload, response.status));
      }

      if (!isPageResponse(payload)) {
        throw new Error('The API response does not match the expected page structure. Check that the Spring API returns a valid PageResponse<ListingSearchResult>.');
      }

      setData(payload);
    } catch (requestError) {
      if (signal.aborted) return;
      const isNetworkError = requestError instanceof TypeError;
      const message = requestError instanceof Error ? requestError.message : 'An unexpected error occurred while searching.';
      setError({
        title: isNetworkError ? 'Could not reach the listing API' : 'Search request failed',
        message: isNetworkError
          ? 'Make sure the Spring Boot API is running on http://localhost:8080, then retry. During local development, Vite forwards /api requests to that server.'
          : message,
      });
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [appliedFilters, page]);

  useEffect(() => {
    const controller = new AbortController();
    loadListings(controller.signal);
    return () => controller.abort();
  }, [loadListings, requestVersion]);

  const listings = data?.results ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const pageSize = data?.pageSize ?? Number(appliedFilters.pageSize);
  const startItem = totalElements === 0 ? 0 : page * pageSize + 1;
  const endItem = Math.min((page + 1) * pageSize, totalElements);

  const activeFilterCount = useMemo(() => {
    const filterKeys: Array<keyof Omit<SearchFilters, 'pageSize'>> = ['minPrice', 'maxPrice', 'minBedrooms', 'city', 'keyword', 'targetBudget'];
    return filterKeys.filter((key) => appliedFilters[key] !== '').length;
  }, [appliedFilters]);

  function updateField(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    if (name in DEFAULT_FILTERS) {
      setForm((current) => ({ ...current, [name]: value }));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationMessage = validateFilters(form);
    if (validationMessage) {
      setError({ title: 'Check your search criteria', message: validationMessage });
      return;
    }
    setError(null);
    setPage(0);
    setAppliedFilters({ ...form });
  }

  function handleReset() {
    setForm(DEFAULT_FILTERS);
    setPage(0);
    setError(null);
    setAppliedFilters({ ...DEFAULT_FILTERS });
  }

  function retrySearch() {
    setRequestVersion((version) => version + 1);
  }

  function goToPage(nextPage: number) {
    if (loading || nextPage < 0 || nextPage >= totalPages || nextPage === page) return;
    setPage(nextPage);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="HomeScout home">
          <span className="brand-mark" aria-hidden="true"><HouseIcon /></span>
          <span>home<span className="brand-accent">scout</span></span>
        </a>
        <div className="topbar-right">
          <span className="api-indicator"><span className="indicator-dot" /> Live API search</span>
          <span className="topbar-divider" />
          <span className="topbar-caption">MLS listing discovery</span>
        </div>
      </header>

      <main id="top" className="page-content">
        <section className="intro-section">
          <div className="eyebrow"><span className="eyebrow-line" /> PROPERTY SEARCH</div>
          <div className="intro-row">
            <div>
              <h1>Find a place<br /><span>to call home.</span></h1>
              <p className="intro-copy">Search across MLS feeds. Fine-tune your criteria and let relevance ranking bring the best matches to the top.</p>
            </div>
            <div className="intro-note">
              <span className="intro-note-icon"><SparkleIcon /></span>
              <div><strong>Smarter matches</strong><span>Ranked by budget fit and listing recency</span></div>
            </div>
          </div>
        </section>

        <section className="search-panel" aria-labelledby="search-heading">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">REFINE YOUR SEARCH</span>
              <h2 id="search-heading">What are you looking for?</h2>
            </div>
            <button className="text-button" type="button" onClick={handleReset}>Clear all filters <RefreshIcon /></button>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="filter-grid">
              <div className="field-group">
                <label htmlFor="minPrice">Minimum price</label>
                <div className="input-wrap"><span className="input-prefix">$</span><input id="minPrice" name="minPrice" type="number" min="0" step="1000" inputMode="numeric" placeholder="No minimum" value={form.minPrice} onChange={updateField} /></div>
              </div>
              <div className="field-group">
                <label htmlFor="maxPrice">Maximum price</label>
                <div className="input-wrap"><span className="input-prefix">$</span><input id="maxPrice" name="maxPrice" type="number" min="0" step="1000" inputMode="numeric" placeholder="No maximum" value={form.maxPrice} onChange={updateField} /></div>
              </div>
              <div className="field-group">
                <label htmlFor="minBedrooms">Minimum bedrooms</label>
                <div className="input-wrap"><BedIcon /><select id="minBedrooms" name="minBedrooms" value={form.minBedrooms} onChange={updateField}><option value="">Any bedrooms</option><option value="1">1+ bedroom</option><option value="2">2+ bedrooms</option><option value="3">3+ bedrooms</option><option value="4">4+ bedrooms</option><option value="5">5+ bedrooms</option></select></div>
              </div>
              <div className="field-group">
                <label htmlFor="city">City</label>
                <div className="input-wrap"><PinIcon /><input id="city" name="city" type="text" maxLength="100" placeholder="e.g. Federal Way" value={form.city} onChange={updateField} /></div>
              </div>
              <div className="field-group field-wide">
                <label htmlFor="keyword">Description keyword</label>
                <div className="input-wrap"><SearchIcon /><input id="keyword" name="keyword" type="search" maxLength="200" placeholder="Try: remodeled kitchen, garden, waterfront..." value={form.keyword} onChange={updateField} /></div>
                <span className="field-hint">Matches listing descriptions</span>
              </div>
              <div className="field-group">
                <label htmlFor="targetBudget">Target budget <span className="optional-label">OPTIONAL</span></label>
                <div className="input-wrap"><span className="input-prefix">$</span><input id="targetBudget" name="targetBudget" type="number" min="1" step="1000" inputMode="numeric" placeholder="e.g. 650,000" value={form.targetBudget} onChange={updateField} /></div>
                <span className="field-hint">Used to rank budget fit</span>
              </div>
              <div className="field-group">
                <label htmlFor="pageSize">Results per page</label>
                <div className="input-wrap"><RowsIcon /><select id="pageSize" name="pageSize" value={form.pageSize} onChange={updateField}><option value="5">5 results</option><option value="6">6 results</option><option value="10">10 results</option><option value="20">20 results</option><option value="50">50 results</option><option value="100">100 results</option></select></div>
              </div>
            </div>

            <div className="form-footer">
              <p className="form-note"><LockIcon /> Your search criteria are sent to the MLS listing search API.</p>
              <button className="primary-button" type="submit" disabled={loading}>
                <SearchIcon /> Search listings <ArrowRightIcon />
              </button>
            </div>
          </form>
        </section>

        <section className="results-section" aria-labelledby="results-heading" aria-live="polite">
          <div className="results-header">
            <div>
              <span className="section-kicker">YOUR MATCHES</span>
              <h2 id="results-heading">{loading && !data ? 'Finding your matches' : 'Listings for you'}</h2>
              <p className="results-subtitle">
                {loading && !data ? 'Connecting to the listing service…' : `${formatNumber(totalElements)} ${totalElements === 1 ? 'property' : 'properties'} found${activeFilterCount ? ` · ${activeFilterCount} filters applied` : ''}`}
              </p>
            </div>
            {data && totalElements > 0 && (
              <div className="sort-indicator" title="The Spring API applies its relevance formula; the frontend displays the returned scores without changing the order."><RankingIcon /><span>{appliedFilters.targetBudget ? `${BUDGET_FIT_WEIGHT}% budget fit · ${RECENCY_WEIGHT}% recency` : 'Ranked by recency'}</span></div>
            )}
          </div>

          {error && (
            <div className="state-card error-card" role="alert">
              <div className="state-icon error-icon"><AlertIcon /></div>
              <div className="state-content"><h3>{error.title}</h3><p>{error.message}</p><button type="button" className="secondary-button" onClick={retrySearch}>Try again <RefreshIcon /></button></div>
            </div>
          )}

          {loading && (
            <div className="loading-list" aria-label="Loading listings">
              {[0, 1, 2].map((item) => <div className="skeleton-card" key={item}><div className="skeleton-photo" /><div className="skeleton-lines"><span /><span /><span /><span /></div><div className="skeleton-score" /></div>)}
            </div>
          )}

          {!loading && !error && data && totalElements === 0 && (
            <div className="state-card empty-card">
              <div className="state-icon empty-icon"><HouseSearchIcon /></div>
              <div className="state-content"><h3>No listings match those filters</h3><p>Try widening your price range, choosing a nearby city, or removing the description keyword.</p><button type="button" className="secondary-button" onClick={handleReset}>Clear filters <RefreshIcon /></button></div>
            </div>
          )}

          {!loading && !error && data && totalElements > 0 && listings.length === 0 && (
            <div className="state-card empty-card">
              <div className="state-icon empty-icon"><HouseSearchIcon /></div>
              <div className="state-content"><h3>No listings on this page</h3><p>The catalog may have changed since this page was requested.</p>{totalPages > 0 && page >= totalPages && <button type="button" className="secondary-button" onClick={() => goToPage(totalPages - 1)}>Go to the last available page <ChevronLeftIcon /></button>}</div>
            </div>
          )}

          {!loading && !error && listings.length > 0 && (
            <>
              <div className="listing-list">
                {listings.map((result, index) => (
                  <ListingCard key={`${result.listing?.source ?? 'source'}-${result.listing?.id ?? index}`} result={result} rank={page * pageSize + index + 1} />
                ))}
              </div>

              <div className="pagination-bar">
                <span className="pagination-summary">Showing <strong>{formatNumber(startItem)}–{formatNumber(endItem)}</strong> of <strong>{formatNumber(totalElements)}</strong></span>
                <div className="pagination-controls">
                  <button type="button" className="page-button page-arrow" onClick={() => goToPage(page - 1)} disabled={!data.hasPrevious || loading} aria-label="Previous page"><ChevronLeftIcon /></button>
                  <span className="page-count">Page <strong>{page + 1}</strong> of <strong>{Math.max(totalPages, 1)}</strong></span>
                  <button type="button" className="page-button page-arrow" onClick={() => goToPage(page + 1)} disabled={!data.hasNext || loading} aria-label="Next page"><ChevronRightIcon /></button>
                </div>
              </div>
            </>
          )}

          {!loading && !error && !data && (
            <div className="state-card empty-card"><div className="state-content"><h3>No search has been run</h3><p>Enter your criteria above to find matching properties.</p></div></div>
          )}
        </section>

        <footer className="footer">
          <span>HOMESCOUT <span className="footer-dot">·</span> MLS LISTING SEARCH</span>
          <span>Results and relevance scores are provided by your Spring Boot API.</span>
        </footer>
      </main>
    </div>
  );
}

function ListingCard({ result, rank }: { result: ListingSearchResult; rank: number }): ReactNode {
  const listing = result.listing ?? {};
  const scoreValue = toFiniteScore(result?.relevanceScore);
  const budgetFitScore = toFiniteScore(result?.budgetFitScore);
  const recencyScore = toFiniteScore(result?.recencyScore);
  const scoreWidth = scoreValue ?? 0;
  const status = String(listing.status || 'unknown').toLowerCase();

  return (
    <article className="listing-card">
      <div className="listing-rank"><span>#{String(rank).padStart(2, '0')}</span></div>
      <div className="listing-main">
        <div className="listing-topline">
          <span className={`status-pill status-${status}`}>{status}</span>
          {listing.source && <span className="source-label">{listing.source}</span>}
        </div>
        <h3 className="listing-address">{listing.address || 'Address unavailable'}</h3>
        <p className="listing-location">{[listing.city, listing.state, listing.zip].filter(Boolean).join(', ') || 'Location unavailable'}</p>
        <div className="listing-facts">
          <span><BedIcon /> <strong>{listing.bedrooms ?? '—'}</strong> beds</span>
          <span><BathIcon /> <strong>{listing.bathrooms ?? '—'}</strong> baths</span>
          <span><AreaIcon /> <strong>{formatNumber(listing.sqft)}</strong> sqft</span>
        </div>
        {listing.description && <p className="listing-description">{listing.description}</p>}
        <div className="listing-bottomline">
          <span className="listed-date"><CalendarIcon /> Listed {formatDate(listing.listedDate)}</span>
          <span className="listing-source-id">ID: {listing.id ?? '—'}</span>
        </div>
      </div>
      <aside className="listing-price-panel">
        <span className="price-label">LIST PRICE</span>
        <strong className="listing-price">{formatCurrency(listing.price)}</strong>
        <div className="score-block">
          <div className="score-header"><span>RELEVANCE</span><strong>{scoreValue === null ? '—' : `${scoreValue.toFixed(2)}%`}</strong></div>
          <div className="score-track"><span style={{ width: `${scoreWidth}%` }} /></div>
          <div className="score-breakdown">
            <span>Budget fit <strong>{budgetFitScore === null ? '—' : `${budgetFitScore.toFixed(1)}%`}</strong></span>
            <span>Recency <strong>{recencyScore === null ? '—' : `${recencyScore.toFixed(1)}%`}</strong></span>
          </div>
        </div>
      </aside>
    </article>
  );
}

function Icon({ children, className = '' }: { children: ReactNode; className?: string }): ReactNode {
  return <svg className={`icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
}

function HouseIcon() { return <Icon><path d="m3 10 9-7 9 7" /><path d="M5 9.5V21h14V9.5M9 21v-7h6v7" /></Icon>; }
function SparkleIcon() { return <Icon><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" /><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z" /></Icon>; }
function BedIcon() { return <Icon><path d="M3 18v-7m0 3h18v4M7 14V9h5a4 4 0 0 1 4 4v1M3 18v2m18-2v2" /><path d="M3 11V8m18 10v-7a2 2 0 0 0-2-2h-3" /></Icon>; }
function PinIcon() { return <Icon><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></Icon>; }
function SearchIcon() { return <Icon><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></Icon>; }
function RowsIcon() { return <Icon><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3 6h.01M3 12h.01M3 18h.01" /></Icon>; }
function LockIcon() { return <Icon><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></Icon>; }
function ArrowRightIcon() { return <Icon><path d="M5 12h14m-6-6 6 6-6 6" /></Icon>; }
function RefreshIcon() { return <Icon><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9a7 7 0 0 1 11.6-2L20 12M4 12l2.9 5a7 7 0 0 0 11.6-2" /></Icon>; }
function RankingIcon() { return <Icon><path d="M4 19V5m0 14h17" /><path d="m7 15 4-4 3 2 6-7" /><path d="M16 6h4v4" /></Icon>; }
function AlertIcon() { return <Icon><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 4h.01" /></Icon>; }
function HouseSearchIcon() { return <Icon><path d="m3 10 9-7 6 4.7M5 9.5V20h7" /><path d="M9 20v-6h4" /><circle cx="17" cy="16" r="3.5" /><path d="m19.5 18.5 2 2" /></Icon>; }
function ChevronLeftIcon() { return <Icon><path d="m15 18-6-6 6-6" /></Icon>; }
function ChevronRightIcon() { return <Icon><path d="m9 18 6-6-6-6" /></Icon>; }
function BathIcon() { return <Icon><path d="M3 12h18v4a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-4Zm2 0V6a3 3 0 0 1 6 0v1" /><path d="M7 20v2m10-2v2M7 16h.01M11 16h.01M15 16h.01" /></Icon>; }
function AreaIcon() { return <Icon><rect x="3" y="3" width="18" height="18" rx="1" /><path d="M8 3v5h5m3-5v3m-8 7H3m18 0h-4M8 21v-3m8 3v-5h5" /></Icon>; }
function CalendarIcon() { return <Icon><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></Icon>; }

export default App;
