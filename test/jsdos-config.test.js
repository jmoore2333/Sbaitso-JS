/**
 * Unit tests for the js-dos pin and bundle cache-busting
 * (src/tts/jsdos-config.js and the define in vite.config.js).
 */

import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  JSDOS_VERSION,
  JSDOS_PATH_PREFIX,
  BUNDLE_VERSION,
  BUNDLE_URL,
} from '../src/tts/jsdos-config.js';

const BUNDLE_FILE = fileURLToPath(new URL('../public/dos/sbaitso-v2.jsdos', import.meta.url));

describe('jsdos-config', () => {
  it('pins js-dos 8.5.4 emulators on jsDelivr', () => {
    assert.equal(JSDOS_VERSION, '8.5.4');
    assert.equal(JSDOS_PATH_PREFIX, 'https://cdn.jsdelivr.net/npm/js-dos@8.5.4/dist/emulators/');
  });

  it("falls back to 'dev' outside a Vite build", () => {
    assert.equal(BUNDLE_VERSION, 'dev');
    assert.equal(BUNDLE_URL, '/dos/sbaitso-v2.jsdos?v=dev');
  });

  it('puts the injected bundle version in the bundle URL', async () => {
    globalThis.__SBAITSO_BUNDLE_VERSION__ = '1a2b3c4d';
    try {
      // A query string gives a fresh module instance that sees the global
      const fresh = await import('../src/tts/jsdos-config.js?injected');
      assert.equal(fresh.BUNDLE_VERSION, '1a2b3c4d');
      assert.equal(fresh.BUNDLE_URL, '/dos/sbaitso-v2.jsdos?v=1a2b3c4d');
    } finally {
      delete globalThis.__SBAITSO_BUNDLE_VERSION__;
    }
  });
});

describe('vite.config bundle version', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sbaitso-bundle-'));
  after(() => rmSync(dir, { recursive: true, force: true }));

  it('hashes a bundle to 8 hex characters of its SHA-256', async () => {
    const { bundleVersion } = await import('../vite.config.js');
    const file = join(dir, 'fake.jsdos');
    writeFileSync(file, 'not really a zip');
    const expected = createHash('sha256').update('not really a zip').digest('hex').slice(0, 8);
    assert.equal(bundleVersion(file), expected);
    assert.match(expected, /^[0-9a-f]{8}$/);
    writeFileSync(file, 'rebuilt bundle');
    assert.notEqual(bundleVersion(file), expected);
  });

  it("returns 'dev' when the bundle is missing (CI without proprietary files)", async () => {
    const { bundleVersion } = await import('../vite.config.js');
    assert.equal(bundleVersion(join(dir, 'missing.jsdos')), 'dev');
  });

  it('defines __SBAITSO_BUNDLE_VERSION__ from public/dos/sbaitso-v2.jsdos', async () => {
    const config = (await import('../vite.config.js')).default;
    const expected = existsSync(BUNDLE_FILE)
      ? createHash('sha256').update(readFileSync(BUNDLE_FILE)).digest('hex').slice(0, 8)
      : 'dev';
    assert.equal(config.define.__SBAITSO_BUNDLE_VERSION__, JSON.stringify(expected));
  });
});
