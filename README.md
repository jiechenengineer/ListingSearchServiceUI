# HomeScout — React + TypeScript MLS Listing Search

A separate React + TypeScript frontend for the Spring Boot MLS Listing Search API. It makes real HTTP requests to `GET /api/listings/search`; it does not generate or locally mock listing results.

## Requirements

- Node.js 20.19+ (Node 22.12+ recommended)
- npm 10+
- The Spring Boot MLS backend running on `http://localhost:8080`

## Run locally

1. Start the Spring Boot backend in its own terminal:

   ```bash
   cd /path/to/ListingSearchService
   mvn spring-boot:run
   ```

2. In another terminal, enter this React project and install dependencies:

   ```bash
   cd /path/to/ListingSearchServiceUI
   npm install
   ```

3. Start the React development server:

   ```bash
   npm run dev
   ```

4. Open <http://localhost:5173>.

Vite proxies `/api/*` requests to `http://localhost:8080` by default. This avoids browser CORS issues during local development. To point the proxy at another backend, copy `.env.example` to `.env.local` and change `MLS_API_PROXY_TARGET`.

## Backend API contract used by this UI

The app calls:

```http
GET /api/listings/search
```

It sends these query parameters when populated:

| Parameter | Description |
|---|---|
| `minPrice` | Inclusive minimum list price |
| `maxPrice` | Inclusive maximum list price |
| `minBedrooms` | Inclusive minimum bedroom count |
| `city` | City filter |
| `keyword` | Free-text phrase matched by the backend against `description` |
| `targetBudget` | Target budget used by backend relevance ranking |
| `page` | Zero-based page number |
| `pageSize` | Number of results per page (1–100) |

The expected response follows the backend's `PageResponse<ListingSearchResult>` shape:

```json
{
  "results": [
    {
      "listing": {
        "id": "1001",
        "source": "MLS_A",
        "address": "3128 SW Example Street",
        "city": "Federal Way",
        "state": "WA",
        "zip": "98023",
        "price": 625000,
        "bedrooms": 4,
        "bathrooms": 2.5,
        "sqft": 2240,
        "listedDate": "2026-11-29",
        "status": "active",
        "description": "Updated craftsman home with remodeled kitchen."
      },
      "relevanceScore": 94.17,
      "budgetFitScore": 96.15,
      "recencyScore": 90.48
    }
  ],
  "page": 0,
  "pageSize": 6,
  "totalElements": 1,
  "totalPages": 1,
  "hasPrevious": false,
  "hasNext": false
}
```

Each result card displays the address, price, beds, baths, square footage, status, MLS source, listed date, description, overall relevance score, and the backend's budget-fit / recency score breakdown. The UI uses `(source, id)` as the stable key because listing IDs are only unique within an MLS source.

The ranking is performed exclusively by the backend. With a target budget, the current service computes:

```text
budgetFitScore = 100 * max(0, 1 - abs(price - targetBudget) / targetBudget)
recencyScore   = 100 * exp(-ageInDays / 90)
relevanceScore = 0.65 * budgetFitScore + 0.35 * recencyScore
```

Without a target budget, the backend uses the recency score as the relevance score. The frontend displays these returned values and does not sort or rescore the listings locally.

## Search behavior

- Click **Search listings** to apply filter inputs. The frontend calls the backend; it does not duplicate the filtering or ranking logic.
- Pagination requests the next or previous page from the API while retaining the applied filters.
- Changing filters and searching resets pagination to page zero.
- Target budget is sent to the backend so the backend's budget-fit and recency formula determines ranking.
- Empty results, invalid frontend input, HTTP/API errors, unexpected JSON responses, and network failures have separate user-facing states.
- Requests are aborted when a newer search supersedes them or the component unmounts.

## API URL configuration

### Local development (default)

The browser calls `/api/listings/search`; Vite proxies that path to `http://localhost:8080`.

### Deployed frontend

Set `VITE_API_BASE_URL` to the Spring API origin at build time, for example:

```bash
VITE_API_BASE_URL=https://api.example.com npm run build
```

The deployed Spring API must allow the frontend's origin through CORS, or the frontend and API should be served behind the same origin/reverse proxy. The Vite development proxy is not included in the production build.

For a cross-origin Spring Boot API, one possible backend configuration is:

```java
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebCorsConfiguration implements WebMvcConfigurer {
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:5173")
                .allowedMethods("GET", "OPTIONS");
    }
}
```

Use the actual deployed frontend origin in production; do not use `*` when credentials are involved.

## Testing

Install project dependencies, then run the complete automated suite:

```bash
npm install
npm test
```

`npm test` runs Vitest once in a jsdom browser environment. `src/setupTests.ts` unmounts rendered React trees after each test so suites do not share DOM state. Component and API tests use mocked HTTP responses, so they do not require Spring Boot to be running.

The suite is organized by the behavior under test:

| Test file | Coverage |
|---|---|
| `src/App.test.tsx` | Main page rendering, loading state, response validation, applied filters, request errors, retries, API-corrected pagination, and empty pages |
| `src/components/SearchForm.test.tsx` | Search inputs, controlled values, change/submit/reset events, and loading disablement. Form validation feedback is also covered through the App tests. |
| `src/components/ListingCard.test.tsx` | Listing fields, currency/date/score formatting, missing-value fallbacks, and safe status classes |
| `src/components/ListingList.test.tsx` | Listing order, card count, empty lists, and rank calculation from API page metadata |
| `src/components/Pagination.test.tsx` | API page ranges, navigation callbacks, disabled boundaries, and loading behavior |
| `src/api/listingApi.test.ts` | Query construction, successful responses, HTTP errors, malformed JSON/response shapes, and network failures |
| `src/components/ErrorMessage.test.tsx` | Error text and conditional retry behavior |

Before submitting a change, run the tests and production build:

```bash
npm test
npm run build
```

## Build and preview

```bash
npm run typecheck
npm run build
npm run preview
```

The static production output is written to `dist/`.

## Notes

- Listing cards show the real response from the Spring API. There is no fallback fixture data.
- The page initially requests page 0 with no filters, so the backend must be running when the frontend loads.
- API validation remains authoritative. The UI provides early checks for common mistakes, while backend `400` responses are still displayed when returned.
- The source uses React 19.3.1, TypeScript 5.9, Vite 8.4.2, and `@vitejs/plugin-react` 6.3.1. The UI is implemented in `src/App.tsx`; API response models and search form fields are typed in TypeScript.
