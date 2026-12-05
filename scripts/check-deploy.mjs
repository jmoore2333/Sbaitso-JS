#!/usr/bin/env node
/**
 * Deploy guard: checks a build output directory before `wrangler deploy`.
 *
 *   node scripts/check-deploy.mjs dist
 *
 * The check fails unless all of these hold:
 * - Every file Wrangler would upload is on the allowlist: index.html,
 *   assets/*.js, assets/*.css, fonts/PerfectDOSVGA437.ttf and
 *   dos/sbaitso-v2.jsdos. The _headers and .assetsignore files are allowed
 *   too: Wrangler reads them as configuration and never uploads them.
 * - index.html, an assets/*.js file, the font, the bundle and _headers exist.
 * - _headers stays within Cloudflare's limits (100 rules, 2,000 characters a
 *   line) and no header set in the /* rule is set again by another rule
 *   (Cloudflare would join the two values with a comma).
 * - The JS-DOS bundle is over 100 KB and is a ZIP that JS-DOS v8 can load:
 *   '.jsdos/' is the first entry, every entry is stored without compression,
 *   the entries are exactly the ones dos-bundle/build-bundle.sh writes, every
 *   CRC-32 matches, and .jsdos/dosbox.conf has LF line endings.
 * - The bundle's SPKLOOP.COM and dosbox.conf match dos-bundle/custom/, so a
 *   bundle built before a bridge change is never deployed.
 *
 * Files matched by dist/.assetsignore (Vite copies it there from public/) are
 * not uploaded by Wrangler, so they are reported as skipped, not as errors.
 * A normal build needs this: Vite copies public/dos/.gitkeep, and any Finder
 * .DS_Store files, into dist/. Without a matching rule they fail like any
 * other unexpected file. The guard reads the gitignore subset this project
 * uses (comments, '*', '?', '**', leading and trailing '/'), matching
 * case-insensitively as Wrangler does. Other syntax is an error, so the guard
 * never assumes a file is skipped when Wrangler might upload it, or uploaded
 * when Wrangler would skip it: '!' negation, '[...]' classes, '\' escapes,
 * and two uses of '**' that Wrangler reads differently: two '**' segments in
 * a row, and a pattern whose last segment is '**' followed by a '/'.
 *
 * Exit codes: 0 = OK, 1 = check failed, 2 = usage error.
 * No dependencies: Node.js built-ins only (zlib.crc32 needs Node 22.2+).
 */

import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';

/** Path of the JS-DOS bundle inside the build output. */
export const BUNDLE_PATH = 'dos/sbaitso-v2.jsdos';

/** The bundle must be larger than this. SBTALKER.EXE alone is ~174 KB. */
export const MIN_BUNDLE_BYTES = 100 * 1024;

/** The entries dos-bundle/build-bundle.sh (and .ps1) write, in order. */
export const BUNDLE_ENTRIES = Object.freeze([
  '.jsdos/',
  '.jsdos/dosbox.conf',
  'SBTALKER.EXE',
  'BLASTER.DRV',
  'SPKLOOP.COM',
]);

/** Tracked bundle inputs that the deployed bundle must contain unchanged. */
export const DEFAULT_SOURCE_DIR = fileURLToPath(new URL('../dos-bundle/custom/', import.meta.url));

/** Files that may be uploaded as static assets. */
const ALLOWLIST = [
  /^index\.html$/,
  /^assets\/[^/]+\.(?:js|css)$/,
  /^fonts\/PerfectDOSVGA437\.ttf$/,
  /^dos\/sbaitso-v2\.jsdos$/,
];
const ALLOWLIST_TEXT = 'index.html, assets/*.js, assets/*.css, fonts/PerfectDOSVGA437.ttf and ' +
  BUNDLE_PATH;

/** Root files Wrangler reads as configuration instead of uploading. */
const CONFIG_FILES = ['_headers', '.assetsignore'];

/** Assets every deploy needs, with what to do when one is missing. */
const REQUIRED_ASSETS = {
  'index.html': 'run npm run build',
  'fonts/PerfectDOSVGA437.ttf': 'restore public/fonts/PerfectDOSVGA437.ttf and run npm run build',
  [BUNDLE_PATH]: 'build it with npm run bundle (needs SBTALKER.EXE and BLASTER.DRV in ' +
    'dos-bundle/creative-labs/), then run npm run build',
};

/** Cloudflare's documented _headers limits. */
const MAX_HEADER_RULES = 100;
const MAX_HEADER_LINE = 2000;

const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_END = 0x06054b50;

