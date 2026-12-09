import type { ReactNode } from 'react';
import { formatNumber } from '../utils/formatters';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

type PaginationProps = {
  currentPage: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
  loading: boolean;
  onPageChange: (page: number) => void;
};

/** Render result range and navigation controls for the API's current page. */
export default function Pagination({ currentPage, pageSize, totalElements, totalPages, hasPrevious, hasNext, loading, onPageChange }: PaginationProps): ReactNode {
  const startItem = totalElements === 0 ? 0 : currentPage * pageSize + 1;
  const endItem = Math.min((currentPage + 1) * pageSize, totalElements);
  return (
    <div className="pagination-bar">
      <span className="pagination-summary">Showing <strong>{formatNumber(startItem)}–{formatNumber(endItem)}</strong> of <strong>{formatNumber(totalElements)}</strong></span>
      <div className="pagination-controls">
        <button type="button" className="page-button page-arrow" onClick={() => onPageChange(currentPage - 1)} disabled={!hasPrevious || loading} aria-label="Previous page"><ChevronLeftIcon /></button>
        <span className="page-count">Page <strong>{currentPage + 1}</strong> of <strong>{Math.max(totalPages, 1)}</strong></span>
        <button type="button" className="page-button page-arrow" onClick={() => onPageChange(currentPage + 1)} disabled={!hasNext || loading} aria-label="Next page"><ChevronRightIcon /></button>
      </div>
    </div>
  );
}
