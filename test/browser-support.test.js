/**
 * Syntax that older browsers cannot parse.
 *
 * The app ships as one ES module, so a single regex literal that a browser
 * cannot parse stops the whole page from loading there, not just one
 * feature. Safari and iOS before 16.4 cannot parse a regex lookbehind
 * ((?<= or (?<!), and the build (target esnext) does not rewrite one.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { estimateSpeechDuration } from '../src/tts/jsdos-tts.js';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));

/** @returns {string[]} Paths of the JavaScript files under src/, relative to it */
function sourceFiles() {
  return readdirSync(SRC, { recursive: true })
    .map(String)
    .filter((file) => file.endsWith('.js'))
    .sort();
}

describe('browser support', () => {
  it('finds the source files', () => {
    const files = sourceFiles();
    assert.ok(files.includes(join('tts', 'jsdos-tts.js')), files.join(', '));
    assert.ok(files.includes(join('chatbot', 'safety.js')), files.join(', '));
  });

  it('src has no regex lookbehind (Safari before 16.4 cannot parse it)', () => {
    const offenders = [];
    for (const file of sourceFiles()) {
      readFileSync(join(SRC, file), 'utf8').split('\n').forEach((line, i) => {
        if (/\(\?<[=!]/.test(line)) offenders.push(`src/${file}:${i + 1}`);
      });
    }
    assert.deepEqual(offenders, []);
  });

  it('still budgets a lone W, and a W that opens a word, without lookbehind', () => {
    // A W alone is spelled "double-u" and costs more than a W inside a word
    assert.ok(estimateSpeechDuration('A W B') > estimateSpeechDuration('A X B'));
    assert.ok(estimateSpeechDuration('W') > estimateSpeechDuration('X'));
    assert.equal(estimateSpeechDuration('XW B'), estimateSpeechDuration('XX B'));
    // A word that opens with W never estimates below the lone W it starts with
    assert.ok(estimateSpeechDuration('WHY?') >= estimateSpeechDuration('W'));
    assert.ok(estimateSpeechDuration('OK, WOODROW') >= estimateSpeechDuration('OK, W'));
  });
});