/**
 * @typedef {object} ZipEntry
 * @property {string} name - Entry name ('/' marks a directory)
 * @property {number} flags - General purpose bit flags
 * @property {number} method - Compression method in the central directory
 * @property {number} localMethod - Compression method in the local header
 * @property {number} crc - CRC-32 of the uncompressed data
 * @property {number} compressedSize - Stored size in bytes
 * @property {number} size - Uncompressed size in bytes
 * @property {number} localOffset - Offset of the local file header
 * @property {number} dataOffset - Offset of the entry data
 */

/**
 * @typedef {object} CheckResult
 * @property {string} root - Absolute path of the checked directory
 * @property {string[]} errors - Problems found; empty when the check passes
 * @property {string[]} uploaded - Files Wrangler would upload as assets
 * @property {string[]} config - Configuration files Wrangler reads
 * @property {string[]} skipped - Files excluded by .assetsignore
 */

/**
 * Check a build output directory before deploying it.
 * @param {string} distDir - Build output directory
 * @param {{ sourceDir?: string | null }} [options] - sourceDir holds the
 *   tracked SPKLOOP.COM and dosbox.conf (null skips the freshness check)
 * @returns {CheckResult}
 */
export function checkDeploy(distDir, options = {}) {
  const root = resolve(distDir);
  /** @type {CheckResult} */
  const result = { root, errors: [], uploaded: [], config: [], skipped: [] };
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    result.errors.push(`${root} is not a directory: run npm run build first`);
    return result;
  }

  const { files, problems } = listFiles(root);
  result.errors.push(...problems);

  let ignores = () => false;
  if (files.includes('.assetsignore')) {
    const compiled = compileAssetsIgnore(readFileSync(join(root, '.assetsignore'), 'utf8'));
    result.errors.push(...compiled.errors);
    // On a syntax error nothing counts as skipped, which can only add errors.
    if (compiled.errors.length === 0) ignores = compiled.ignores;
  }

  for (const file of files) {
    if (CONFIG_FILES.includes(file)) {
      result.config.push(file);
    } else if (file === '_redirects') {
      result.errors.push('unexpected _redirects: Wrangler would apply it as redirect rules');
    } else if (ignores(file)) {
      result.skipped.push(file);
    } else {
      result.uploaded.push(file);
    }
  }

  const unexpected = result.uploaded.filter((file) => !ALLOWLIST.some((re) => re.test(file)));
  for (const file of unexpected) {
    result.errors.push(`unexpected file would be uploaded: ${file}`);
  }
  if (unexpected.length > 0) {
    result.errors.push(`only ${ALLOWLIST_TEXT} may be uploaded. Remove the files above ` +
      'from public/ (Vite copies all of it into dist/) or exclude them in public/.assetsignore');
  }

  for (const [file, fix] of Object.entries(REQUIRED_ASSETS)) {
    if (result.uploaded.includes(file)) continue;
    result.errors.push(result.skipped.includes(file)
      ? `${file} matches .assetsignore, so Wrangler would not upload it`
      : `${file} is missing: ${fix}`);
  }
  if (!result.uploaded.some((file) => /^assets\/[^/]+\.js$/.test(file))) {
    result.errors.push('no assets/*.js file would be uploaded: run npm run build');
  }

  if (result.config.includes('_headers')) {
    result.errors.push(...checkHeadersFile(readFileSync(join(root, '_headers'), 'utf8')));
  } else {
    result.errors.push('_headers is missing: keep public/_headers and run npm run build');
  }

  if (result.uploaded.includes(BUNDLE_PATH)) {
    result.errors.push(...checkBundle(readFileSync(join(root, BUNDLE_PATH)), options));
  }
  return result;
}

/**
 * List the files under a directory as sorted POSIX paths relative to it.
 * Anything that is not a regular file or directory is reported instead.
 * @param {string} root - Directory to walk
 * @returns {{ files: string[], problems: string[] }}
 */
function listFiles(root) {
  const files = [];
  const problems = [];
  const visit = (dir, prefix) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = prefix + entry.name;
      if (entry.isDirectory()) {
        visit(join(dir, entry.name), `${path}/`);
      } else if (entry.isFile()) {
        files.push(path);
      } else {
        problems.push(`${path} is not a regular file (symlinks are not allowed)`);
      }
    }
  };
  visit(root, '');
  return { files: files.sort(), problems };
}

/**
 * Compile .assetsignore text (gitignore syntax) into a matcher.
 * Supports the subset described at the top of this file; anything else is
 * reported in `errors`.
 * @param {string} text - Contents of .assetsignore
 * @returns {{ ignores: (path: string) => boolean, errors: string[] }}
 */
