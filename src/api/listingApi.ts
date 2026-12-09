import type { ApiErrorPayload, PageResponse, SearchFilters } from '../types/listing';

/** API origin override; an empty value uses the frontend origin and Vite proxy. */
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

/** Backend 65/35 ranking weights, mirrored with the Spring service constants. */
export const BUDGET_FIT_WEIGHT = 65;
export const RECENCY_WEIGHT = 35;

/** Return whether a value is a non-array object. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Check an integer page field that cannot be negative. */
function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** Validate an optional nullable string listing property. */
function isOptionalText(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || typeof value === 'string';
}

/** Validate an optional nullable finite numeric listing property. */
function isOptionalFiniteNumber(value: unknown): value is number | null | undefined {
  return value === undefined || value === null || (typeof value === 'number' && Number.isFinite(value));
}

/** Validate listing data accessed by the React rendering components. */
function isListing(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const textFields = ['source', 'address', 'city', 'state', 'zip', 'listedDate', 'status', 'description'];
  const numericFields = ['price', 'bedrooms', 'bathrooms', 'sqft'];
  if (!textFields.every((field) => isOptionalText(value[field]))) return false;
  if (!numericFields.every((field) => isOptionalFiniteNumber(value[field]))) return false;
  return value.id === undefined || value.id === null || typeof value.id === 'string' ||
    (typeof value.id === 'number' && Number.isFinite(value.id));
}

/** Validate an optional score against the API's 0–100 score contract. */
function isOptionalScore(value: unknown): boolean {
  return value === undefined || value === null ||
    (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100);
}

/** Validate the full response structure before it is stored for rendering. */
function isPageResponse(value: unknown): value is PageResponse {
  if (!isRecord(value) || !Array.isArray(value.results)) return false;
  if (!value.results.every((result) => isRecord(result) &&
    (result.listing === undefined || result.listing === null || isListing(result.listing)) &&
    isOptionalScore(result.relevanceScore) && isOptionalScore(result.budgetFitScore) && isOptionalScore(result.recencyScore))) return false;
  return isNonNegativeInteger(value.page) && isNonNegativeInteger(value.pageSize) && value.pageSize > 0 &&
    isNonNegativeInteger(value.totalElements) && isNonNegativeInteger(value.totalPages) &&
    typeof value.hasPrevious === 'boolean' && typeof value.hasNext === 'boolean';
}

/** Create a request URL with blank text filters omitted and page values included. */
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

/** Find a useful backend error message or use a fallback based on HTTP status. */
function getErrorMessage(payload: ApiErrorPayload, status: number): string {
  if (payload && typeof payload.message === 'string' && payload.message.trim()) return payload.message;
  if (payload && typeof payload.error === 'string' && payload.error.trim()) return payload.error;
  return `The search request failed (HTTP ${status}).`;
}

/** Validate an unknown JSON response and return it as a typed page. */
export async function searchListings(filters: SearchFilters, page: number, signal: AbortSignal): Promise<PageResponse> {
  const response = await fetch(buildSearchUrl(filters, page), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  const responseText = await response.text();
  let payload: unknown;
  try {
    payload = responseText ? JSON.parse(responseText) : null;
  } catch {
    throw new Error(`The API returned an unexpected response (HTTP ${response.status}).`);
  }
  if (!response.ok) throw new Error(getErrorMessage(payload as ApiErrorPayload, response.status));
  if (!isPageResponse(payload)) {
    throw new Error('The API response does not match the expected page structure. Check that the Spring API returns a valid PageResponse<ListingSearchResult>.');
  }
  return payload;
}

/** Return the first validation problem in the editable search filters. */
export function validateFilters(filters: SearchFilters): string {
  const minPrice = filters.minPrice === '' ? null : Number(filters.minPrice);
  const maxPrice = filters.maxPrice === '' ? null : Number(filters.maxPrice);
  const minBedrooms = filters.minBedrooms === '' ? null : Number(filters.minBedrooms);
  const targetBudget = filters.targetBudget === '' ? null : Number(filters.targetBudget);
  const pageSize = Number(filters.pageSize);
  if (minPrice !== null && (!Number.isFinite(minPrice) || minPrice < 0)) return 'Minimum price must be a valid non-negative number.';
  if (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0)) return 'Maximum price must be a valid non-negative number.';
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) return 'Minimum price cannot be greater than maximum price.';
  if (minBedrooms !== null && (!Number.isInteger(minBedrooms) || minBedrooms < 0)) return 'Minimum bedrooms must be a non-negative whole number.';
  if (targetBudget !== null && (!Number.isFinite(targetBudget) || targetBudget <= 0)) return 'Target budget must be greater than zero.';
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) return 'Page size must be a whole number between 1 and 100.';
  if (filters.city.length > 100) return 'City must be 100 characters or fewer.';
  if (filters.keyword.length > 200) return 'Keyword must be 200 characters or fewer.';
  return '';
}
