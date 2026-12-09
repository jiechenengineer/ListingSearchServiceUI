import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { BUDGET_FIT_WEIGHT, RECENCY_WEIGHT, searchListings, validateFilters } from './api/listingApi';
import ErrorMessage from './components/ErrorMessage';
import { HouseSearchIcon, HouseIcon, RankingIcon, RefreshIcon, SparkleIcon } from './components/Icons';
import ListingList from './components/ListingList';
import Pagination from './components/Pagination';
import SearchForm from './components/SearchForm';
import { DEFAULT_FILTERS, type SearchError, type SearchFilters, type PageResponse } from './types/listing';
import { formatNumber } from './utils/formatters';

/** Main page state and layout for searching and browsing property listings. */
function App(): ReactNode {
  /** Current form values, including edits not yet submitted. */
  const [form, setForm] = useState(DEFAULT_FILTERS);
  /** Filter snapshot used for the active API request. */
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS);
  /** Zero-based page requested from the API. */
  const [page, setPage] = useState(0);
  /** Last validated response, or null until a successful API response arrives. */
  const [data, setData] = useState<PageResponse | null>(null);
  /** Whether an API request is currently in progress. */
  const [loading, setLoading] = useState(true);
  /** Validation or request error currently displayed to the user. */
  const [error, setError] = useState<SearchError | null>(null);
  /** Incremented to rerun the current request without changing its parameters. */
  const [requestVersion, setRequestVersion] = useState(0);

  /** Fetch and store results while leaving abort handling to the request effect. */
  const loadListings = useCallback(async (signal: AbortSignal): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const responseData = await searchListings(appliedFilters, page, signal);
      setData(responseData);
    } catch (requestError) {
      if (signal.aborted) return;
      const isNetworkError = requestError instanceof TypeError;
      const message = requestError instanceof Error ? requestError.message : 'An unexpected error occurred while searching.';
      setError({
        title: isNetworkError ? 'Could not reach the listing API' : 'Search request failed',
        message: isNetworkError
          ? 'Make sure the Spring Boot API is running on http://localhost:8080, then retry. During local development, Vite forwards /api requests to that server.'
          : message,
        retryable: true,
      });
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [appliedFilters, page]);

  /** Start each request and abort it when a newer request supersedes it. */
  useEffect(() => {
    const controller = new AbortController();
    void loadListings(controller.signal);
    return () => controller.abort();
  }, [loadListings, requestVersion]);

  /** Results returned by the API for the currently displayed page. */
  const listings = data?.results ?? [];
  /** Total number of records matching the active filters. */
  const totalElements = data?.totalElements ?? 0;
  /** Total number of result pages reported by the API. */
  const totalPages = data?.totalPages ?? 0;
  /** API page number takes precedence when the server corrects an out-of-range request. */
  const currentPage = data?.page ?? page;
  /** Page size reported by the API, falling back to the applied selection. */
  const pageSize = data?.pageSize ?? Number(appliedFilters.pageSize);

  /** Count set filters, ignoring whitespace-only city and keyword inputs. */
  const activeFilterCount = useMemo(() => {
    const filterKeys: Array<keyof Omit<SearchFilters, 'pageSize'>> = ['minPrice', 'maxPrice', 'minBedrooms', 'city', 'keyword', 'targetBudget'];
    return filterKeys.filter((key) => {
      const value = appliedFilters[key];
      return key === 'city' || key === 'keyword' ? value.trim() !== '' : value !== '';
    }).length;
  }, [appliedFilters]);

  /** Update a named field in the controlled search form. */
  function updateField(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>): void {
    const { name, value } = event.target;
    if (name in DEFAULT_FILTERS) setForm((current) => ({ ...current, [name]: value }));
  }

  /** Validate and apply the current form values, returning to page zero on success. */
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const validationMessage = validateFilters(form);
    if (validationMessage) {
      setError({ title: 'Check your search criteria', message: validationMessage, retryable: false });
      return;
    }
    setError(null);
    setPage(0);
    setAppliedFilters({ ...form });
  }

  /** Clear applied and editable filters and return to the first page. */
  function handleReset(): void {
    setForm(DEFAULT_FILTERS);
    setPage(0);
    setError(null);
    setAppliedFilters({ ...DEFAULT_FILTERS });
  }

  /** Retry the currently applied query after a retryable request failure. */
  function retrySearch(): void {
    setRequestVersion((version) => version + 1);
  }

  /** Navigate to an in-range page unless a request is already active. */
  function goToPage(nextPage: number): void {
    if (loading || nextPage < 0 || nextPage >= totalPages || nextPage === currentPage) return;
    setPage(nextPage);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="HomeScout home"><span className="brand-mark" aria-hidden="true"><HouseIcon /></span><span>home<span className="brand-accent">scout</span></span></a>
        <div className="topbar-right"><span className="api-indicator"><span className="indicator-dot" /> Live API search</span><span className="topbar-divider" /><span className="topbar-caption">MLS listing discovery</span></div>
      </header>

      <main id="top" className="page-content">
        <section className="intro-section">
          <div className="eyebrow"><span className="eyebrow-line" /> PROPERTY SEARCH</div>
          <div className="intro-row">
            <div><h1>Find a place<br /><span>to call home.</span></h1><p className="intro-copy">Search across MLS feeds. Fine-tune your criteria and let relevance ranking bring the best matches to the top.</p></div>
            <div className="intro-note"><span className="intro-note-icon"><SparkleIcon /></span><div><strong>Smarter matches</strong><span>Ranked by budget fit and listing recency</span></div></div>
          </div>
        </section>

        <SearchForm form={form} loading={loading} onChange={updateField} onSubmit={handleSubmit} onReset={handleReset} />

        <section className="results-section" aria-labelledby="results-heading" aria-live="polite">
          <div className="results-header">
            <div><span className="section-kicker">YOUR MATCHES</span><h2 id="results-heading">{loading && !data ? 'Finding your matches' : 'Listings for you'}</h2><p className="results-subtitle">{loading && !data ? 'Connecting to the listing service…' : `${formatNumber(totalElements)} ${totalElements === 1 ? 'property' : 'properties'} found${activeFilterCount ? ` · ${activeFilterCount} filters applied` : ''}`}</p></div>
            {data && totalElements > 0 && <div className="sort-indicator" title="The Spring API applies its relevance formula; the frontend displays the returned scores without changing the order."><RankingIcon /><span>{appliedFilters.targetBudget ? `${BUDGET_FIT_WEIGHT}% budget fit · ${RECENCY_WEIGHT}% recency` : 'Ranked by recency'}</span></div>}
          </div>

          {error && <ErrorMessage error={error} onRetry={retrySearch} />}
          {loading && <div className="loading-list" aria-label="Loading listings">{[0, 1, 2].map((item) => <div className="skeleton-card" key={item}><div className="skeleton-photo" /><div className="skeleton-lines"><span /><span /><span /><span /></div><div className="skeleton-score" /></div>)}</div>}

          {!loading && !error && data && totalElements === 0 && <div className="state-card empty-card"><div className="state-icon empty-icon"><HouseSearchIcon /></div><div className="state-content"><h3>No listings match those filters</h3><p>Try widening your price range, choosing a nearby city, or removing the description keyword.</p><button type="button" className="secondary-button" onClick={handleReset}>Clear filters <RefreshIcon /></button></div></div>}

          {!loading && !error && data && totalElements > 0 && listings.length === 0 && <div className="state-card empty-card"><div className="state-icon empty-icon"><HouseSearchIcon /></div><div className="state-content"><h3>No listings on this page</h3><p>The catalog may have changed since this page was requested.</p>{totalPages > 0 && currentPage >= totalPages && <button type="button" className="secondary-button" onClick={() => goToPage(totalPages - 1)}>Go to the last available page <span aria-hidden="true">‹</span></button>}</div></div>}

          {!loading && !error && listings.length > 0 && <><ListingList listings={listings} currentPage={currentPage} pageSize={pageSize} /><Pagination currentPage={currentPage} pageSize={pageSize} totalElements={totalElements} totalPages={totalPages} hasPrevious={Boolean(data?.hasPrevious)} hasNext={Boolean(data?.hasNext)} loading={loading} onPageChange={goToPage} /></>}

          {!loading && !error && !data && <div className="state-card empty-card"><div className="state-content"><h3>No search has been run</h3><p>Enter your criteria above to find matching properties.</p></div></div>}
        </section>

        <footer className="footer"><span>HOMESCOUT <span className="footer-dot">·</span> MLS LISTING SEARCH</span><span>Results and relevance scores are provided by your Spring Boot API.</span></footer>
      </main>
    </div>
  );
}

export default App;
