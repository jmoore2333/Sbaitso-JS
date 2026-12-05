/**
 * Unit tests for the JS-DOS keystroke bridge (src/tts/jsdos-tts.js).
 *
 * Runs in plain Node: the module only touches `document`/`Dos` lazily, and
 * the runtime tests drive it through a fake command interface.
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  KEY_ENTER,
  KEY_LEFT_SHIFT,
  MAX_LINE_CHARS,
  MAX_SPOKEN_CHARS,
  normalizeForSbtalker,
  toKeySequence,
  chunkLine,
  guardExit,
  planUtterance,
  estimateSpeechDuration,
  longestPauseMs,
  waitUntilVisible,
  visibleDelay,
  initTTS,
  speak,
  shutdownTTS,
  isTTSReady,
  SPEECH_PACING,
  TYPING_CADENCE,
  __resetForTest,
  __setCIForTest,
  __setAudioActivityForTest,
} from '../src/tts/jsdos-tts.js';
import { TTS } from '../src/tts/index.js';

// Non-ASCII test input is built from code points so this file stays ASCII.
const u = (...codePoints) => String.fromCodePoint(...codePoints);

// ---------------------------------------------------------------
// Independent model of a US keyboard (what the bridge must type)
// ---------------------------------------------------------------

// Each shifted character sits on the same key as the base character at the
// same index; js-dos key codes for these keys equal the base character code.
const BASE = "`1234567890-=[]\\;',./";
const SHIFTED = '~!@#$%^&*()_+{}|:"<>?';

function expectedStroke(char) {
  if (/[a-z]/i.test(char)) return { code: char.toUpperCase().charCodeAt(0), shift: false };
  if (char === ' ') return { code: 32, shift: false };
  if (BASE.includes(char)) return { code: char.charCodeAt(0), shift: false };
  const i = SHIFTED.indexOf(char);
  if (i >= 0) return { code: BASE.charCodeAt(i), shift: true };
  return null;
}

const PRINTABLE_ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));

/** Reverse-map key events to the lines DOS would have received. */
function decodeEvents(events) {
  const lines = [];
  let line = '';
  let shift = false;
  for (const [code, pressed] of events) {
    if (code === KEY_LEFT_SHIFT) {
      shift = pressed;
    } else if (code === KEY_ENTER) {
      if (pressed) {
        lines.push(line);
        line = '';
      }
    } else if (pressed) {
      let char;
      if (code >= 65 && code <= 90) char = String.fromCharCode(code);
      else if (code === 32) char = ' ';
      else {
        const i = BASE.indexOf(String.fromCharCode(code));
        assert.ok(i >= 0, `unexpected key code ${code}`);
        char = shift ? SHIFTED[i] : BASE[i];
      }
      line += char;
    }
  }
  assert.equal(line, '', 'typed text left without Enter');
  return lines;
}

/** Fake js-dos command interface that records key events. */
function makeFakeCi({ onKey } = {}) {
  const ci = {
    events: [],
    exitCalls: 0,
    sendKeyEvent(code, pressed) {
      if (onKey) onKey(code, pressed, ci);
      ci.events.push([code, pressed]);
    },
    exit() {
      ci.exitCalls++;
      return Promise.resolve();
    },
  };
  return ci;
}

const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

/** Minimal stand-in for document's visibility API. */
function installFakeDocument({ hidden = false } = {}) {
  const listeners = new Set();
  const doc = {
    hidden,
    addEventListener(type, fn) {
      if (type === 'visibilitychange') listeners.add(fn);
    },
    removeEventListener(type, fn) {
      if (type === 'visibilitychange') listeners.delete(fn);
    },
    setHidden(value) {
      doc.hidden = value;
      [...listeners].forEach((fn) => fn());
    },
    listenerCount: () => listeners.size,
  };
  globalThis.document = doc;
  return doc;
}

function removeFakeDocument() {
  delete globalThis.document;
}

/** Run fn with console.* silenced; returns what was logged. */
async function quietly(fn) {
  const saved = { log: console.log, warn: console.warn, error: console.error };
  const logged = [];
  for (const level of Object.keys(saved)) {
    console[level] = (...args) => logged.push([level, ...args]);
  }
  try {
    await fn();
  } finally {
    Object.assign(console, saved);
  }
  return logged;
}

// ---------------------------------------------------------------
// Key mapping
// ---------------------------------------------------------------

describe('key codes', () => {
  it('uses the js-dos codes for Enter and left Shift', () => {
    assert.equal(KEY_ENTER, 257);
    assert.equal(KEY_LEFT_SHIFT, 340);
  });
});

describe('toKeySequence', () => {
  it('maps every printable ASCII character to one keystroke on a US layout', () => {
    for (const char of PRINTABLE_ASCII) {
      const expected = expectedStroke(char);
      assert.ok(expected, `test model lacks ${JSON.stringify(char)}`);
      assert.deepEqual(toKeySequence(char), [expected], `char ${JSON.stringify(char)}`);
    }
  });

  it('types shifted punctuation as Shift + base key', () => {
    const cases = { '?': 47, '!': 49, ':': 59, '"': 39, '(': 57, ')': 48 };
    for (const [char, code] of Object.entries(cases)) {
      assert.deepEqual(toKeySequence(char), [{ code, shift: true }], char);
    }
  });

  it('sends letters unshifted whatever their case', () => {
    assert.deepEqual(toKeySequence('aZ'), [{ code: 65, shift: false }, { code: 90, shift: false }]);
  });

  it('drops line breaks, control characters and non-ASCII', () => {
    const text = 'A\nB\r\t' + String.fromCharCode(7, 27, 0, 127) + u(0xe9, 0x1f600, 0x2028) + 'C';
    assert.deepEqual(toKeySequence(text).map((s) => s.code), [65, 66, 67]);
  });

  it('never yields a key code >= 256 or a non-boolean shift, whatever the input', () => {
    let seed = 12345;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let round = 0; round < 200; round++) {
      let text = '';
      for (let i = 0; i < 50; i++) {
        const cp = Math.floor(random() * 0x10ffff);
        text += cp >= 0xd800 && cp <= 0xdfff ? String.fromCharCode(cp) : String.fromCodePoint(cp);
      }
      for (const stroke of [...toKeySequence(text), ...toKeySequence(normalizeForSbtalker(text))]) {
        assert.ok(Number.isInteger(stroke.code) && stroke.code > 0 && stroke.code < 256, String(stroke.code));
        assert.equal(typeof stroke.shift, 'boolean');
      }
    }
  });
});

