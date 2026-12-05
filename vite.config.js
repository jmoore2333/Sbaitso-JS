import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const BUNDLE_PATH = fileURLToPath(new URL('./public/dos/sbaitso-v2.jsdos', import.meta.url));

/**
 * Short content hash of the JS-DOS bundle, exposed to the app as
 * __SBAITSO_BUNDLE_VERSION__ (see src/tts/jsdos-config.js). js-dos caches
 * bundles in OPFS keyed by URL, so the hash goes into the bundle URL's query
 * string to make browsers pick up a rebuilt bundle.
 *
 * Computed once when the config loads: restart the dev server after
 * `npm run bundle`. Falls back to 'dev' when the bundle is missing (it is
 * gitignored, so CI builds run without it).
 *
 * @param {string} [path=BUNDLE_PATH] - Bundle to hash
 * @returns {string} 8 hex characters, or 'dev'
 */
export function bundleVersion(path = BUNDLE_PATH) {
  try {
    return createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 8);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn(`[vite.config] Cannot hash ${path}: ${error.message}`);
    }
    return 'dev';
  }
}

export default defineConfig({
  define: {
    __SBAITSO_BUNDLE_VERSION__: JSON.stringify(bundleVersion()),
  },
  build: {
    outDir: 'dist',
    target: 'esnext',
  },
  server: {
    port: 8787,
  },
});