export function compileAssetsIgnore(text) {
  const rules = [];
  const errors = [];
  text.replace(/^﻿/, '').split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.replace(/\s+$/, '');
    if (line === '' || line.startsWith('#')) return;
    const unsupported = (why) => errors.push(
      `.assetsignore line ${index + 1} ("${line}"): ${why}, which check-deploy cannot evaluate`);
    if (line.includes('\0')) return unsupported('null character');
    if (/^\s/.test(line)) return unsupported('leading whitespace');
    if (line.startsWith('!')) return unsupported('negation');
    if (/[[\]\\]/.test(line)) return unsupported('character class or escape');

    let body = line;
    const rooted = body.startsWith('/');
    if (rooted) body = body.slice(1);
    const dirOnly = body.endsWith('/');
    if (dirOnly) body = body.slice(0, -1);
    const segments = body.split('/');
    if (segments.some((segment) => segment === '')) return unsupported('empty path segment');
    if (segments.some((segment) => segment !== '**' && segment.includes('**'))) {
      return unsupported('"**" inside a name');
    }
    // Wrangler's matcher (the ignore package) reads these two forms differently:
    // it needs at least one directory for "**/**/", and "dos/**/" skips the
    // files under dos/ as well as its subdirectories.
    if (segments.some((segment, i) => segment === '**' && segments[i + 1] === '**')) {
      return unsupported('"**" twice in a row');
    }
    if (dirOnly && segments.at(-1) === '**') return unsupported('"**/" at the end');

    // A pattern with no inner slash matches a name at any depth.
    const anchored = rooted || segments.length > 1;
    let source = anchored ? '' : '(?:[^/]+/)*';
    segments.forEach((segment, i) => {
      const last = i === segments.length - 1;
      if (segment === '**') {
        source += last ? '.*' : '(?:[^/]+/)*';
        return;
      }
      source += segment
        .replace(/[.+^${}()|]/g, '\\$&')
        .replace(/\*/g, '[^/]*')
        .replace(/\?/g, '[^/]');
      if (!last) source += '/';
    });
    rules.push({ regex: new RegExp(`^${source}$`, 'i'), dirOnly });
  });

  /**
   * True when Wrangler would skip the file: a rule matches the file itself
   * or one of its parent directories.
   * @param {string} path - POSIX path relative to the assets directory
   * @returns {boolean}
   */
  const ignores = (path) => {
    const parts = path.split('/');
    for (let depth = 1; depth <= parts.length; depth += 1) {
      const candidate = parts.slice(0, depth).join('/');
      const isDir = depth < parts.length;
      if (rules.some((rule) => (isDir || !rule.dirOnly) && rule.regex.test(candidate))) {
        return true;
      }
    }
    return false;
  };
  return { ignores, errors };
}

/**
 * Check _headers against Cloudflare's limits, and make sure no header set
 * for every path (/*) is set again by a narrower rule.
 * @param {string} text - Contents of _headers
 * @returns {string[]} Problems found
 */
export function checkHeadersFile(text) {
  const errors = [];
  const rules = [];
  text.split(/\r?\n/).forEach((line, index) => {
    if (line.length > MAX_HEADER_LINE) {
      errors.push(`_headers line ${index + 1} has ${line.length} characters ` +
        `(Cloudflare's limit is ${MAX_HEADER_LINE})`);
    }
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) return;
    if (!/^\s/.test(line)) {
      rules.push({ pattern: trimmed, headers: [] });
    } else if (rules.length > 0 && !trimmed.startsWith('!')) {
      const colon = trimmed.indexOf(':');
      if (colon > 0) rules.at(-1).headers.push(trimmed.slice(0, colon).trim().toLowerCase());
    }
  });
  if (rules.length === 0) errors.push('_headers has no rules');
  if (rules.length > MAX_HEADER_RULES) {
    errors.push(`_headers has ${rules.length} rules (Cloudflare's limit is ${MAX_HEADER_RULES})`);
  }
  const everyPath = new Set(rules.filter((rule) => rule.pattern === '/*')
    .flatMap((rule) => rule.headers));
  for (const rule of rules) {
    if (rule.pattern === '/*') continue;
    for (const header of rule.headers.filter((name) => everyPath.has(name))) {
      errors.push(`_headers sets ${header} for both /* and ${rule.pattern}: ` +
        'Cloudflare would join the two values with a comma');
    }
  }
  return errors;
}

/**
 * Read the entries of a ZIP archive from its central directory.
 * @param {Buffer} buf - Archive bytes
 * @returns {ZipEntry[]}
 * @throws {Error} When the archive structure is invalid
 */
