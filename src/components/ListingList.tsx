import type { ReactNode } from 'react';
import type { ListingSearchResult } from '../types/listing';
import ListingCard from './ListingCard';

type ListingListProps = { listings: ListingSearchResult[]; currentPage: number; pageSize: number };

/** Render result cards using API-authoritative page metadata for their ranks. */
export default function ListingList({ listings, currentPage, pageSize }: ListingListProps): ReactNode {
  return <div className="listing-list">{listings.map((result, index) => <ListingCard key={`${result.listing?.source ?? 'source'}-${result.listing?.id ?? index}`} result={result} rank={currentPage * pageSize + index + 1} />)}</div>;
}
