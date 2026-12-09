import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Pagination from './Pagination';

describe('Pagination', () => {
  it('shows the API page range and invokes previous/next callbacks', () => {
    const onPageChange = vi.fn();
    render(<Pagination currentPage={1} pageSize={6} totalElements={14} totalPages={3} hasPrevious hasNext loading={false} onPageChange={onPageChange} />);
    expect(document.querySelector('.pagination-summary')?.textContent).toContain('7–12');
    expect(document.querySelector('.page-count')?.textContent).toBe('Page 2 of 3');
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange.mock.calls).toEqual([[0], [2]]);
  });

  it('disables unavailable directions and all navigation while loading', () => {
    const onPageChange = vi.fn();
    const { rerender } = render(<Pagination currentPage={0} pageSize={6} totalElements={4} totalPages={1} hasPrevious={false} hasNext={false} loading={false} onPageChange={onPageChange} />);
    expect((screen.getByRole('button', { name: 'Previous page' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Next page' }) as HTMLButtonElement).disabled).toBe(true);
    rerender(<Pagination currentPage={0} pageSize={6} totalElements={10} totalPages={2} hasPrevious={false} hasNext loading onPageChange={onPageChange} />);
    expect((screen.getByRole('button', { name: 'Next page' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
