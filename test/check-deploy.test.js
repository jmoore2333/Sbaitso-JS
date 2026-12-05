/**
 * Tests for scripts/check-deploy.mjs, the deploy guard.
 *
 * Fixtures are synthetic: a temporary dist/ and a JS-DOS bundle written by
 * the small STORE ZIP writer below. The Creative Labs binaries are never
 * needed; placeholder bytes stand in for SBTALKER.EXE and BLASTER.DRV.
 */

import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';

import {
  BUNDLE_ENTRIES,
  BUNDLE_PATH,
  checkBundle,
  checkDeploy,
  checkHeadersFile,
  compileAssetsIgnore,
  readZipEntries,
} from '../scripts/check-deploy.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SCRIPT = join(ROOT, 'scripts', 'check-deploy.mjs');
const SOURCE_DIR = join(ROOT, 'dos-bundle', 'custom');
const HEADERS = readFileSync(join(ROOT, 'public', '_headers'), 'utf8');
const ASSETS_IGNORE = readFileSync(join(ROOT, 'public', '.assetsignore'), 'utf8');
const SPKLOOP = readFileSync(join(SOURCE_DIR, 'SPKLOOP.COM'));
// build-bundle.sh converts dosbox.conf to LF before zipping it.
const CONF = Buffer.from(
  readFileSync(join(SOURCE_DIR, 'dosbox.conf'), 'latin1').replace(/\r\n/g, '\n'), 'latin1');

const TMP = mkdtempSync(join(tmpdir(), 'check-deploy-test-'));
after(() => rmSync(TMP, { recursive: true, force: true }));

/**
 * Write a ZIP archive. Entries are stored (method 0) unless `method` is 8.
 * @param {{ name: string, data?: Buffer, method?: number, badCrc?: boolean }[]} entries
 * @param {{ centralOrder?: number[] }} [options] - Central directory order
 *   as indexes into `entries` (defaults to the order the data is written in)
 * @returns {Buffer}
 */
