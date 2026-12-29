import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vite';

/** Reads the current commit field, or an empty value outside a Git checkout. */
function gitValue(format) {
  try {
    return execFileSync('git', ['log', '-1', `--format=${format}`], {
      encoding: 'utf8',
    }).trim();
  } catch {
    return '';
  }
}

/** Supplies release metadata from the commit that produced the build. */
export default defineConfig({
  define: {
    'import.meta.env.VITE_RELEASE_COMMIT': JSON.stringify(
      gitValue('%H'),
    ),
    'import.meta.env.VITE_RELEASE_DATE': JSON.stringify(
      gitValue('%cI'),
    ),
  },
});
