import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vite';

/** Reads one Git commit field, or an empty value when metadata is unavailable. */
function gitValue(format, cwd) {
  try {
    return execFileSync('git', ['log', '-1', `--format=${format}`], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

/** Creates Vite configuration for the selected mode and available release metadata. */
export function createViteConfig(
  environment = process.env,
  cwd = process.cwd(),
  mode = 'production',
) {
  return defineConfig({
    base: './',
    define: {
      'import.meta.env.VITE_RELEASE_COMMIT': JSON.stringify(
        environment.VITE_RELEASE_COMMIT?.trim()
        || gitValue('%H', cwd)
        || 'unknown',
      ),
      'import.meta.env.VITE_RELEASE_DATE': JSON.stringify(
        environment.VITE_RELEASE_DATE?.trim()
        || gitValue('%cI', cwd)
        || 'unknown',
      ),
      'import.meta.env.VITE_SOLUTION_MODE': JSON.stringify(
        mode === 'solution' ? '1' : environment.VITE_SOLUTION_MODE?.trim() || '',
      ),
    },
  });
}

export default defineConfig(({ mode }) => createViteConfig(
  process.env,
  process.cwd(),
  mode,
));
