import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ErrorMessage from './ErrorMessage';

describe('ErrorMessage', () => {
  it('shows a clear title and message for a retryable error', () => {
    const onRetry = vi.fn();
    render(<ErrorMessage error={{ title: 'Search request failed', message: 'The service timed out.', retryable: true }} onRetry={onRetry} />);
    expect(screen.getByRole('alert').textContent).toContain('Search request failed');
    expect(screen.getByText('The service timed out.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('does not show retry for a non-retryable validation error', () => {
    render(<ErrorMessage error={{ title: 'Check your search criteria', message: 'Minimum price is invalid.', retryable: false }} onRetry={vi.fn()} />);
    expect(screen.getByRole('alert').textContent).toContain('Minimum price is invalid.');
    expect(screen.queryByRole('button', { name: /Try again/ })).toBeNull();
  });
});