// ---------------------------------------------------------------
// Normalization
// ---------------------------------------------------------------

describe('normalizeForSbtalker', () => {
  it('keeps every printable ASCII character (uppercased)', () => {
    for (const char of PRINTABLE_ASCII) {
      const text = 'a' + char + 'b';
      assert.equal(normalizeForSbtalker(text), text.toUpperCase(), JSON.stringify(char));
    }
  });

  it('strips accents via NFKD', () => {
    assert.equal(normalizeForSbtalker('Caf' + u(0xe9) + ' na' + u(0xef) + 've ' + u(0xc5) + 'ngstr' + u(0xf6) + 'm'),
      'CAFE NAIVE ANGSTROM');
    // Decomposed input (e + combining acute) as well as precomposed
    assert.equal(normalizeForSbtalker('re' + u(0x301) + 'sume' + u(0x301)), 'RESUME');
  });

  it('straightens curly quotes', () => {
    assert.equal(normalizeForSbtalker(u(0x201c) + 'Hi' + u(0x201d) + ' ' + u(0x2018) + 'em' + u(0x2019) + 's'),
      '"HI" \'EM\'S');
  });

  it("turns en and em dashes into ', '", () => {
    assert.equal(normalizeForSbtalker('wait' + u(0x2014) + 'what'), 'WAIT, WHAT');
    assert.equal(normalizeForSbtalker('wait ' + u(0x2014) + ' what'), 'WAIT, WHAT');
    assert.equal(normalizeForSbtalker('1990' + u(0x2013) + '1992'), '1990, 1992');
  });

  it("turns the ellipsis character into '...'", () => {
    assert.equal(normalizeForSbtalker('Please enter your name ' + u(0x2026)), 'PLEASE ENTER YOUR NAME ...');
  });

  it('transliterates letters NFKD leaves alone and maps compatibility forms', () => {
    assert.equal(normalizeForSbtalker('stra' + u(0xdf) + 'e'), 'STRASSE');
    assert.equal(normalizeForSbtalker(u(0xc6) + 'r' + u(0xf8)), 'AERO');
    assert.equal(normalizeForSbtalker(u(0xff21, 0xff22, 0xff23)), 'ABC'); // full-width
    assert.equal(normalizeForSbtalker(u(0xfb01) + 'ne'), 'FINE'); // fi ligature
    assert.equal(normalizeForSbtalker(u(0xbd)), '1/2');
  });

  it('collapses whitespace and splits lines', () => {
    assert.equal(normalizeForSbtalker('  a\t\tb' + u(0xa0) + 'c  \r\nd\re' + u(0x2028) + 'f  '), 'A B C\nD\nE\nF');
  });

  it('drops emoji and other untypeable characters', () => {
    assert.equal(normalizeForSbtalker('hi ' + u(0x1f600) + ' there' + String.fromCharCode(7)), 'HI THERE');
    assert.equal(normalizeForSbtalker(u(0x4f60, 0x597d)), '');
  });

  it('accepts non-strings', () => {
    assert.equal(normalizeForSbtalker(null), '');
    assert.equal(normalizeForSbtalker(undefined), '');
    assert.equal(normalizeForSbtalker(42), '42');
  });

  it('only ever outputs printable ASCII and newlines', () => {
    const nasty = u(0x202e) + 'abc' + u(0x200b, 0xfeff, 0x1f469, 0x200d, 0x1f4bb) + String.fromCharCode(0xd800) + 'z';
    assert.match(normalizeForSbtalker(nasty), /^[\x20-\x7e\n]*$/);
  });
});

// ---------------------------------------------------------------
// Chunking, EXIT guard, planning
// ---------------------------------------------------------------

/** Words of ~5 chars separated by spaces, with an occasional comma. */
function prose(length) {
  const words = ['HELLO', 'THERE', 'DOCTOR', 'SBAITSO,', 'HOW', 'ARE', 'YOU', 'TODAY'];
  let text = '';
  for (let i = 0; text.length < length; i++) text += (text ? ' ' : '') + words[i % words.length];
  return text.slice(0, length).trim();
}

const nonSpace = (s) => s.replace(/\s+/g, '');

describe('chunkLine', () => {
  it('leaves short lines alone', () => {
    assert.deepEqual(chunkLine('HELLO THERE'), ['HELLO THERE']);
    assert.deepEqual(chunkLine('X'.repeat(MAX_LINE_CHARS)), ['X'.repeat(MAX_LINE_CHARS)]);
    assert.deepEqual(chunkLine('   '), []);
  });

  it('splits long prose into chunks of at most 200 without losing or splitting words', () => {
    for (const length of [201, 300, 450, 599, 1000]) {
      const text = prose(length);
      const chunks = chunkLine(text);
      assert.ok(chunks.length >= 2, `length ${length}`);
      for (const chunk of chunks) {
        assert.ok(chunk.length > 0 && chunk.length <= MAX_LINE_CHARS, `chunk of ${chunk.length}`);
        assert.equal(chunk, chunk.trim());
      }
      assert.equal(nonSpace(chunks.join('')), nonSpace(text), 'characters lost');
      const words = text.split(' ');
      assert.deepEqual(chunks.flatMap((c) => c.split(' ')), words, 'a word was split');
    }
  });

  it('breaks at the last space or comma that fits', () => {
    const atSpace = 'A'.repeat(150) + ' ' + 'B'.repeat(100);
    assert.deepEqual(chunkLine(atSpace), ['A'.repeat(150), 'B'.repeat(100)]);

    const atComma = 'A'.repeat(100) + ' ' + 'B'.repeat(90) + ',' + 'C'.repeat(50);
    assert.deepEqual(chunkLine(atComma), ['A'.repeat(100) + ' ' + 'B'.repeat(90) + ',', 'C'.repeat(50)]);

    const commaThenSpace = 'A'.repeat(100) + ', ' + 'B'.repeat(150);
    assert.deepEqual(chunkLine(commaThenSpace), ['A'.repeat(100) + ',', 'B'.repeat(150)]);
  });

  it('hard-splits words longer than the limit', () => {
    assert.deepEqual(chunkLine('X'.repeat(450)).map((c) => c.length), [200, 200, 50]);
    assert.deepEqual(chunkLine('HI ' + 'X'.repeat(250)).map((c) => c.length), [2, 200, 50]);
  });

  it('honours a custom limit', () => {
    assert.deepEqual(chunkLine('AAA BBB CCC', 7), ['AAA BBB', 'CCC']);
  });
});