function makeZip(entries, { centralOrder } = {}) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name);
    const raw = entry.data ?? Buffer.alloc(0);
    const method = entry.method ?? 0;
    const data = method === 8 ? deflateRawSync(raw) : raw;
    const crc = entry.badCrc ? (crc32(raw) ^ 0xffffffff) >>> 0 : crc32(raw);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0x21, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(0x031e, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(0x21, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(Buffer.concat([central, name]));
    offset += local.length + name.length + data.length;
  }
  const order = centralOrder ?? entries.map((_, i) => i);
  const directory = Buffer.concat(order.map((i) => centrals[i]));
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

/**
 * Entries of a valid bundle, in the order build-bundle.sh writes them.
 * @param {Record<string, Partial<{ data: Buffer, method: number, badCrc: boolean }>>} [changes]
 * @returns {{ name: string, data?: Buffer, method?: number, badCrc?: boolean }[]}
 */
function bundleEntries(changes = {}) {
  return [
    { name: '.jsdos/' },
    { name: '.jsdos/dosbox.conf', data: CONF },
    { name: 'SBTALKER.EXE', data: Buffer.alloc(150 * 1024, 0x90) },
    { name: 'BLASTER.DRV', data: Buffer.alloc(9 * 1024, 0x90) },
    { name: 'SPKLOOP.COM', data: SPKLOOP },
  ].map((entry) => ({ ...entry, ...changes[entry.name] }));
}

/**
 * Create a build output directory like `npm run build` makes.
 * @param {Record<string, string | Buffer | null>} [changes] - Files to add or
 *   replace; null removes a file
 * @returns {string} Directory path
 */
function makeDist(changes = {}) {
  const dir = mkdtempSync(join(TMP, 'dist-'));
  const files = {
    'index.html': '<!DOCTYPE html><script type="module" src="/assets/index-abc123.js"></script>',
    'assets/index-abc123.js': 'console.log("sbaitso");',
    'assets/index-abc123.css': 'body { color: white; }',
    'fonts/PerfectDOSVGA437.ttf': Buffer.from('font placeholder'),
    [BUNDLE_PATH]: makeZip(bundleEntries()),
    'dos/.gitkeep': '',
    '.DS_Store': 'finder',
    'fonts/.DS_Store': 'finder',
    _headers: HEADERS,
    '.assetsignore': ASSETS_IGNORE,
    ...changes,
  };
  for (const [path, content] of Object.entries(files)) {
    if (content === null) continue;
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

/**
 * Create a directory holding bundle source files.
 * @param {Record<string, string | Buffer>} files - File names and contents
 * @returns {string} Directory path
 */
function makeSourceDir(files) {
  const dir = mkdtempSync(join(TMP, 'source-'));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}

/**
 * Assert that exactly one error mentions `text`.
 * @param {string[]} errors - Errors returned by the guard
 * @param {string} text - Expected substring
 */
function assertOneError(errors, text) {
  const matches = errors.filter((error) => error.includes(text));
  assert.equal(matches.length, 1, `expected one error containing "${text}", got:\n${errors.join('\n')}`);
}

describe('checkDeploy', () => {
  test('passes a normal build and skips files matched by .assetsignore', () => {
    const result = checkDeploy(makeDist(), { sourceDir: SOURCE_DIR });
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.uploaded, [
      'assets/index-abc123.css',
      'assets/index-abc123.js',
      BUNDLE_PATH,
      'fonts/PerfectDOSVGA437.ttf',
      'index.html',
    ]);
    assert.deepEqual([...result.config].sort(), ['.assetsignore', '_headers']);
    assert.deepEqual(result.skipped, ['.DS_Store', 'dos/.gitkeep', 'fonts/.DS_Store']);
  });

  test('passes without the optional CSS file', () => {
    const result = checkDeploy(makeDist({ 'assets/index-abc123.css': null }), { sourceDir: SOURCE_DIR });
    assert.deepEqual(result.errors, []);
  });

  for (const file of [
    'dos/sbaitso.jsdos',
    'dos/sbaitso-v2.zip',
    'assets/index-abc123.js.map',
    'assets/chunks/extra.js',
    'assets/logo.svg',
    'assets/app.JS',
    'fonts/Other.ttf',
    'robots.txt',
    'index.htm',
  ]) {
    test(`fails on a file outside the allowlist: ${file}`, () => {
      const result = checkDeploy(makeDist({ [file]: 'x' }), { sourceDir: SOURCE_DIR });
      assertOneError(result.errors, `unexpected file would be uploaded: ${file}`);
      assertOneError(result.errors, 'may be uploaded');
    });
  }

  test('fails on .DS_Store and .gitkeep files when .assetsignore does not exclude them', () => {
    const result = checkDeploy(makeDist({ '.assetsignore': null }), { sourceDir: SOURCE_DIR });
    for (const file of ['.DS_Store', 'dos/.gitkeep', 'fonts/.DS_Store']) {
      assertOneError(result.errors, `unexpected file would be uploaded: ${file}`);
    }
    assert.deepEqual(result.skipped, []);
  });

  test('fails on a _redirects file', () => {
    const result = checkDeploy(makeDist({ _redirects: '/old /new 301' }), { sourceDir: SOURCE_DIR });
    assertOneError(result.errors, 'unexpected _redirects');
  });

  for (const file of ['index.html', 'fonts/PerfectDOSVGA437.ttf', BUNDLE_PATH, '_headers']) {
    test(`fails when ${file} is missing`, () => {
      const result = checkDeploy(makeDist({ [file]: null }), { sourceDir: SOURCE_DIR });
      assertOneError(result.errors, `${file} is missing`);
    });
  }

  test('explains how to build a missing bundle', () => {
    const result = checkDeploy(makeDist({ [BUNDLE_PATH]: null }), { sourceDir: SOURCE_DIR });
    assertOneError(result.errors, 'npm run bundle');
  });

  test('fails when no assets/*.js file exists', () => {
    const result = checkDeploy(makeDist({ 'assets/index-abc123.js': null }), { sourceDir: SOURCE_DIR });
    assertOneError(result.errors, 'no assets/*.js file');
  });

  test('fails when .assetsignore would hide a required file', () => {
    const result = checkDeploy(makeDist({ '.assetsignore': '*.jsdos\n' }), { sourceDir: SOURCE_DIR });
    assertOneError(result.errors, `${BUNDLE_PATH} matches .assetsignore`);
  });

  // Wrangler skips the bundle for 'dos/**/' and uploads secret.txt for
  // '**/**/secret.txt', so neither may pass.
  for (const [pattern, error] of [
    ['!dos/.gitkeep', 'negation'],
    ['dos/**/', '"**/" at the end'],
    ['**/**/secret.txt', '"**" twice in a row'],
  ]) {
    test(`fails when .assetsignore uses syntax the guard cannot evaluate: ${pattern}`, () => {
      const result = checkDeploy(makeDist({
        '.assetsignore': `${ASSETS_IGNORE}${pattern}\n`,
        'secret.txt': 'secret',
      }), { sourceDir: SOURCE_DIR });
      assertOneError(result.errors, error);
      // Nothing counts as skipped, so the junk files fail as well.
      assertOneError(result.errors, 'unexpected file would be uploaded: dos/.gitkeep');
      assertOneError(result.errors, 'unexpected file would be uploaded: secret.txt');
    });
  }

  test('fails on a symlink', { skip: process.platform === 'win32' }, () => {
    const dir = makeDist();
    symlinkSync('index.html', join(dir, 'link.html'));
    const result = checkDeploy(dir, { sourceDir: SOURCE_DIR });
    assertOneError(result.errors, 'link.html is not a regular file');
  });

  test('fails on an invalid bundle', () => {
    const bundle = makeZip(bundleEntries({ 'SBTALKER.EXE': { method: 8 } }));
    const result = checkDeploy(makeDist({ [BUNDLE_PATH]: bundle }), { sourceDir: SOURCE_DIR });
    assertOneError(result.errors, 'SBTALKER.EXE is compressed');
  });

  test('fails when the directory does not exist', () => {
    const result = checkDeploy(join(TMP, 'no-such-dist'));
    assertOneError(result.errors, 'run npm run build first');
  });
});

describe('compileAssetsIgnore', () => {
  for (const [pattern, path, expected] of [
    ['.gitkeep', '.gitkeep', true],
    ['.gitkeep', 'dos/.gitkeep', true],
    ['**/.DS_Store', '.DS_Store', true],
    ['**/.DS_Store', 'a/b/.DS_Store', true],
    ['.ds_store', 'fonts/.DS_Store', true],
    ['/root.txt', 'root.txt', true],
    ['/root.txt', 'sub/root.txt', false],
    ['dos/*.zip', 'dos/old.zip', true],
    ['dos/*.zip', 'dos/sub/old.zip', false],
    ['dos/*.zip', 'other/dos/old.zip', false],
    ['*.map', 'assets/index.js.map', true],
    ['*.jsdos', BUNDLE_PATH, true],
    ['?.txt', 'a.txt', true],
    ['?.txt', 'ab.txt', false],
    ['tmp/', 'tmp/a.txt', true],
    ['tmp/', 'deep/tmp/a.txt', true],
    ['tmp/', 'tmp', false],
    ['dos', 'dos/file.bin', true],
    ['a/**', 'a/b/c.txt', true],
    ['a/**', 'a', false],
    ['a/**/z.txt', 'a/z.txt', true],
    ['a/**/z.txt', 'a/b/c/z.txt', true],
    ['**/tmp/', 'deep/tmp/a.txt', true],
    ['**/a/**', 'x/a/b', true],
    ['**/a/**', 'a', false],
    ['index.html', 'index.htm', false],
    ['# comment', '# comment', false],
  ]) {
    test(`"${pattern}" ${expected ? 'matches' : 'does not match'} ${path}`, () => {
      const { ignores, errors } = compileAssetsIgnore(`${pattern}\n`);
      assert.deepEqual(errors, []);
      assert.equal(ignores(path), expected);
    });
  }

  test('the committed public/.assetsignore only excludes junk files', () => {
    const { ignores, errors } = compileAssetsIgnore(ASSETS_IGNORE);
    assert.deepEqual(errors, []);
    for (const path of ['.DS_Store', 'assets/.DS_Store', '.gitkeep', 'dos/.gitkeep']) {
      assert.equal(ignores(path), true, path);
    }
    for (const path of ['index.html', 'assets/index-abc123.js', 'fonts/PerfectDOSVGA437.ttf', BUNDLE_PATH]) {
      assert.equal(ignores(path), false, path);
    }
  });

  // The last five are '**' forms Wrangler reads differently from the guard
  for (const pattern of ['!keep.txt', '[ab].txt', 'a\\ b', ' lead', 'a**b', 'a//b',
    'dos/**/', '*/**/', '**/', '**/**/x', '/a/**/**/b']) {
    test(`reports unsupported syntax: "${pattern}"`, () => {
      const { ignores, errors } = compileAssetsIgnore(`${pattern}\n`);
      assert.equal(errors.length, 1);
      assert.match(errors[0], /cannot evaluate/);
      assert.equal(ignores('keep.txt'), false);
    });
  }
});

describe('checkHeadersFile', () => {
  test('accepts the committed public/_headers', () => {
    assert.deepEqual(checkHeadersFile(HEADERS), []);
  });

  test('the committed public/_headers sends the security headers on every path', () => {
    const everyPath = HEADERS.split(/^(?=\S)/m).find((block) => block.startsWith('/*\n'));
    assert.ok(everyPath, 'no /* rule');
    for (const header of [
      'X-Content-Type-Options: nosniff',
      'Referrer-Policy: strict-origin-when-cross-origin',
      'X-Frame-Options: DENY',
      'Cross-Origin-Opener-Policy: same-origin',
      'Permissions-Policy: camera=()',
      'Strict-Transport-Security: max-age=15552000',
      "Content-Security-Policy: object-src 'none';",
      "Content-Security-Policy-Report-Only: default-src 'self';",
    ]) {
      assert.ok(everyPath.includes(`  ${header}`), header);
    }
    assert.doesNotMatch(everyPath, /Cache-Control/i);
  });

  test("the committed CSP does not block Cloudflare's injected inline script", () => {
    // Cloudflare injects an inline script into every page, and a static file
    // cannot send a per-response nonce for it, so scripts are only reported
    const policy = (name) => HEADERS.match(new RegExp(`^  ${name}: (.+)$`, 'm'))?.[1] ?? '';
    const enforced = policy('Content-Security-Policy');
    const reportOnly = policy('Content-Security-Policy-Report-Only');
    assert.doesNotMatch(enforced, /\b(default|script)-src\b/);
    for (const directive of ["object-src 'none'", "base-uri 'none'", "form-action 'none'",
      "frame-ancestors 'none'"]) {
      assert.ok(enforced.includes(directive), directive);
    }
    const scriptSrc = reportOnly.split(';').map((part) => part.trim())
      .find((part) => part.startsWith('script-src '));
    assert.ok(scriptSrc, 'no script-src in the report-only policy');
    assert.doesNotMatch(scriptSrc, /'unsafe-inline'/);
    // Browsers ignore frame-ancestors in a report-only policy
    assert.doesNotMatch(reportOnly, /frame-ancestors/);
  });

  test('flags a header set by /* and by a narrower rule', () => {
    const errors = checkHeadersFile('/*\n  Cache-Control: no-store\n/assets/*\n  Cache-Control: immutable\n');
    assert.equal(errors.length, 1);
    assert.match(errors[0], /cache-control for both \/\* and \/assets\/\*/);
  });

  test('allows a narrower rule to detach a header', () => {
    assert.deepEqual(checkHeadersFile('/*\n  X-Frame-Options: DENY\n/embed/*\n  ! X-Frame-Options\n'), []);
  });

  test('flags lines over 2,000 characters', () => {
    const errors = checkHeadersFile(`/*\n  X-Long: ${'a'.repeat(2000)}\n`);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /line 2 has 2010 characters/);
  });

  test('flags more than 100 rules', () => {
    const rules = Array.from({ length: 101 }, (_, i) => `/page${i}\n  X-Page: ${i}\n`).join('');
    assert.deepEqual(checkHeadersFile(rules), ["_headers has 101 rules (Cloudflare's limit is 100)"]);
  });

  test('flags a file with no rules', () => {
    assert.deepEqual(checkHeadersFile('# nothing here\n'), ['_headers has no rules']);
  });
});

describe('checkBundle', () => {
  test('accepts a bundle laid out like build-bundle.sh output', () => {
    assert.deepEqual(checkBundle(makeZip(bundleEntries()), { sourceDir: SOURCE_DIR }), []);
  });

  test('readZipEntries lists entries in central directory order', () => {
    const entries = readZipEntries(makeZip(bundleEntries()));
    assert.deepEqual(entries.map((entry) => entry.name), BUNDLE_ENTRIES);
    assert.equal(entries[0].localOffset, 0);
    assert.ok(entries.every((entry) => entry.method === 0));
  });

  test('accepts a source dosbox.conf with CRLF line endings', () => {
    const sourceDir = makeSourceDir({
      'SPKLOOP.COM': SPKLOOP,
      'dosbox.conf': CONF.toString('latin1').replace(/\n/g, '\r\n'),
    });
    assert.deepEqual(checkBundle(makeZip(bundleEntries()), { sourceDir }), []);
  });

  test('rejects a bundle of 100 KB or less', () => {
    const bundle = makeZip(bundleEntries({ 'SBTALKER.EXE': { data: Buffer.alloc(1024, 0x90) } }));
    const errors = checkBundle(bundle, { sourceDir: SOURCE_DIR });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /only \d+ bytes; a real bundle is over 100 KB/);
  });

  test('rejects data that is not a ZIP archive', () => {
    const errors = checkBundle(Buffer.alloc(200 * 1024, 7), { sourceDir: SOURCE_DIR });
    assert.deepEqual(errors, [`${BUNDLE_PATH}: not a valid ZIP archive (no end-of-central-directory record)`]);
  });

  test('rejects a bundle whose first entry is not .jsdos/', () => {
    const [dir, conf, ...rest] = bundleEntries();
    const errors = checkBundle(makeZip([...rest, dir, conf]), { sourceDir: SOURCE_DIR });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /first entry is "SBTALKER.EXE"; JS-DOS v8 needs ".jsdos\/" first/);
  });

  test('rejects .jsdos/ listed first but stored later', () => {
    const [dir, conf, ...rest] = bundleEntries();
    const bundle = makeZip([...rest, dir, conf], { centralOrder: [3, 4, 0, 1, 2] });
    const errors = checkBundle(bundle, { sourceDir: SOURCE_DIR });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /is listed first but is not stored first/);
  });

  test('rejects compressed entries', () => {
    const bundle = makeZip(bundleEntries({ '.jsdos/dosbox.conf': { method: 8 } }));
    const errors = checkBundle(bundle, { sourceDir: SOURCE_DIR });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /\.jsdos\/dosbox\.conf is compressed \(method 8\); JS-DOS v8 needs every entry stored/);
  });

  test('rejects a missing entry', () => {
    const entries = bundleEntries().filter((entry) => entry.name !== 'BLASTER.DRV');
    assert.deepEqual(checkBundle(makeZip(entries), { sourceDir: SOURCE_DIR }),
      [`${BUNDLE_PATH}: missing entries: BLASTER.DRV`]);
  });

  test('rejects an extra entry', () => {
    const entries = [...bundleEntries(), { name: 'README.TXT', data: Buffer.from('hello') }];
    assert.deepEqual(checkBundle(makeZip(entries), { sourceDir: SOURCE_DIR }),
      [`${BUNDLE_PATH}: unexpected entries: README.TXT`]);
  });

  test('rejects a duplicate entry', () => {
    const entries = [...bundleEntries(), { name: 'SPKLOOP.COM', data: SPKLOOP }];
    assert.deepEqual(checkBundle(makeZip(entries), { sourceDir: SOURCE_DIR }),
      [`${BUNDLE_PATH}: duplicate entries: SPKLOOP.COM`]);
  });

  test('rejects a dosbox.conf with CRLF line endings', () => {
    const crlf = Buffer.from(CONF.toString('latin1').replace(/\n/g, '\r\n'), 'latin1');
    const bundle = makeZip(bundleEntries({ '.jsdos/dosbox.conf': { data: crlf } }));
    const errors = checkBundle(bundle, { sourceDir: SOURCE_DIR });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /dosbox\.conf has CRLF line endings; JS-DOS v8 needs LF/);
  });

  test('rejects an entry with a bad CRC-32', () => {
    const bundle = makeZip(bundleEntries({ 'BLASTER.DRV': { badCrc: true } }));
    assert.deepEqual(checkBundle(bundle, { sourceDir: SOURCE_DIR }),
      [`${BUNDLE_PATH}: BLASTER.DRV fails its CRC-32 check`]);
  });

  test('rejects a bundle whose SPKLOOP.COM is stale', () => {
    const old = Buffer.concat([SPKLOOP, Buffer.from([0x90])]);
    const errors = checkBundle(makeZip(bundleEntries({ 'SPKLOOP.COM': { data: old } })),
      { sourceDir: SOURCE_DIR });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /stale bundle: SPKLOOP\.COM differs from .*SPKLOOP\.COM\. Run npm run bundle/);
  });

  test('rejects a bundle whose dosbox.conf is stale', () => {
    const old = Buffer.from('[autoexec]\nmount c .\n');
    const errors = checkBundle(makeZip(bundleEntries({ '.jsdos/dosbox.conf': { data: old } })),
      { sourceDir: SOURCE_DIR });
    assert.equal(errors.length, 1);
    assert.match(errors[0], /stale bundle: \.jsdos\/dosbox\.conf differs from .*dosbox\.conf/);
  });

  test('reports source files it cannot find', () => {
    const errors = checkBundle(makeZip(bundleEntries()), { sourceDir: makeSourceDir({}) });
    assert.equal(errors.length, 2);
    assert.ok(errors.every((error) => error.includes('cannot check that')));
  });

  test('skips the freshness check when sourceDir is null', () => {
    const old = Buffer.concat([SPKLOOP, Buffer.from([0x90])]);
    const bundle = makeZip(bundleEntries({ 'SPKLOOP.COM': { data: old } }));
    assert.deepEqual(checkBundle(bundle, { sourceDir: null }), []);
  });
});

describe('check-deploy CLI', () => {
  /**
   * Run the guard as `npm run check:deploy` does.
   * @param {string[]} args - Command-line arguments
   * @returns {import('node:child_process').SpawnSyncReturns<string>}
   */
  const run = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

  test('exits 0 and lists what would be uploaded for a valid build', () => {
    const result = run([makeDist()]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^check-deploy: OK for /);
    assert.match(result.stdout, /upload \(5\): .*dos\/sbaitso-v2\.jsdos/);
    assert.match(result.stdout, /skipped by \.assetsignore: \.DS_Store, dos\/\.gitkeep, fonts\/\.DS_Store/);
  });

  test('exits 1 and lists every problem for an invalid build', () => {
    const result = run([makeDist({ 'dos/old.zip': 'x', [BUNDLE_PATH]: null })]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^check-deploy: FAILED for /);
    assert.match(result.stderr, /- unexpected file would be uploaded: dos\/old\.zip/);
    assert.match(result.stderr, /- dos\/sbaitso-v2\.jsdos is missing/);
  });

  test('exits 2 on a usage error', () => {
    const result = run([]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /Usage: node scripts\/check-deploy\.mjs <dist-dir>/);
  });
});
