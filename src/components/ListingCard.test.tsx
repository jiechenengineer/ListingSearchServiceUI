import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ListingCard from './ListingCard';
import type { ListingSearchResult } from '../types/listing';

const exampleResult: ListingSearchResult = {
  listing: {
    id: 'A-101', source: 'MLS_A', address: '50 Pine Avenue', city: 'Seattle', state: 'WA', zip: '98101',
    price: 825000, bedrooms: 3, bathrooms: 2.5, sqft: 1840, listedDate: '2026-12-01', status: 'active', description: 'Updated craftsman home',
  },
  relevanceScore: 91.25,
  budgetFitScore: 94,
  recencyScore: 86.2,
};

describe('ListingCard', () => {
  it('renders listing facts, formatted currency/date, and score breakdown', () => {
    render(<ListingCard result={exampleResult} rank={8} />);
    expect(screen.getByText('#08')).toBeTruthy();
    expect(screen.getByText('50 Pine Avenue')).toBeTruthy();
    expect(screen.getByText('$825,000')).toBeTruthy();
    expect(document.querySelector('.listed-date')?.textContent).toContain('Dec 1, 2026');
    expect(screen.getByText('91.25%')).toBeTruthy();
    expect(screen.getByText('94.0%')).toBeTruthy();
    expect(screen.getByText('86.2%')).toBeTruthy();
  });

  it('shows fallbacks for missing listing fields and scores', () => {
    render(<ListingCard result={{ listing: null, relevanceScore: null, budgetFitScore: null, recencyScore: null }} rank={1} />);
    expect(screen.getByText('Address unavailable')).toBeTruthy();
    expect(document.querySelector('.listed-date')?.textContent).toContain('Date unavailable');
    expect(screen.getByText('LIST PRICE').parentElement?.textContent).toContain('—');
    expect(document.querySelector('.score-block')?.textContent?.match(/—/g)).toHaveLength(3);
  });

  it('uses only supported status class names', () => {
    render(<ListingCard result={{ listing: { status: 'foreign-status' } }} rank={1} />);
    expect(screen.getByText('unknown').className).toContain('status-unknown');
  });
});