describe('guardExit', () => {
  it('never lets a line read EXIT', () => {
    assert.equal(guardExit('EXIT'), 'EXIT.');
    assert.equal(guardExit('exit'), 'exit.');
    assert.equal(guardExit(' Exit '), 'Exit.');
  });

  it('leaves other lines alone', () => {
    for (const line of ['EXIT NOW', 'EXITS', 'EXIT.', 'AN EXIT', 'EXI', '']) {
      assert.equal(guardExit(line), line);
    }
  });
});

describe('planUtterance', () => {
  it('speaks each non-empty line in order', () => {
    assert.deepEqual(planUtterance('Line one\n\n  line two  \n'), {
      lines: ['LINE ONE', 'LINE TWO'], used: 16, truncated: false,
    });
  });

  it('guards EXIT after normalization and after chunking', () => {
    assert.deepEqual(planUtterance('exit').lines, ['EXIT.']);
    assert.deepEqual(planUtterance(' EXIT' + u(0x1f600)).lines, ['EXIT.']);
    assert.deepEqual(planUtterance(u(0xc9) + 'xit').lines, ['EXIT.']);
    assert.deepEqual(planUtterance('SAY\nEXIT').lines, ['SAY', 'EXIT.']);
    const chunked = planUtterance('X'.repeat(199) + ', EXIT').lines;
    assert.deepEqual(chunked, ['X'.repeat(199) + ',', 'EXIT.']);
  });

  it('chunks long lines to MAX_LINE_CHARS', () => {
    const { lines, truncated } = planUtterance(prose(300));
    assert.equal(truncated, false);
    assert.equal(lines.length, 2);
    lines.forEach((line) => assert.ok(line.length <= MAX_LINE_CHARS));
  });

  it('speaks everything under the cap', () => {
    const text = prose(250) + '\n' + prose(150) + '\n' + prose(150);
    const { lines, used, truncated } = planUtterance(text);
    assert.equal(truncated, false);
    assert.ok(used <= MAX_SPOKEN_CHARS);
    assert.equal(nonSpace(lines.join('')), nonSpace(text));
  });

  it('caps one call at MAX_SPOKEN_CHARS, cutting at a word boundary', () => {
    const text = prose(5000);
    const { lines, used, truncated } = planUtterance(text);
    assert.equal(MAX_SPOKEN_CHARS, 600);
    assert.equal(truncated, true);
    assert.ok(used <= MAX_SPOKEN_CHARS && used > MAX_SPOKEN_CHARS - 20, `used ${used}`);
    const spoken = lines.join(' ');
    assert.ok(text.startsWith(spoken), 'spoken text is not a prefix');
    assert.equal(text[spoken.length], ' ', 'cut inside a word');
    lines.forEach((line) => assert.ok(line.length <= MAX_LINE_CHARS));
  });

  it('applies the cap across lines and to the remaining budget', () => {
    const many = Array.from({ length: 60 }, (_, i) => `LINE NUMBER ${i}`).join('\n');
    const all = planUtterance(many);
    assert.equal(all.truncated, true);
    assert.ok(all.lines.join('').length <= MAX_SPOKEN_CHARS);
    assert.deepEqual(all.lines.slice(0, 2), ['LINE NUMBER 0', 'LINE NUMBER 1']);
    assert.deepEqual(planUtterance('HELLO', 0), { lines: [], used: 0, truncated: true });
    assert.deepEqual(planUtterance('HELLO THERE', 8).lines, ['HELLO']);
  });
});

// ---------------------------------------------------------------
// Timing model
// ---------------------------------------------------------------

