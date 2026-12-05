/**
 * index.html checks: pinned js-dos with Subresource Integrity (F08),
 * LF line endings (F44) and accessibility attributes (G02).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');

const DEFAULT_JSDOS_VERSION = '8.5.4';

/** Expected js-dos version: src/tts/jsdos-config.js when present */
async function expectedJsDosVersion() {
  const config = new URL('src/tts/jsdos-config.js', root);
  if (!existsSync(config)) {
    return DEFAULT_JSDOS_VERSION;
  }
  const { JSDOS_VERSION } = await import(config.href);
  return JSDOS_VERSION ?? DEFAULT_JSDOS_VERSION;
}

/** Parse the attributes of the first tag matching a pattern */
function tag(pattern) {
  const match = html.match(pattern);
  assert.ok(match, `no tag matching ${pattern}`);
  const attrs = {};
  for (const [, name, value] of match[0].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) {
    attrs[name] = value ?? '';
  }
  return attrs;
}

const SRI = /^sha(256|384|512)-[A-Za-z0-9+/]+={0,2}$/;

describe('js-dos is pinned with SRI (F08)', () => {
  it('loads js-dos.js from a pinned version with integrity + crossorigin', async () => {
    const version = await expectedJsDosVersion();
    const script = tag(/<script[^>]*js-dos\.js[^>]*>/);
    assert.equal(script.src, `https://cdn.jsdelivr.net/npm/js-dos@${version}/dist/js-dos.js`);
    assert.match(script.integrity, SRI);
    assert.equal(script.crossorigin, 'anonymous');
  });

  it('loads js-dos.css from the same pinned version with integrity + crossorigin', async () => {
    const version = await expectedJsDosVersion();
    const link = tag(/<link[^>]*js-dos\.css[^>]*>/);
    assert.equal(link.rel, 'stylesheet');
    assert.equal(link.href, `https://cdn.jsdelivr.net/npm/js-dos@${version}/dist/js-dos.css`);
    assert.match(link.integrity, SRI);
    assert.equal(link.crossorigin, 'anonymous');
  });

  it('never loads an unpinned "latest" build', () => {
    assert.doesNotMatch(html, /js-dos\.com\/latest/);
    assert.doesNotMatch(html, /js-dos@latest/);
  });

  it('gives every external script and stylesheet integrity + crossorigin', () => {
    const external = html.match(/<(script|link)\b[^>]*(src|href)="https?:\/\/[^"]*"[^>]*>/g) || [];
    assert.ok(external.length >= 2);
    for (const element of external) {
      assert.match(element, /\sintegrity="sha(256|384|512)-/, element);
      assert.match(element, /\scrossorigin="anonymous"/, element);
    }
  });
});

describe('index.html format (F44)', () => {
  it('uses LF line endings only', () => {
    assert.equal(html.includes('\r'), false);
  });
});

describe('accessibility (G02)', () => {
  it('labels the chat input, limits its length and does not autofocus it', () => {
    const input = tag(/<input[^>]*id="input"[^>]*>/);
    assert.equal(input['aria-label'], 'Message to Dr. Sbaitso');
    assert.equal(input.maxlength, '200');
    assert.equal('autofocus' in input, false);
  });

  it('announces the conversation as a polite log', () => {
    const output = tag(/<span[^>]*id="output"[^>]*>/);
    assert.equal(output.role, 'log');
    assert.equal(output['aria-live'], 'polite');
  });

  it('stops the cursor blink for prefers-reduced-motion', () => {
    const media = html.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n {4}\}/);
    assert.ok(media, 'no prefers-reduced-motion rule');
    assert.match(media[1], /\.cursor/);
    assert.match(media[1], /animation: none/);
  });
});
