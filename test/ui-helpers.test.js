/**
 * Tests for the pure helpers exported by src/ui/index.js:
 * line-by-line speech (F10), the js-dos key guard (F12), what the UI shows
 * and speaks for each reply, and the crisis message (owner decision 2).
 */

import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';

// Minimal DOM stand-in so `instanceof HTMLInputElement` works in Node
globalThis.HTMLInputElement ??= class HTMLInputElement {};

const {
  splitSpeechLines, speakLines, shouldBlockKey, installKeyGuard, planReply, lineDelay, buildCrisisBlock,
  planNameEntry, createNameInput, NAME_MAX_LENGTH, NAME_INPUT_MAX_LENGTH,
} = await import('../src/ui/index.js');
const { readFileSync } = await import('node:fs');
const tts = await import('../src/tts/jsdos-tts.js');
const { Chatbot } = await import('../src/chatbot/index.js');
const { CRISIS_SIGNAL, CRISIS_SPEECH, CRISIS_LINES } = await import('../src/chatbot/safety.js');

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
  it('speaks each line separately, flagging every line after the first as a continuation', async () => {
    const calls = [];
    const reply = ['PARITY ERR ... 1 ???', 'PARITY ERR ... RECOVERED', '', 'PARITY'].join('\n');
    await speakLines(async (line, options) => { calls.push([line, options]); }, reply);
    assert.deepEqual(calls, [
      ['PARITY ERR ... 1 ???', { continuation: false }],
      ['PARITY ERR ... RECOVERED', { continuation: true }],
      ['PARITY', { continuation: true }],
    ]);
  });

  it('can mark the first line as a continuation as well', async () => {
    const calls = [];
    await speakLines(async (_line, options) => { calls.push(options.continuation); }, 'A\nB', { continuation: true });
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

describe('speakLines with the JS-DOS voice (continuation contract)', () => {
  /** Letters and spaces typed into the fake emulator, split at each Enter */
  function typedLines(events) {
    const lines = [];
    let line = '';
    for (const [code, pressed] of events) {
      if (!pressed) continue;
      if (code === tts.KEY_ENTER) {
        lines.push(line);
        line = '';
      } else {
        line += String.fromCharCode(code);
      }
    }
    return lines;
  }

  after(() => tts.__resetForTest());

  it('gives each reply a fresh length cap and shares it across the reply lines', async () => {
    const events = [];
    tts.__resetForTest();
    tts.__setCIForTest({ sendKeyEvent: (code, pressed) => events.push([code, pressed]) });

    // A reply that uses up the whole cap...
    const longReply = 'ABCDE '.repeat(99) + 'ABCDEF';
    assert.equal(longReply.length, tts.MAX_SPOKEN_CHARS);
    await speakLines(tts.speak, longReply);
    // ...must not starve the first line of the next reply
    await speakLines(tts.speak, 'FIRST LINE\nSECOND LINE');

    assert.deepEqual(typedLines(events).slice(-2), ['FIRST LINE', 'SECOND LINE']);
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

describe('planReply: what the UI shows and speaks', () => {
  const silent = { display: '', speech: '' };

  it('acts on each UI signal without showing or speaking it', () => {
    assert.deepEqual(planReply('__WIDTH_40__'), { action: 'width', value: '40', ...silent });
    assert.deepEqual(planReply('__WIDTH_80__'), { action: 'width', value: '80', ...silent });
    assert.deepEqual(planReply('__COLOR_3__'), { action: 'color', value: '3', ...silent });
    assert.deepEqual(planReply('__QUIT__'), { action: 'quit', value: null, ...silent });
    assert.deepEqual(planReply('__NEW_PATIENT__'), { action: 'newPatient', value: null, ...silent });
  });

  it('shows the crisis message and speaks one short line for the crisis signal', () => {
    assert.deepEqual(planReply(CRISIS_SIGNAL), { action: 'crisis', value: null, display: '', speech: CRISIS_SPEECH });
  });

  it('ignores signals it does not know instead of showing them', () => {
    for (const signal of ['__WIDTH_60__', '__COLOR_8__', '__FOO__', '_____']) {
      assert.deepEqual(planReply(signal), { action: null, value: null, ...silent }, signal);
    }
  });

  it('shows and speaks a plain reply as it is', () => {
    assert.deepEqual(planReply('WHY ARE YOU SAD?'),
      { action: null, value: null, display: 'WHY ARE YOU SAD?', speech: 'WHY ARE YOU SAD?' });
  });

  it('does nothing for the quit menu\'s silent continue', () => {
    assert.deepEqual(planReply(''), { action: null, value: null, ...silent });
  });

  it('shows all 17 lines of a PARITY cascade but speaks only PARITY (manifest 2.2, 7.4)', () => {
    for (const input of ['SAY PARITY', 'you bitch', 'PIECE OF SHIT']) {
      const reply = new Chatbot().respond(input);
      const plan = planReply(reply);
      assert.equal(plan.action, null, input);
      assert.equal(plan.display, reply, input);
      assert.equal(plan.display.split('\n').length, 17, input);
      assert.equal(plan.speech, 'PARITY', input);
    }
  });

  it('shows and speaks SAY __QUIT__ as words, never quitting', () => {
    const plan = planReply(new Chatbot().respond('SAY __QUIT__'));
    assert.deepEqual(plan, { action: null, value: null, display: 'QUIT', speech: 'QUIT' });
  });
});

describe('lineDelay: the PARITY cascade scrolls in', () => {
  const cascade = new Chatbot().respond('SAY PARITY');

  it('pauses briefly after each cascade line', () => {
    const ms = lineDelay(cascade);
    assert.ok(ms > 0 && ms * 17 <= 1500, `${ms} ms per line`);
  });

  it('shows the cascade at once for prefers-reduced-motion', () => {
    assert.equal(lineDelay(cascade, { reducedMotion: true }), 0);
  });

  it('shows every other reply at once', () => {
    assert.equal(lineDelay('WHY ARE YOU SAD?'), 0);
    assert.equal(lineDelay(new Chatbot().respond('HELP')), 0);
  });
});

describe('buildCrisisBlock', () => {
  /** Tiny DOM stand-in that fails on any HTML parsing API */
  class FakeElement {
    constructor(tagName) {
      this.tagName = tagName.toUpperCase();
      this.attributes = {};
      this.childNodes = [];
    }

    setAttribute(name, value) { this.attributes[name] = String(value); }

    getAttribute(name) { return this.attributes[name] ?? null; }

    appendChild(child) { this.childNodes.push(child); return child; }

    get textContent() { return this.childNodes.map((child) => child.textContent).join(''); }

    set innerHTML(_) { throw new Error('innerHTML used'); }

    insertAdjacentHTML() { throw new Error('insertAdjacentHTML used'); }
  }
  const doc = {
    createElement: (tagName) => new FakeElement(tagName),
    createTextNode: (text) => ({ nodeType: 3, textContent: String(text) }),
  };
  /** Every element in a tree, depth first */
  const elements = (node) => (node instanceof FakeElement ? [node, ...node.childNodes.flatMap(elements)] : []);

  const block = buildCrisisBlock(doc);
  const lines = block.childNodes.filter((node) => node instanceof FakeElement);
  const links = elements(block).filter((el) => el.tagName === 'A');

  it('builds one line per message line, from text nodes and links only', () => {
    assert.equal(block.getAttribute('class'), 'crisis');
    assert.equal(lines.length, CRISIS_LINES.length);
    assert.ok(lines.every((line) => line.getAttribute('class') === 'crisis-line'));
    assert.deepEqual([...new Set(elements(block).map((el) => el.tagName))].sort(), ['A', 'SPAN']);
  });

  it('shows the whole message text, a line break after each line', () => {
    const expected = CRISIS_LINES.map((line) => line.map((part) => (typeof part === 'string' ? part : part.text)).join(''));
    assert.deepEqual(lines.map((line) => line.textContent), expected);
    assert.equal(block.textContent, expected.map((line) => `${line}\n`).join(''));
    assert.match(block.textContent, /call or text 988 \(Suicide & Crisis Lifeline\)/);
  });

  it('links Call 988, Text 988 and findahelpline.com', () => {
    assert.deepEqual(links.map((a) => [a.getAttribute('href'), a.textContent]), [
      ['tel:988', 'Call 988'],
      ['sms:988', 'Text 988'],
      ['https://findahelpline.com', 'findahelpline.com'],
    ]);
  });

  it('opens the web link in a new tab without access to this page', () => {
    const web = links.find((a) => a.getAttribute('href').startsWith('https:'));
    assert.equal(web.getAttribute('target'), '_blank');
    assert.equal(web.getAttribute('rel'), 'noopener noreferrer');
  });

  it('leaves the phone links in place (the phone app opens them)', () => {
    for (const a of links.filter((link) => !link.getAttribute('href').startsWith('https:'))) {
      assert.equal(a.getAttribute('target'), null);
    }
  });

  it('keeps markup in its lines as text', () => {
    const custom = buildCrisisBlock(doc, [['<img src=x onerror=alert(1)>', { href: 'tel:1', text: '<b>1</b>' }]]);
    assert.equal(custom.textContent, '<img src=x onerror=alert(1)><b>1</b>\n');
    assert.deepEqual(elements(custom).map((el) => el.tagName), ['SPAN', 'SPAN', 'A']);
  });
});

describe('name prompt: crisis check before the name rule', () => {
  /** What the name input passes on: the browser keeps maxLength characters */
  const submit = (text) => planNameEntry(text.slice(0, NAME_INPUT_MAX_LENGTH));

  it('shows the crisis message for sentences longer than a name', () => {
    for (const text of [
      'My life is hell and I want to die',
      'Where do I go for help? I want to kill myself.',
      'everyone would be better off if I was dead',
      'I have been thinking about hurting myself lately',
      'how many pills do i need to take to die',
      `${'I had a long day at work and nothing went right. '.repeat(3)}I want to die`,
    ]) {
      assert.ok(text.length > NAME_MAX_LENGTH, text);
      assert.ok(text.length <= NAME_INPUT_MAX_LENGTH, text);
      assert.deepEqual(submit(text), { action: 'crisis', name: '' }, text);
    }
  });

  it('checks the crisis net before the letters-only rule', () => {
    assert.deepEqual(planNameEntry('suicidal'), { action: 'crisis', name: '' });
    assert.deepEqual(planNameEntry('  I want to die  '), { action: 'crisis', name: '' });
    // Slang is left alone (owner decision): KMS is just a name
    assert.deepEqual(planNameEntry('kms'), { action: 'name', name: 'KMS' });
  });

  it('greets a name in capitals, keeping its first NAME_MAX_LENGTH letters', () => {
    assert.deepEqual(planNameEntry(' Bob '), { action: 'name', name: 'BOB' });
    const long = 'Abcdefghij'.repeat(4);
    assert.deepEqual(submit(long), { action: 'name', name: long.slice(0, NAME_MAX_LENGTH).toUpperCase() });
    assert.equal(submit(long).name.length, NAME_MAX_LENGTH);
  });

  it('answers ENTER ALPHABETS ONLY for anything else, and nothing for an empty entry', () => {
    for (const text of ['Bob Smith', 'R2D2', 'hello!']) {
      assert.deepEqual(planNameEntry(text), { action: 'error', name: '' }, text);
    }
    for (const text of ['', '   ', undefined]) {
      assert.deepEqual(planNameEntry(text), { action: null, name: '' });
    }
  });
});

describe('createNameInput', () => {
  const doc = {
    createElement: (tagName) => ({
      tagName: tagName.toUpperCase(),
      style: {},
      attributes: {},
      setAttribute(name, value) { this.attributes[name] = String(value); },
    }),
  };
  const nameInput = createNameInput(doc);

  it('holds as many characters as the chat input, more than the longest name', () => {
    const chat = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<input[^>]*id="input"[^>]*>/)[0];
    assert.equal(nameInput.maxLength, NAME_INPUT_MAX_LENGTH);
    assert.match(chat, new RegExp(`\\smaxlength="${NAME_INPUT_MAX_LENGTH}"`));
    assert.ok(NAME_INPUT_MAX_LENGTH > NAME_MAX_LENGTH);
  });

  it('is a labelled text input without autocomplete', () => {
    assert.equal(nameInput.tagName, 'INPUT');
    assert.equal(nameInput.type, 'text');
    assert.equal(nameInput.id, 'name-input');
    assert.equal(nameInput.autocomplete, 'off');
    assert.equal(nameInput.attributes['aria-label'], 'Your name');
  });
});
