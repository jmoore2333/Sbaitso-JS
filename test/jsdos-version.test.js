/**
 * js-dos version consistency (F08).
 *
 * The js-dos player (js-dos.js), its stylesheet (both in index.html, with
 * SRI) and the emulator files (Dos() pathPrefix) must all come from one
 * pinned release: JSDOS_VERSION in src/tts/jsdos-config.js. Bumping one
 * without the others would run a player and emulators from different
 * releases, or silently fall back to the unpinned v8.js-dos.com/latest.
 */

import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { JSDOS_VERSION, JSDOS_PATH_PREFIX } from '../src/tts/jsdos-config.js';
import { initTTS, shutdownTTS, __resetForTest } from '../src/tts/jsdos-tts.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

/** Every URL in index.html that points at js-dos */
const JSDOS_URLS = [...html.matchAll(/https?:\/\/[^\s"'<>]*js-dos[^\s"'<>]*/g)].map(([url]) => url);

/** The x.y.z of a js-dos@x.y.z package URL, or undefined */
function versionOf(url) {
  return url.match(/\/js-dos@(\d+\.\d+\.\d+)\//)?.[1];
}

/** The js-dos URL in index.html that ends with the given file name */
function pinnedUrl(fileName) {
  const matches = JSDOS_URLS.filter((url) => url.endsWith(`/${fileName}`));
  assert.equal(matches.length, 1, `expected one ${fileName} URL in index.html, found ${matches.length}`);
  return matches[0];
}

describe('js-dos version pin', () => {
  it('JSDOS_VERSION is an exact release', () => {
    assert.match(JSDOS_VERSION, /^\d+\.\d+\.\d+$/);
  });

  it('index.html loads js-dos.js and js-dos.css from JSDOS_VERSION', () => {
    assert.equal(versionOf(pinnedUrl('js-dos.js')), JSDOS_VERSION);
    assert.equal(versionOf(pinnedUrl('js-dos.css')), JSDOS_VERSION);
  });

  it('index.html has no js-dos URL from any other version', () => {
    assert.ok(JSDOS_URLS.length >= 2);
    for (const url of JSDOS_URLS) {
      assert.equal(versionOf(url), JSDOS_VERSION, `${url} is not pinned to js-dos@${JSDOS_VERSION}`);
    }
  });

  it('the emulators pathPrefix uses the same version, next to the pinned player', () => {
    assert.equal(versionOf(JSDOS_PATH_PREFIX), JSDOS_VERSION);
    assert.equal(JSDOS_PATH_PREFIX, new URL('emulators/', pinnedUrl('js-dos.js')).href);
  });
});

describe('Dos() options', () => {
  const saved = { Dos: globalThis.Dos, document: globalThis.document };

  after(() => {
    __resetForTest();
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
  });

  it('boots the emulator with the pinned pathPrefix', async () => {
    const calls = [];
    const ci = { sendKeyEvent() {}, exit: async () => {} };
    globalThis.document = {
      hidden: false,
      body: { appendChild() {} },
      createElement: () => ({ style: {}, remove() {} }),
      addEventListener() {},
      removeEventListener() {},
    };
    globalThis.Dos = (element, options) => {
      calls.push(options);
      queueMicrotask(() => options.onEvent('ci-ready', ci));
      return { stop() {} };
    };

    const quiet = console.log;
    console.log = () => {};
    try {
      __resetForTest();
      const booted = initTTS();
      // Dos() was called and the boot is waiting for SPKLOOP; stop it there
      await new Promise((resolve) => setImmediate(resolve));
      await shutdownTTS();
      assert.equal(await booted, false);
    } finally {
      console.log = quiet;
    }

    assert.equal(calls.length, 1);
    assert.equal(calls[0].pathPrefix, JSDOS_PATH_PREFIX);
    assert.equal(versionOf(calls[0].pathPrefix), JSDOS_VERSION);
  });
});
