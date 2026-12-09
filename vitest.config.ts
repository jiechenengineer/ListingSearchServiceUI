import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

/** Test runner configuration matching the Vite React application environment. */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    restoreMocks: true,
    clearMocks: true,
    setupFiles: ['./src/setupTests.ts'],
  },
});
