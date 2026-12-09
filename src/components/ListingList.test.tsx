import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ListingList from './ListingList';
import type { ListingSearchResult } from '../types/listing';

const sampleListings: ListingSearchResult[] = [
  { listing: { id: 'one', source: 'MLS_A', address: '10 Lake Street', status: 'active' }, relevanceScore: 95 },
  { listing: { id: 'two', source: 'MLS_B', address: '20 Cedar Avenue', status: 'pending' }, relevanceScore: 88 },
];

describe('ListingList', () => {
  it('renders one card per API result in the supplied order', () => {
    render(<ListingList listings={sampleListings} currentPage={0} pageSize={6} />);
    expect(screen.getByText('10 Lake Street')).toBeTruthy();
    expect(screen.getByText('20 Cedar Avenue')).toBeTruthy();
    expect(screen.getByText('#01')).toBeTruthy();
    expect(screen.getByText('#02')).toBeTruthy();
    expect(document.querySelectorAll('.listing-card')).toHaveLength(2);
  });

  it('calculates ranks from the API page and page size', () => {
    render(<ListingList listings={sampleListings} currentPage={2} pageSize={5} />);
    expect(screen.getByText('#11')).toBeTruthy();
    expect(screen.getByText('#12')).toBeTruthy();
  });

  it('renders an empty list when the API page has no results', () => {
    const { container } = render(<ListingList listings={[]} currentPage={0} pageSize={6} />);
    expect(container.querySelectorAll('.listing-card')).toHaveLength(0);
  });
});
