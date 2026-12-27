import '@testing-library/jest-dom/vitest';
import { beforeEach, vi } from 'vitest';

// Keep component tests deterministic even when root .env points to a live backend.
beforeEach(() => {
  vi.stubEnv('VITE_API_URL', '/api');
});