describe('estimateSpeechDuration', () => {
  it('has a 500 ms floor', () => {
    assert.equal(estimateSpeechDuration(''), 500);
    assert.equal(estimateSpeechDuration('A'), 500);
  });

  it('budgets prose at ~100 ms per character plus overhead', () => {
    assert.equal(estimateSpeechDuration('HELLO'), 800);
    assert.equal(estimateSpeechDuration('X'.repeat(100)), 10300);
  });

  it('budgets digits at ~600 ms each', () => {
    assert.equal(estimateSpeechDuration('12345'), 300 + 5 * 600);
    assert.ok(estimateSpeechDuration('14581') >= 5 * 500);
  });

  it('adds pause time for commas and ellipses', () => {
    assert.equal(estimateSpeechDuration('A, B') - estimateSpeechDuration('A  B'), 250);
    assert.equal(estimateSpeechDuration('WAIT... NOW') - estimateSpeechDuration('WAITXXX NOW'), 400);
  });

  it('budgets symbols SBTALKER reads aloud above the prose rate', () => {
    const prose = estimateSpeechDuration('A');
    for (const char of '"#$%&()*+=@^') {
      assert.ok(estimateSpeechDuration(char) > prose, char);
      assert.ok(estimateSpeechDuration(`A${char}B`) - estimateSpeechDuration('AXB') >= 300, char);
    }
    // Longest measured on their own (Enter to end of audio): ^ 1.26 s, ( 1.13 s
    assert.ok(estimateSpeechDuration('^') >= 1300);
    assert.ok(estimateSpeechDuration('(') >= 1200);
  });

  it('keeps the prose rate for symbols SBTALKER does not read aloud', () => {
    for (const char of "!',-./:;<>?[\\]_`{|}~") {
      assert.equal(estimateSpeechDuration(`AB${char}CD`), estimateSpeechDuration('ABXCD') +
        (char === ',' ? 250 : 0), char);
    }
  });

  it('covers lines measured on SBTALKER without running short', () => {
    // [line, measured ms from Enter to end of audio]
    const measured = [
      ['!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~', 8031],
      ['USAGE: .COLOR C (WHERE C IS 0-7)', 4503],
      ['A+B=C', 1290],
      ['HI :)', 1235],
      ['$5', 952],
      ['1234567890', 5695],
      ['14581 99999 31337', 7289],
      ['CPU, YOU ARE GETTING ME TOO SHZSHI!${"? , PARITY WARNING....', 3849],
    ];
    for (const [line, ms] of measured) {
      assert.ok(estimateSpeechDuration(line) >= ms + 200, `${line}: ${estimateSpeechDuration(line)} < ${ms}`);
    }
  });

  it('covers a PARITY ERR line', () => {
    // 19 prose chars, 5 digits, one '...'
    assert.equal(estimateSpeechDuration('PARITY ERR ... 14581 ???'), 300 + 1900 + 3000 + 400);
  });

  it('never decreases as text grows', () => {
    let previous = 0;
    let text = '';
    for (const char of 'HELLO, 123... WORLD 9') {
      text += char;
      const next = estimateSpeechDuration(text);
      assert.ok(next >= previous, text);
      previous = next;
    }
  });

  it('covers long runs of dots, which pause ~130 ms per dot', () => {
    // [line, measured ms from Enter to end of audio]
    const measured = [
      ['A ' + '.'.repeat(20) + ' B', 2956],
      ['A ' + '.'.repeat(40) + ' B', 5588],
      ['A ' + '.'.repeat(100) + ' B', 13518],
      ['.'.repeat(40) + ' WORLD', 5643],
      ['A ' + '_.'.repeat(15) + ' B', 3317],
    ];
    for (const [line, ms] of measured) {
      assert.ok(estimateSpeechDuration(line) >= ms + 200, `${line}: ${estimateSpeechDuration(line)} < ${ms}`);
    }
  });

  it('covers letters SBTALKER spells out, W at ~600 ms each', () => {
    // [line, measured ms from Enter to end of audio]
    const measured = [
      ['W W W W W W W W', 5083],
      ['Q R S T U V W X Y Z', 2445],
      ['B C D F G H J K L M N P Q R S T V W X Z', 4299],
      ['A B C D E F G H I J K L M N O P Q R S T U V W X Y Z', 5026],
      ['HTTP WWW FBI CIA NBC BBC', 1213],
    ];
    for (const [line, ms] of measured) {
      assert.ok(estimateSpeechDuration(line) >= ms + 200, `${line}: ${estimateSpeechDuration(line)} < ${ms}`);
    }
    // Only a W standing alone is spelled: 'WWW' took 381 ms
    assert.equal(estimateSpeechDuration('WWW XYZ'), estimateSpeechDuration('ABC XYZ'));
  });

  it('covers a W typed at the name prompt, which is spoken as a line of its own', () => {
    // 'W' alone: audio ends 717 ms after Enter. The estimate is timed from
    // the end of Enter's hold and gap; it must end well after the audio.
    const afterEnterMs = TYPING_CADENCE.enterHoldMs + TYPING_CADENCE.enterGapMs;
    assert.ok(afterEnterMs + estimateSpeechDuration('W') >= 717 + 300);
    assert.equal(estimateSpeechDuration('w'), estimateSpeechDuration('W'));
  });

  it('never decreases as text grows, through a W spelled alone', () => {
    for (const sample of ['WORLD', 'SAY W, WAIT', 'W W WWW WOW W', 'HOW WILL WE W']) {
      let previous = 0;
      for (let i = 1; i <= sample.length; i++) {
        const next = estimateSpeechDuration(sample.slice(0, i));
        assert.ok(next >= previous, sample.slice(0, i));
        previous = next;
      }
    }
  });
});

describe('longestPauseMs', () => {
  it('is 0 for a line without marks', () => {
    assert.equal(longestPauseMs(''), 0);
    assert.equal(longestPauseMs('HELLO THERE 12345'), 0);
  });

  it('grows with every mark in a run', () => {
    assert.ok(longestPauseMs('A ,, B') > longestPauseMs('A , B'));
    assert.ok(longestPauseMs('A ' + '.'.repeat(40) + ' B') > longestPauseMs('A ' + '.'.repeat(20) + ' B'));
  });

  it('treats spaces as part of a run, letters and digits as its end', () => {
    assert.equal(longestPauseMs('A , , , B'), longestPauseMs('A ,,, B'));
    assert.equal(longestPauseMs('A,B,C,1,2'), longestPauseMs('A, B'));
  });

  it('takes the longest run in the line', () => {
    assert.equal(longestPauseMs('A. B ... C, D'), longestPauseMs('X ... Y'));
  });

  it('covers every pause measured inside a line', () => {
    // [line, longest silence measured inside it (ms)]
    const measured = [
      ['ALEXANDER, YOU ARE GETTING ME TOO SHZSHI!${"? , PARITY WARNING....', 405],
      ['WELL, I THINK THAT... MAYBE YOU ARE RIGHT. OR MAYBE NOT!', 323],
      ['PARITY ERR ... 12345 ???', 304],
      ['WAIT... WHAT? REALLY! YES, NO, MAYBE.', 259],
      ['SO, TELL ME ABOUT YOUR PROBLEMS.', 160],
      ['A .. B', 147],
      ['A ... B', 280],
      ['A .... B', 405],
      ['A ..... B', 549],
      ['A ' + '.'.repeat(10) + ' B', 1197],
      ['A ' + '.'.repeat(20) + ' B', 2512],
      ['A ' + '.'.repeat(40) + ' B', 5155],
      ['A ' + '.'.repeat(100) + ' B', 13051],
      ['A ' + ','.repeat(100) + ' B', 13181],
      ['A' + ' ,'.repeat(30) + ' B', 3952],
      ['A ' + '?'.repeat(40) + ' B', 2653],
      ['A ' + '_.'.repeat(15) + ' B', 2880],
    ];
    for (const [line, ms] of measured) {
      assert.ok(longestPauseMs(line) >= ms, `${line}: ${longestPauseMs(line)} < ${ms}`);
    }
  });
});