export function readZipEntries(buf) {
  const end = findEndOfCentralDirectory(buf);
  if (end < 0) throw new Error('no end-of-central-directory record');
  if (buf.readUInt16LE(end + 4) !== 0 || buf.readUInt16LE(end + 6) !== 0 ||
      buf.readUInt16LE(end + 8) !== buf.readUInt16LE(end + 10)) {
    throw new Error('multi-disk archives are not supported');
  }
  const count = buf.readUInt16LE(end + 10);
  const cdSize = buf.readUInt32LE(end + 12);
  const cdOffset = buf.readUInt32LE(end + 16);
  if (count === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    throw new Error('ZIP64 archives are not supported');
  }
  if (cdOffset + cdSize > end) throw new Error('central directory is out of bounds');

  const entries = [];
  let pos = cdOffset;
  for (let i = 0; i < count; i += 1) {
    if (pos + 46 > end || buf.readUInt32LE(pos) !== SIG_CENTRAL) {
      throw new Error(`central directory entry ${i + 1} is corrupt`);
    }
    const flags = buf.readUInt16LE(pos + 8);
    const nameLength = buf.readUInt16LE(pos + 28);
    const next = pos + 46 + nameLength + buf.readUInt16LE(pos + 30) + buf.readUInt16LE(pos + 32);
    if (next > end) throw new Error(`central directory entry ${i + 1} is corrupt`);
    const nameBytes = buf.subarray(pos + 46, pos + 46 + nameLength);
    const name = nameBytes.toString(flags & 0x800 ? 'utf8' : 'latin1');
    const localOffset = buf.readUInt32LE(pos + 42);
    if (localOffset + 30 > cdOffset || buf.readUInt32LE(localOffset) !== SIG_LOCAL) {
      throw new Error(`local header of ${name} is missing`);
    }
    const localNameLength = buf.readUInt16LE(localOffset + 26);
    const localName = buf.subarray(localOffset + 30, localOffset + 30 + localNameLength);
    if (!localName.equals(nameBytes)) {
      throw new Error(`local header of ${name} names a different file`);
    }
    entries.push({
      name,
      flags,
      method: buf.readUInt16LE(pos + 10),
      localMethod: buf.readUInt16LE(localOffset + 8),
      crc: buf.readUInt32LE(pos + 16),
      compressedSize: buf.readUInt32LE(pos + 20),
      size: buf.readUInt32LE(pos + 24),
      localOffset,
      dataOffset: localOffset + 30 + localNameLength + buf.readUInt16LE(localOffset + 28),
    });
    pos = next;
  }
  return entries;
}

/**
 * Find the end-of-central-directory record, allowing for an archive comment.
 * @param {Buffer} buf - Archive bytes
 * @returns {number} Offset of the record, or -1
 */
function findEndOfCentralDirectory(buf) {
  const lowest = Math.max(0, buf.length - 22 - 0xffff);
  for (let pos = buf.length - 22; pos >= lowest; pos -= 1) {
    if (buf.readUInt32LE(pos) === SIG_END && pos + 22 + buf.readUInt16LE(pos + 20) === buf.length) {
      return pos;
    }
  }
  return -1;
}

/**
 * Validate the JS-DOS bundle.
 * @param {Buffer} buf - Bundle bytes
 * @param {{ sourceDir?: string | null }} [options] - See checkDeploy()
 * @returns {string[]} Problems found
 */
