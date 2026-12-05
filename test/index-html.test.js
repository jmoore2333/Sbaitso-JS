/**
 * index.html checks: pinned js-dos with Subresource Integrity (F08),
 * LF line endings (F44), accessibility attributes (G02), and the site footer
 * and crisis message styles (owner decisions 1 and 2, 2026-12-05).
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

/** Attributes of an HTML start tag */
function attributes(startTag) {
  const attrs = {};
  for (const [, name, value] of startTag.matchAll(/\s([\w-]+)(?:="([^"]*)")?/g)) {
    attrs[name] = value ?? '';
  }
  return attrs;
}

// The <style> rules as [selectors, declarations], comments removed
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selectors, body]) => [
  selectors.split(',').map((s) => s.trim().replace(/\s+/g, ' ')),
  Object.fromEntries(body.split(';').map((d) => d.trim()).filter(Boolean)
    .map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()])),
]);

/** Declarations of every rule that lists this selector, later ones winning */
function style(selector) {
  const merged = {};
  for (const [selectors, declarations] of rules) {
    if (selectors.includes(selector)) Object.assign(merged, declarations);
  }
  return merged;
}

/** WCAG 2 contrast ratio of two #RRGGBB colors */
function contrast(a, b) {
  const luminance = (hex) => {
    const [r, g, bl] = hex.match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// The eight .COLOR backgrounds (manifest 4)
const COLOR_BACKGROUNDS = Array.from({ length: 8 }, (_, n) => style(`body.color-${n}`)['background-color']);

describe('site footer (owner decisions, 2026-12-05)', () => {
  const footerMatch = html.match(/<footer id="site-footer">([\s\S]*?)<\/footer>/);
  const footer = footerMatch?.[1] ?? '';
  const paragraphs = [...footer.matchAll(/<p>([\s\S]*?)<\/p>/g)]
    .map(([, p]) => p.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
  const links = [...footer.matchAll(/(<a\b[^>]*>)([\s\S]*?)<\/a>/g)]
    .map(([, start, text]) => ({ ...attributes(start), text }));

  it('sits in the screen right after the terminal, outside it', () => {
    assert.ok(footerMatch, 'no footer#site-footer');
    const terminal = html.match(/<div id="terminal">.*<\/div>/);
    assert.ok(terminal, 'the terminal is one line of markup');
    assert.doesNotMatch(terminal[0], /footer/);
    assert.match(html.slice(terminal.index + terminal[0].length), /^\s*<footer id="site-footer">[\s\S]*?<\/footer>\s*<\/div>/);
  });

  it('shows the notice, the help line and the source link, word for word', () => {
    assert.deepEqual(paragraphs, [
      'Unofficial fan recreation, not affiliated with or endorsed by Creative Technology Ltd.',
      'Not a therapist. In crisis? Call or text 988 (US) or visit findahelpline.com',
      'Source on GitHub',
    ]);
  });

  it('links findahelpline.com and the GitHub source', () => {
    assert.deepEqual(links.map(({ href, text }) => [href, text]), [
      ['https://findahelpline.com', 'findahelpline.com'],
      ['https://github.com/jmoore2333/Sbaitso-JS', 'Source on GitHub'],
    ]);
  });

  it('opens every external link on the page in a new tab without access to it', () => {
    const external = [...html.matchAll(/<a\b[^>]*href="https?:[^"]*"[^>]*>/g)].map(([start]) => attributes(start));
    assert.ok(external.length >= 2);
    for (const link of external) {
      assert.equal(link.target, '_blank', link.href);
      assert.equal(link.rel, 'noopener noreferrer', link.href);
    }
  });

  it('meets WCAG AA contrast on its own background, whatever the .COLOR', () => {
    const box = style('#site-footer');
    const link = style('#site-footer a');
    assert.match(box['background-color'], /^#[0-9A-F]{6}$/i, 'an opaque background of its own');
    assert.ok(contrast(box.color, box['background-color']) >= 4.5, 'text');
    assert.ok(contrast(link.color, box['background-color']) >= 4.5, 'links');
    // Why it needs its own background: its text would fail on some .COLOR
    assert.equal(COLOR_BACKGROUNDS.length, 8);
    assert.ok(COLOR_BACKGROUNDS.some((bg) => contrast(box.color, bg) < 4.5));
  });

  it('marks links clearly and shows keyboard focus', () => {
    assert.equal(style('#site-footer a')['text-decoration'], 'underline');
    assert.match(style('#site-footer a:focus-visible').outline, /^2px solid #FFFFFF$/i);
  });

  it('stays in the page flow and never moves', () => {
    const box = style('#site-footer');
    assert.equal(box.position, undefined, 'not fixed or sticky over the terminal');
    assert.equal(box.flex, 'none');
    for (const selector of ['#site-footer', '#site-footer a', '#site-footer p + p']) {
      assert.equal(style(selector).animation, undefined, selector);
      assert.equal(style(selector).transition, undefined, selector);
    }
  });

  it('fits the small mobile viewport, so it is in view on first load', () => {
    assert.equal(style('#screen')['min-height'], '100svh');
    assert.match(css, /#screen \{[^}]*min-height: 100vh;\s*min-height: 100svh;/, '100vh first, for older browsers');
  });
});

describe('crisis message styles (owner decision, 2026-12-05)', () => {
  const block = style('#terminal .crisis');
  const link = style('#terminal .crisis a');

  it('has its own opaque background with AA contrast, whatever the .COLOR', () => {
    assert.match(block['background-color'], /^#[0-9A-F]{6}$/i);
    assert.ok(contrast(block.color, block['background-color']) >= 4.5, 'text');
    assert.ok(contrast(link.color, block['background-color']) >= 4.5, 'links');
  });

  it('is a block of its own with lines that wrap', () => {
    assert.equal(block.display, 'block');
    assert.equal(block['white-space'], 'normal');
    assert.equal(style('#terminal .crisis-line').display, 'block');
  });

  it('makes Call and Text tap-sized and shows keyboard focus', () => {
    const button = style('#terminal .crisis a[href^="tel:"]');
    assert.deepEqual(button, style('#terminal .crisis a[href^="sms:"]'));
    assert.equal(button.display, 'inline-block');
    assert.match(button.padding, /^\d+px \d+px$/);
    assert.match(style('#terminal .crisis a:focus-visible').outline, /^2px solid #FFFFFF$/i);
  });
});
