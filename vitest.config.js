import { defineConfig } from 'vitest/config';

/** Runs Vitest with four workers while keeping Docker checks within a fixed limit. */
export default defineConfig({
  test: {
    maxWorkers: 4,
  },
});
