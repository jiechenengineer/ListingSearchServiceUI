/** String-backed values stored by the editable search form. */
export type SearchFilters = {
  minPrice: string;
  maxPrice: string;
  minBedrooms: string;
  city: string;
  keyword: string;
  targetBudget: string;
  pageSize: string;
};

/** Optional listing fields validated before rendering API data. */
export type Listing = {
  id?: string | number | null;
  source?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  price?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  sqft?: number | null;
  listedDate?: string | null;
  status?: string | null;
  description?: string | null;
};

/** A listing and optional backend relevance scores. */
export type ListingSearchResult = {
  listing?: Listing | null;
  relevanceScore?: number | null;
  budgetFitScore?: number | null;
  recencyScore?: number | null;
};

/** Paginated result envelope from GET /api/listings/search. */
export type PageResponse = {
  results: ListingSearchResult[];
  page: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
};

/** User-facing validation or request error. */
export type SearchError = {
  title: string;
  message: string;
  retryable: boolean;
};

/** Error shape supported by non-success API responses. */
export type ApiErrorPayload = { message?: unknown; error?: unknown } | null;

/** Default filter values and initial results-per-page selection. */
export const DEFAULT_FILTERS: SearchFilters = {
  minPrice: '',
  maxPrice: '',
  minBedrooms: '',
  city: '',
  keyword: '',
  targetBudget: '',
  pageSize: '6',
};
