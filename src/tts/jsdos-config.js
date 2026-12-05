/**
 * JS-DOS runtime configuration
 *
 * Kept free of DOM access so it can be imported (and tested) in Node.
 *
 * @module tts/jsdos-config
 */

/* global __SBAITSO_BUNDLE_VERSION__ */

/**
 * Pinned js-dos release. Must match the js-dos.js/js-dos.css tags in
 * index.html, which load the same version from jsDelivr with SRI.
 * @type {string}
 */
export const JSDOS_VERSION = '8.5.4';

/**
 * Where js-dos loads its emulator files (emulators.js, wdosbox.js/.wasm).
 * Without this, js-dos falls back to the unpinned v8.js-dos.com/latest/.
 * @type {string}
 */
export const JSDOS_PATH_PREFIX = `https://cdn.jsdelivr.net/npm/js-dos@${JSDOS_VERSION}/dist/emulators/`;

/**
 * Content hash of public/dos/sbaitso-v2.jsdos (first 8 hex chars of its
 * SHA-256), injected by vite.config.js at build time. 'dev' when the bundle
 * was missing at build time or when running outside Vite (e.g. Node tests).
 * @type {string}
 */
export const BUNDLE_VERSION =
  typeof __SBAITSO_BUNDLE_VERSION__ === 'string' && __SBAITSO_BUNDLE_VERSION__
    ? __SBAITSO_BUNDLE_VERSION__
    : 'dev';

/**
 * Bundle URL passed to Dos(). js-dos caches bundles in OPFS keyed by URL,
 * so the version query makes returning visitors fetch a rebuilt bundle
 * instead of running a stale cached copy forever.
 * @type {string}
 */
export const BUNDLE_URL = '/dos/sbaitso-v2.jsdos?v=' + encodeURIComponent(BUNDLE_VERSION);

export default { JSDOS_VERSION, JSDOS_PATH_PREFIX, BUNDLE_VERSION, BUNDLE_URL };
