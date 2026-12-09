import type { ReactNode } from 'react';
import type { SearchError } from '../types/listing';
import { AlertIcon, RefreshIcon } from './Icons';

type ErrorMessageProps = { error: SearchError; onRetry: () => void };

/** Render an error state and a retry control only for retryable requests. */
export default function ErrorMessage({ error, onRetry }: ErrorMessageProps): ReactNode {
  return (
    <div className="state-card error-card" role="alert">
      <div className="state-icon error-icon"><AlertIcon /></div>
      <div className="state-content"><h3>{error.title}</h3><p>{error.message}</p>{error.retryable && <button type="button" className="secondary-button" onClick={onRetry}>Try again <RefreshIcon /></button>}</div>
    </div>
  );
}
