import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

/** Unmount rendered components after each test to isolate DOM assertions. */
afterEach(() => cleanup());