// ---------------------------------------------------------------
// Visibility-aware waiting
// ---------------------------------------------------------------

describe('visibility-aware waits', () => {
  beforeEach(() => __resetForTest());
  afterEach(() => removeFakeDocument());

  it('work without a document (Node)', async () => {
    removeFakeDocument();
    await waitUntilVisible();
    const t0 = Date.now();
    await visibleDelay(30);
    assert.ok(Date.now() - t0 >= 25);
  });

  it('waitUntilVisible resolves only once the page is visible', async () => {
    const doc = installFakeDocument({ hidden: true });
    let resolved = false;
    const wait = waitUntilVisible().then(() => { resolved = true; });
    await tick(30);
    assert.equal(resolved, false);
    doc.setHidden(false);
    await wait;
    assert.equal(doc.listenerCount(), 0);
  });

  it('visibleDelay counts only visible time', async () => {
    const doc = installFakeDocument();
    let resolvedAt = 0;
    const t0 = Date.now();
    const wait = visibleDelay(200).then(() => { resolvedAt = Date.now(); });
    await tick(50);
    doc.setHidden(true);
    await tick(300);
    assert.equal(resolvedAt, 0, 'resolved while hidden');
    const shownAt = Date.now();
    doc.setHidden(false);
    await wait;
    assert.ok(resolvedAt - shownAt >= 100, `resumed for only ${resolvedAt - shownAt} ms`);
    assert.ok(resolvedAt - t0 >= 450);
    assert.equal(doc.listenerCount(), 0);
  });
});

// ---------------------------------------------------------------
// Runtime: sequencing, keystrokes, lifecycle (fake CI)
// ---------------------------------------------------------------

