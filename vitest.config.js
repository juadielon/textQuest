import { defineConfig } from 'vitest/config';

/** Runs Vitest serially so Docker checks are stable under shared load. */
export default defineConfig({
  test: {
    maxWorkers: 1,
  },
});
