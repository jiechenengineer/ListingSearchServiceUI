import type { ReactNode } from 'react';
import type { ListingSearchResult } from '../types/listing';
import { formatCurrency, formatDate, formatNumber, toFiniteScore } from '../utils/formatters';
import { AreaIcon, BathIcon, BedIcon, CalendarIcon } from './Icons';

/** Props used to display one ranked result. */
type ListingCardProps = { result: ListingSearchResult; rank: number };

/** Render listing details and backend relevance scores. */
export default function ListingCard({ result, rank }: ListingCardProps): ReactNode {
  const listing = result.listing ?? {};
  const scoreValue = toFiniteScore(result.relevanceScore);
  const budgetFitScore = toFiniteScore(result.budgetFitScore);
  const recencyScore = toFiniteScore(result.recencyScore);
  const requestedStatus = String(listing.status || '').toLowerCase();
  const status = ['active', 'pending', 'sold'].includes(requestedStatus) ? requestedStatus : 'unknown';

  return (
    <article className="listing-card">
      <div className="listing-rank"><span>#{String(rank).padStart(2, '0')}</span></div>
      <div className="listing-main">
        <div className="listing-topline"><span className={`status-pill status-${status}`}>{status}</span>{listing.source && <span className="source-label">{listing.source}</span>}</div>
        <h3 className="listing-address">{listing.address || 'Address unavailable'}</h3>
        <p className="listing-location">{[listing.city, listing.state, listing.zip].filter(Boolean).join(', ') || 'Location unavailable'}</p>
        <div className="listing-facts"><span><BedIcon /> <strong>{listing.bedrooms ?? '—'}</strong> beds</span><span><BathIcon /> <strong>{listing.bathrooms ?? '—'}</strong> baths</span><span><AreaIcon /> <strong>{formatNumber(listing.sqft)}</strong> sqft</span></div>
        {listing.description && <p className="listing-description">{listing.description}</p>}
        <div className="listing-bottomline"><span className="listed-date"><CalendarIcon /> Listed {formatDate(listing.listedDate)}</span><span className="listing-source-id">ID: {listing.id ?? '—'}</span></div>
      </div>
      <aside className="listing-price-panel">
        <span className="price-label">LIST PRICE</span><strong className="listing-price">{formatCurrency(listing.price)}</strong>
        <div className="score-block">
          <div className="score-header"><span>RELEVANCE</span><strong>{scoreValue === null ? '—' : `${scoreValue.toFixed(2)}%`}</strong></div>
          <div className="score-track"><span style={{ width: `${scoreValue ?? 0}%` }} /></div>
          <div className="score-breakdown"><span>Budget fit <strong>{budgetFitScore === null ? '—' : `${budgetFitScore.toFixed(1)}%`}</strong></span><span>Recency <strong>{recencyScore === null ? '—' : `${recencyScore.toFixed(1)}%`}</strong></span></div>
        </div>
      </aside>
    </article>
  );
}