describe('speak() with a fake command interface', () => {
  beforeEach(() => __resetForTest());
  afterEach(() => {
    removeFakeDocument();
    __resetForTest();
  });

  it('types text with ci.sendKeyEvent and ends each line with Enter (257)', async () => {
    const ci = makeFakeCi();
    __setCIForTest(ci);
    await speak('Hello');
    assert.deepEqual(decodeEvents(ci.events), ['HELLO']);
    assert.deepEqual(ci.events.slice(-2), [[KEY_ENTER, true], [KEY_ENTER, false]]);
    // Every key goes down then up
    const codes = ci.events.filter(([, pressed]) => pressed).map(([code]) => code);
    assert.deepEqual(codes, [72, 69, 76, 76, 79, KEY_ENTER]);
    assert.equal(ci.events.length, 12);
  });

  it('wraps shifted punctuation in Shift down/up', async () => {
    const ci = makeFakeCi();
    __setCIForTest(ci);
    await speak('WHY? REALLY!');
    assert.deepEqual(decodeEvents(ci.events), ['WHY? REALLY!']);
    const question = ci.events.findIndex(([code, pressed]) => code === 47 && pressed);
    assert.deepEqual(ci.events.slice(question - 1, question + 3),
      [[KEY_LEFT_SHIFT, true], [47, true], [47, false], [KEY_LEFT_SHIFT, false]]);
    const bang = ci.events.findIndex(([code, pressed]) => code === 49 && pressed);
    assert.deepEqual(ci.events.slice(bang - 1, bang + 3),
      [[KEY_LEFT_SHIFT, true], [49, true], [49, false], [KEY_LEFT_SHIFT, false]]);
  });

  it('types the whole printable ASCII set faithfully', async () => {
    const ci = makeFakeCi();
    __setCIForTest(ci);
    const text = PRINTABLE_ASCII.join('').trim();
    await speak(text);
    assert.deepEqual(decodeEvents(ci.events), [text.toUpperCase()]);
    for (const [code] of ci.events) {
      assert.ok(code < 256 || code === KEY_ENTER || code === KEY_LEFT_SHIFT, String(code));
    }
  });

  it('runs overlapping calls strictly in order without interleaving keys', async () => {
    const ci = makeFakeCi();
    __setCIForTest(ci);
    const calls = [speak('AAAA'), speak('BBBB'), speak('C'), speak('DDDD')];
    await Promise.all(calls);
    assert.deepEqual(decodeEvents(ci.events), ['AAAA', 'BBBB', 'C', 'DDDD']);
  });

  it('speaks multi-line text one line at a time', async () => {
    const ci = makeFakeCi();
    __setCIForTest(ci);
    await speak('PARITY ERR ... 123 ???\nPARITY ERR ... RECOVERED\nPARITY');
    assert.deepEqual(decodeEvents(ci.events), ['PARITY ERR ... 123 ???', 'PARITY ERR ... RECOVERED', 'PARITY']);
  });

  it('splits long text into lines of at most 200 characters', async () => {
    const ci = makeFakeCi();
    __setCIForTest(ci);
    const text = prose(300);
    await speak(text);
    const lines = decodeEvents(ci.events);
    assert.equal(lines.length, 2);
    lines.forEach((line) => assert.ok(line.length <= MAX_LINE_CHARS));
    assert.equal(lines.join(' '), text);
  });

  it('caps a call at MAX_SPOKEN_CHARS', async () => {
    const ci = makeFakeCi();
    await quietly(async () => {
      __setCIForTest(ci);
      await speak(prose(5000));
    });
    const lines = decodeEvents(ci.events);
    assert.ok(lines.join(' ').length <= MAX_SPOKEN_CHARS);
    assert.ok(lines.length >= 3);
  });

  it('shares the cap with { continuation: true } calls only', async () => {
    const ci = makeFakeCi();
    await quietly(async () => {
      __setCIForTest(ci);
      await speak(prose(5000));
      await speak('MORE', { continuation: true });
    });
    assert.ok(!decodeEvents(ci.events).includes('MORE'));
    await speak('FRESH');
    assert.equal(decodeEvents(ci.events).at(-1), 'FRESH');
    await speak('NEXT LINE', { continuation: true });
    assert.equal(decodeEvents(ci.events).at(-1), 'NEXT LINE');
  });

  it('never sends a bare EXIT line', async () => {
    const ci = makeFakeCi();
    __setCIForTest(ci);
    await speak('exit');
    await speak('Exit\nEXIT');
    assert.deepEqual(decodeEvents(ci.events), ['EXIT.', 'EXIT.', 'EXIT.']);
  });

  it('ignores empty and untypeable text', async () => {
    const ci = makeFakeCi();
    __setCIForTest(ci);
    await speak('');
    await speak('   \n  ');
    await speak(u(0x1f600));
    await speak(null);
    assert.deepEqual(ci.events, []);
  });

  it('keeps the chain going after a failed call', async () => {
    let failures = 0;
    const ci = makeFakeCi({
      onKey(code, pressed) {
        if (code === 66 && pressed && failures === 0) {
          failures++;
          throw new Error('emulator gone');
        }
      },
    });
    __setCIForTest(ci);
    const bad = speak('BAD');
    const good = speak('GOOD');
    await assert.rejects(bad, /emulator gone/);
    await good;
    assert.deepEqual(decodeEvents(ci.events), ['GOOD']);
  });

  it('releases Shift when a shifted key fails', async () => {
    const ci = makeFakeCi({
      onKey(code, pressed) {
        if (code === 47 && pressed) throw new Error('boom');
      },
    });
    __setCIForTest(ci);
    await assert.rejects(speak('?'), /boom/);
    assert.deepEqual(ci.events, [[KEY_LEFT_SHIFT, true], [KEY_LEFT_SHIFT, false]]);
  });

  it('queues calls made before TTS is ready and speaks them in order once ready', async () => {
    const ci = makeFakeCi();
    const early = speak('EARLY');
    const second = speak('SECOND');
    await tick(20);
    assert.equal(isTTSReady(), false);
    __setCIForTest(ci);
    const later = speak('LATER');
    await Promise.all([early, second, later]);
    assert.deepEqual(decodeEvents(ci.events), ['EARLY', 'SECOND', 'LATER']);
  });

  it('drops queued calls if initialization fails (no js-dos in Node)', async () => {
    let queued;
    const logged = await quietly(async () => {
      const init = initTTS();
      queued = speak('NEVER');
      assert.equal(await init, false);
      await queued;
    });
    assert.equal(isTTSReady(), false);
    assert.ok(logged.some(([level, message]) => level === 'error' && /Initialization failed/.test(message)));
  });

  it('does not type while the page is hidden', async () => {
    const doc = installFakeDocument({ hidden: true });
    const ci = makeFakeCi();
    __setCIForTest(ci);
    const done = speak('HI');
    await tick(30);
    assert.deepEqual(ci.events, []);
    doc.setHidden(false);
    await done;
    assert.deepEqual(decodeEvents(ci.events), ['HI']);
  });

  it('pauses mid-line when the page becomes hidden', async () => {
    let doc;
    const ci = makeFakeCi({
      onKey(code, pressed) {
        if (code === 72 && !pressed) doc.hidden = true; // hide right after "H"
      },
    });
    doc = installFakeDocument();
    __setCIForTest(ci);
    const done = speak('HI');
    await tick(40);
    assert.deepEqual(ci.events, [[72, true], [72, false]]);
    doc.setHidden(false);
    await done;
    assert.deepEqual(decodeEvents(ci.events), ['HI']);
  });

  it('shutdownTTS exits the emulator once and silences later calls', async () => {
    const ci = makeFakeCi();
    __setCIForTest(ci);
    await speak('ONE');
    await quietly(async () => {
      const first = shutdownTTS();
      const second = shutdownTTS();
      await Promise.all([first, second]);
      await shutdownTTS();
    });
    assert.equal(ci.exitCalls, 1);
    assert.equal(isTTSReady(), false);
    await speak('TWO');
    assert.deepEqual(decodeEvents(ci.events), ['ONE']);
  });

  it('shutdownTTS cuts an in-flight reply short', async () => {
    const ci = makeFakeCi();
    __setCIForTest(ci, { timeScale: 1 });
    const t0 = Date.now();
    const long = speak('HELLO THERE\nSECOND LINE');
    const queued = speak('QUEUED');
    await tick(120);
    await quietly(() => shutdownTTS());
    await Promise.all([long, queued]);
    assert.ok(Date.now() - t0 < 1000, 'speech kept waiting after shutdown');
    const typed = ci.events.filter(([code, pressed]) => pressed && code !== KEY_ENTER).length;
    assert.ok(typed > 0 && typed < 'HELLO THERE'.length, `typed ${typed} keys`);
    assert.ok(!ci.events.some(([code]) => code === KEY_ENTER));
  });

  it('shutdownTTS is safe when nothing was started', async () => {
    await quietly(() => shutdownTTS());
    assert.equal(isTTSReady(), false);
  });
});

// ---------------------------------------------------------------
// Typing cadence (real timers)
// ---------------------------------------------------------------

describe('typing cadence', () => {
  beforeEach(() => __resetForTest());
  afterEach(() => __resetForTest());

  it('holds and spaces plain keys no faster than the measured-safe cadence', async () => {
    // On the real bundle 5/5 and 8/8 typed every character intact;
    // 8/8 keeps one step of margin. Going faster needs new measurements.
    assert.ok(TYPING_CADENCE.holdMs >= 8 && TYPING_CADENCE.gapMs >= 8);
    const times = [];
    const ci = makeFakeCi({ onKey: (code, pressed) => times.push([performance.now(), code, pressed]) });
    __setCIForTest(ci, { timeScale: 1 });
    __setAudioActivityForTest(null);
    await speak('ABBA');
    const keys = times.filter(([, code]) => code !== KEY_ENTER);
    assert.equal(keys.length, 8);
    for (let i = 0; i + 1 < keys.length; i++) {
      const [t, , pressed] = keys[i];
      const span = keys[i + 1][0] - t;
      const min = pressed ? TYPING_CADENCE.holdMs : TYPING_CADENCE.gapMs;
      // setTimeout may fire up to 1 ms early
      assert.ok(span >= min - 1, `${pressed ? 'hold' : 'gap'} of ${span} ms`);
    }
  });
});

