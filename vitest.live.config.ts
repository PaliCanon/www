import { defineConfig } from 'vitest/config';

// The live check (task 021): reads the five production hosts. Not part of npm test, test:dist or CI:
// .github/workflows/seo-live.yml runs it weekly and by hand. Serial: one request at a time per host.
export default defineConfig({
  test: {
    include: ['test/live/**/*.test.ts'],
    testTimeout: 120_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
