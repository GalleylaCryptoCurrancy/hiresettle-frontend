import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.tsx'],
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
    environmentMatchGlobs: ['src/**/*.test.tsx', 'src/**/*.test.ts'],
  },
});