// ---------------------------------------------------------------
// Closed-loop pacing (fake speech detector)
// ---------------------------------------------------------------

describe('closed-loop pacing', () => {
  // Waits run at SCALE of real time; scripts and results are in unscaled ms.
  const SCALE = 0.1;
  const { startLevel, silenceMs, startTimeoutMs, pollMs } = SPEECH_PACING;
  const LOUD = 0.05;
  // Seven digits: an estimate of 4500 ms, typed in seven keys
  const LINE = '1234567';
  const ESTIMATE = estimateSpeechDuration(LINE);
  const clock = () => performance.now();

  /**
   * Fake detector playing `script(ms since the last Enter)` as the level.
   * The fake CI calls onEnter() for every Enter press.
   */
  function makeAudio(script, { available = () => true } = {}) {
    const audio = {
      enters: [],
      levelCalls: 0,
      onEnter() {
        audio.enters.push(clock());
      },
      sinceEnter() {
        return audio.enters.length ? (clock() - audio.enters.at(-1)) / SCALE : -1;
      },
      level() {
        audio.levelCalls++;
        const t = audio.sinceEnter();
        return t < 0 ? 0 : script(t, audio.enters.length - 1);
      },
      available,
    };
    return audio;
  }

  /** Fake CI + detector, ready to speak. */
  function setup(script, options) {
    const audio = makeAudio(script, options);
    const ci = makeFakeCi({
      onKey(code, pressed) {
        if (code === KEY_ENTER && pressed) audio.onEnter();
      },
    });
    ci.keyTimes = [];
    const send = ci.sendKeyEvent;
    ci.sendKeyEvent = (code, pressed) => {
      ci.keyTimes.push([clock(), code, pressed]);
      send(code, pressed);
    };
    __setCIForTest(ci, { timeScale: SCALE });
    __setAudioActivityForTest(audio);
    return { audio, ci };
  }

  /** Speak and report when the wait ended, in unscaled ms after Enter. */
  async function speakTimed(audio, text = LINE) {
    await speak(text);
    return (clock() - audio.enters.at(-1)) / SCALE;
  }

  const speech = (from, to) => (t) => (t >= from && t < to ? LOUD : 0);
  const timeouts = () => process.getActiveResourcesInfo().filter((name) => name === 'Timeout').length;

  beforeEach(() => __resetForTest());
  afterEach(() => {
    removeFakeDocument();
    __resetForTest();
  });

  it('uses calibrated constants that leave room for the longest pause', () => {
    // Longest pause measured in an ordinary line: 405 ms; margin >= 300 ms
    assert.ok(silenceMs >= 405 + 300 && silenceMs >= 500, 'SILENCE_MS too short');
    assert.ok(SPEECH_PACING.pauseMarginMs >= 300);
    assert.ok(startLevel > SPEECH_PACING.quietLevel);
    // Slowest start measured: 274 ms after Enter
    assert.ok(startTimeoutMs >= 4 * 274);
    assert.ok(pollMs > 0 && pollMs <= 30);
  });

  it('ends the wait soon after speech stops, well before the estimate', async () => {
    const { audio } = setup(speech(200, 1500));
    const waited = await speakTimed(audio);
    assert.ok(waited >= 1500 + silenceMs, `ended ${waited} ms after Enter, during the silence window`);
    assert.ok(waited < 1500 + silenceMs + 300, `ended ${waited} ms after Enter`);
    assert.ok(waited < ESTIMATE, 'no faster than the open-loop estimate');
  });

  it('does not end on pauses shorter than SILENCE_MS', async () => {
    const pause = silenceMs - 150;
    const { audio } = setup((t) => ((t >= 200 && t < 600) || (t >= 600 + pause && t < 1500) ? LOUD : 0));
    const waited = await speakTimed(audio);
    assert.ok(waited >= 1500 + silenceMs, `ended ${waited} ms after Enter, inside the pause`);
    assert.ok(waited < ESTIMATE, `ended ${waited} ms after Enter, at the estimate`);
  });

  it('waits out a run of marks that pauses longer than SILENCE_MS', async () => {
    // Measured: 'A', then 2.6 s of silence for the 20 commas, then 'B'
    const line = 'A ' + ','.repeat(20) + ' B';
    const estimate = estimateSpeechDuration(line);
    const quiet = longestPauseMs(line) + SPEECH_PACING.pauseMarginMs;
    assert.ok(quiet > silenceMs + 2000);
    const { audio, ci } = setup((t) => ((t >= 180 && t < 420) || (t >= 3060 && t < 3300) ? LOUD : 0));
    await speak(line + '\nNEXT');
    const firstEnter = audio.enters[0];
    const nextKey = ci.keyTimes.find(([t, code, pressed]) => t > firstEnter && pressed && code !== KEY_ENTER);
    const gap = (nextKey[0] - firstEnter) / SCALE;
    assert.ok(gap >= 3300 + quiet, `next line typed ${gap} ms after Enter, inside the pause`);
    assert.ok(gap < estimate + 300, `next line typed ${gap} ms after Enter`);
  });

  it('types the next line only after the previous one went quiet', async () => {
    const { audio, ci } = setup(speech(200, 1200));
    const t0 = clock();
    await speak('1234567\n7654321');
    assert.deepEqual(decodeEvents(ci.events), ['1234567', '7654321']);
    const firstEnter = audio.enters[0];
    const nextKey = ci.keyTimes.find(([t, code, pressed]) => t > firstEnter && pressed && code !== KEY_ENTER);
    const gap = (nextKey[0] - firstEnter) / SCALE;
    assert.ok(gap >= 1200 + silenceMs, `next line typed ${gap} ms after Enter`);
    assert.ok((clock() - t0) / SCALE < 2 * ESTIMATE, 'both lines waited the full estimate');
  });

  it('falls back to the estimate when no speech starts', async () => {
    const { audio } = setup(() => 0);
    const waited = await speakTimed(audio);
    assert.ok(waited >= ESTIMATE, `ended ${waited} ms after Enter`);
    // Polling stopped at the start timeout, long before the estimate ran out.
    // Node truncates the scaled 2.5 ms poll delay to 2 ms, so up to 100 polls
    // fit in the timeout; x1.5 for timers firing early on a fast runner, still
    // well under the 225 polls of polling until the estimate.
    const tick = Math.max(1, Math.trunc(pollMs * SCALE));
    const pollsAtTimeout = (startTimeoutMs * SCALE) / tick;
    const pollsAtEstimate = (ESTIMATE * SCALE) / tick;
    assert.ok(pollsAtTimeout * 1.5 < pollsAtEstimate, 'the bound cannot tell the two apart');
    assert.ok(audio.levelCalls <= pollsAtTimeout * 1.5, `${audio.levelCalls} polls`);
  });

  it('falls back to the estimate when the AudioContext is not running', async () => {
    const { audio } = setup(speech(200, 1000), { available: () => false });
    const waited = await speakTimed(audio);
    assert.ok(waited >= ESTIMATE, `ended ${waited} ms after Enter`);
    assert.equal(audio.levelCalls, 0, 'polled a suspended context');
  });

  it('falls back to the estimate without a detector', async () => {
    const { audio } = setup(speech(200, 1000));
    __setAudioActivityForTest(null);
    const waited = await speakTimed(audio);
    assert.ok(waited >= ESTIMATE, `ended ${waited} ms after Enter`);
  });

  it('caps the wait at the estimate when speech never stops', async () => {
    const { audio } = setup(() => LOUD);
    const waited = await speakTimed(audio);
    assert.ok(waited >= ESTIMATE, `ended ${waited} ms after Enter`);
    assert.ok(waited < ESTIMATE + 400, `ended ${waited} ms after Enter`);
  });

  it('freezes the quiet count while hidden and needs a fresh window once visible', async () => {
    const doc = installFakeDocument();
    const { audio } = setup(speech(200, 1000));
    let resolvedAt = 0;
    const done = speak(LINE).then(() => { resolvedAt = clock(); });
    while (audio.sinceEnter() < 1000 + silenceMs / 2) await tick(1);
    doc.setHidden(true); // half the silence window has passed
    const pollsWhenHidden = audio.levelCalls;
    await tick(3000 * SCALE);
    assert.equal(resolvedAt, 0, 'ended while hidden');
    assert.ok(audio.levelCalls <= pollsWhenHidden + 1, 'polled while hidden');
    const shownAt = clock();
    doc.setHidden(false);
    await done;
    const afterShown = (resolvedAt - shownAt) / SCALE;
    assert.ok(afterShown >= silenceMs, `ended ${afterShown} ms after the page came back`);
    assert.ok(afterShown < silenceMs + 300, `ended ${afterShown} ms after the page came back`);
    assert.equal(doc.listenerCount(), 0);
  });

  it('counts the estimate cap in visible time only', async () => {
    const doc = installFakeDocument();
    const { audio } = setup(() => 0);
    let resolvedAt = 0;
    const done = speak(LINE).then(() => { resolvedAt = clock(); });
    while (audio.sinceEnter() < 500) await tick(1);
    doc.setHidden(true);
    const hiddenAt = clock();
    await tick(ESTIMATE * SCALE);
    assert.equal(resolvedAt, 0, 'the cap ran while hidden');
    const hiddenMs = (clock() - hiddenAt) / SCALE;
    doc.setHidden(false);
    await done;
    const waited = (resolvedAt - audio.enters.at(-1)) / SCALE;
    assert.ok(waited >= ESTIMATE + hiddenMs, `ended ${waited} ms after Enter (${hiddenMs} ms hidden)`);
  });

  it('shutdownTTS ends a closed-loop wait at once', async () => {
    const { audio } = setup(() => LOUD);
    const done = speak(LINE);
    while (audio.sinceEnter() < 500) await tick(1);
    const t0 = clock();
    await quietly(() => shutdownTTS());
    await done;
    assert.ok(clock() - t0 < 50, `took ${clock() - t0} ms`);
    const polls = audio.levelCalls;
    await tick(50);
    assert.equal(audio.levelCalls, polls, 'kept polling after shutdown');
  });

  it('stops polling and leaves no timers behind', async () => {
    const { audio } = setup(speech(200, 800));
    const before = timeouts();
    await speakTimed(audio);
    assert.equal(timeouts(), before, 'a timer outlived the wait');
    const polls = audio.levelCalls;
    assert.ok(polls > 0);
    await tick(30);
    assert.equal(audio.levelCalls, polls, 'polled while idle');
  });
});

describe('TTS class', () => {
  beforeEach(() => __resetForTest());
  afterEach(() => __resetForTest());

  it('passes speak() options through to the JS-DOS voice', async () => {
    const ci = makeFakeCi();
    const tts = new TTS();
    tts.initialized = true;
    tts.useJsDos = true;
    await quietly(async () => {
      __setCIForTest(ci);
      await tts.speak(prose(5000));
      await tts.speak('MORE', { continuation: true });
    });
    assert.ok(!decodeEvents(ci.events).includes('MORE'), 'continuation option was not passed through');
    await tts.speak('NEW REPLY');
    assert.equal(decodeEvents(ci.events).at(-1), 'NEW REPLY');
  });

  it('shutdown() stops the emulator and later speech', async () => {
    const ci = makeFakeCi();
    const tts = new TTS();
    tts.initialized = true;
    tts.useJsDos = true;
    __setCIForTest(ci);
    await quietly(() => tts.shutdown());
    assert.equal(ci.exitCalls, 1);
    await tts.speak('AFTER');
    assert.deepEqual(ci.events, []);
    await quietly(() => tts.shutdown());
    assert.equal(ci.exitCalls, 1);
  });
});
