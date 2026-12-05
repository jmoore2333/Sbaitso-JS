/**
 * Tests for the pure helpers exported by src/ui/index.js:
 * line-by-line speech (F10) and the js-dos key guard (F12).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// Minimal DOM stand-in so `instanceof HTMLInputElement` works in Node
globalThis.HTMLInputElement ??= class HTMLInputElement {};

const { splitSpeechLines, speakLines, shouldBlockKey, installKeyGuard } = await import('../src/ui/index.js');

/** Fake text/other input element */
function input(type) {
  return Object.assign(new HTMLInputElement(), { type });
}

describe('splitSpeechLines', () => {
  it('trims lines and drops empty ones', () => {
    assert.deepEqual(splitSpeechLines(' A \n\n  B  \r\nC\n'), ['A', 'B', 'C']);
  });

  it('handles empty and missing text', () => {
    assert.deepEqual(splitSpeechLines(''), []);
    assert.deepEqual(splitSpeechLines(undefined), []);
  });
});

describe('speakLines', () => {
  it('speaks each line separately, flagging all but the last as continued', async () => {
    const calls = [];
    const reply = ['PARITY ERR ... 1 ???', 'PARITY ERR ... RECOVERED', '', 'PARITY'].join('\n');
    await speakLines(async (line, options) => { calls.push([line, options]); }, reply);
    assert.deepEqual(calls, [
      ['PARITY ERR ... 1 ???', { continuation: true }],
      ['PARITY ERR ... RECOVERED', { continuation: true }],
      ['PARITY', { continuation: false }],
    ]);
  });

  it('can mark the last line as continued as well', async () => {
    const calls = [];
    await speakLines(async (line, options) => { calls.push(options.continuation); }, 'A\nB', { continuation: true });
    assert.deepEqual(calls, [true, true]);
  });

  it('waits for each line before starting the next', async () => {
    const events = [];
    const pending = [];
    const speak = (line) => {
      events.push(`start ${line}`);
      return new Promise((resolve) => pending.push(() => { events.push(`end ${line}`); resolve(); }));
    };
    const done = speakLines(speak, 'ONE\nTWO');
    await Promise.resolve();
    assert.deepEqual(events, ['start ONE']);
    pending.shift()();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(events, ['start ONE', 'end ONE', 'start TWO']);
    pending.shift()();
    await done;
    assert.deepEqual(events, ['start ONE', 'end ONE', 'start TWO', 'end TWO']);
  });

  it('does nothing for an empty reply', async () => {
    let called = false;
    await speakLines(async () => { called = true; }, '\n \n');
    assert.equal(called, false);
  });
});

describe('shouldBlockKey', () => {
  it('blocks trusted keys that do not target a text input', () => {
    assert.equal(shouldBlockKey({ isTrusted: true, target: {} }), true);
    assert.equal(shouldBlockKey({ isTrusted: true, target: input('checkbox') }), true);
  });

  it('lets keys typed into a text input through (js-dos ignores them)', () => {
    assert.equal(shouldBlockKey({ isTrusted: true, target: input('text') }), false);
  });

  it('lets synthetic keys through (TTS keystroke injection)', () => {
    assert.equal(shouldBlockKey({ isTrusted: false, target: {} }), false);
  });
});

describe('installKeyGuard', () => {
  it('installs one keydown and one keyup guard, once', () => {
    const listeners = [];
    const doc = { addEventListener: (type, fn, options) => listeners.push({ type, fn, options }) };
    installKeyGuard(doc);
    installKeyGuard(doc);
    assert.deepEqual(listeners.map((l) => l.type), ['keydown', 'keyup']);
    // Bubble phase, so capture-phase and same-node listeners still see keys
    assert.equal(listeners[0].options, undefined);

    let stopped = 0;
    const event = (target, isTrusted = true) => ({ isTrusted, target, stopPropagation: () => { stopped++; } });
    listeners[0].fn(event({}));
    listeners[1].fn(event({}));
    listeners[0].fn(event(input('text')));
    listeners[0].fn(event({}, false));
    assert.equal(stopped, 2);
  });
});