export function checkBundle(buf, { sourceDir = DEFAULT_SOURCE_DIR } = {}) {
  const errors = [];
  const fail = (message) => errors.push(`${BUNDLE_PATH}: ${message}`);
  if (buf.length <= MIN_BUNDLE_BYTES) {
    fail(`only ${buf.length} bytes; a real bundle is over 100 KB. Rebuild it with npm run bundle`);
  }

  let entries;
  try {
    entries = readZipEntries(buf);
  } catch (err) {
    fail(`not a valid ZIP archive (${err.message})`);
    return errors;
  }

  const names = entries.map((entry) => entry.name);
  if (names[0] !== BUNDLE_ENTRIES[0]) {
    fail(`first entry is ${names[0] === undefined ? 'missing' : `"${names[0]}"`}; ` +
      'JS-DOS v8 needs ".jsdos/" first. Rebuild it with npm run bundle');
  } else if (entries[0].localOffset !== 0) {
    fail('".jsdos/" is listed first but is not stored first. Rebuild it with npm run bundle');
  }
  const duplicates = names.filter((name, i) => names.indexOf(name) !== i);
  const missing = BUNDLE_ENTRIES.filter((name) => !names.includes(name));
  const extra = names.filter((name) => !BUNDLE_ENTRIES.includes(name));
  if (duplicates.length > 0) fail(`duplicate entries: ${[...new Set(duplicates)].join(', ')}`);
  if (missing.length > 0) fail(`missing entries: ${missing.join(', ')}`);
  if (extra.length > 0) fail(`unexpected entries: ${extra.join(', ')}`);

  /** @type {Map<string, Buffer>} */
  const contents = new Map();
  for (const entry of entries) {
    if (entry.flags & 0x1) {
      fail(`${entry.name} is encrypted`);
    } else if (entry.method !== 0 || entry.localMethod !== 0) {
      fail(`${entry.name} is compressed (method ${entry.method || entry.localMethod}); ` +
        'JS-DOS v8 needs every entry stored (zip -0)');
    } else if (entry.compressedSize !== entry.size ||
        entry.dataOffset + entry.size > buf.length) {
      fail(`${entry.name} has inconsistent sizes`);
    } else {
      const data = buf.subarray(entry.dataOffset, entry.dataOffset + entry.size);
      if (crc32(data) !== entry.crc) fail(`${entry.name} fails its CRC-32 check`);
      if (entry.name.endsWith('/') && entry.size !== 0) fail(`directory ${entry.name} has data`);
      if (!entry.name.endsWith('/') && entry.size === 0) fail(`${entry.name} is empty`);
      contents.set(entry.name, data);
    }
  }

  const conf = contents.get('.jsdos/dosbox.conf');
  if (conf?.includes(0x0d)) {
    fail('.jsdos/dosbox.conf has CRLF line endings; JS-DOS v8 needs LF. ' +
      'Rebuild it with npm run bundle');
  }

  if (sourceDir) {
    const sources = [
      ['SPKLOOP.COM', 'SPKLOOP.COM', (bytes) => bytes],
      ['.jsdos/dosbox.conf', 'dosbox.conf', normalizeConf],
    ];
    for (const [entryName, fileName, normalize] of sources) {
      const data = contents.get(entryName);
      if (!data) continue;
      const sourcePath = join(sourceDir, fileName);
      if (!existsSync(sourcePath)) {
        fail(`cannot check that ${entryName} is current: ${displayPath(sourcePath)} not found`);
      } else if (!normalize(readFileSync(sourcePath)).equals(normalize(data))) {
        fail(`stale bundle: ${entryName} differs from ${displayPath(sourcePath)}. ` +
          'Run npm run bundle, then npm run build');
      }
    }
  }
  return errors;
}

/**
 * Normalize dosbox.conf the way the bundle scripts do (CRLF to LF), ignoring
 * how many newlines end the file.
 * @param {Buffer} bytes - File contents
 * @returns {Buffer}
 */
function normalizeConf(bytes) {
  return Buffer.from(bytes.toString('latin1').replace(/\r\n/g, '\n').replace(/\n*$/, '\n'),
    'latin1');
}

/**
 * Show a path relative to the working directory when it is inside it.
 * @param {string} path - Absolute path
 * @returns {string}
 */
function displayPath(path) {
  const rel = relative(process.cwd(), path);
  return rel && !rel.startsWith('..') ? rel.split(sep).join('/') : path;
}

/**
 * Command-line entry point.
 * @param {string[]} args - Arguments after the script path
 * @returns {number} Exit code
 */
function main(args) {
  const usage = 'Usage: node scripts/check-deploy.mjs <dist-dir>';
  if (args.length === 1 && (args[0] === '-h' || args[0] === '--help')) {
    console.log(usage);
    return 0;
  }
  if (args.length !== 1 || args[0].startsWith('-')) {
    console.error(usage);
    return 2;
  }

  const result = checkDeploy(args[0]);
  if (result.errors.length > 0) {
    console.error(`check-deploy: FAILED for ${result.root}`);
    for (const error of result.errors) console.error(`  - ${error}`);
    return 1;
  }
  console.log(`check-deploy: OK for ${result.root}`);
  console.log(`  upload (${result.uploaded.length}): ${result.uploaded.join(', ')}`);
  console.log(`  config: ${result.config.join(', ')}`);
  if (result.skipped.length > 0) {
    console.log(`  skipped by .assetsignore: ${result.skipped.join(', ')}`);
  }
  return 0;
}

/**
 * True when this file is run directly rather than imported.
 * @returns {boolean}
 */
function isMain() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  process.exitCode = main(process.argv.slice(2));
}
