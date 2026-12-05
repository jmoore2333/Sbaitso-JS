/**
 * JS-DOS TTS - Authentic SBTALKER voice via hidden DOSBox
 *
 * Uses SPKLOOP.COM to receive keystrokes and call SBTALKER.EXE
 * for 100% authentic Dr. Sbaitso voice synthesis.
 *
 * Uses JS-DOS v8 API with event-based CI access.
 *
 * Text reaches DOS only through the command interface (ci.sendKeyEvent).
 * No DOM keyboard events are dispatched: js-dos unlocks its AudioContext on
 * the first document keydown, and a synthetic one would use up that one-shot
 * listener without user activation, leaving keyboard-only users silent.
 *
 * Pacing is closed loop where the browser allows it: an analyser on the
 * js-dos audio output (audio-activity.js) tells when SBTALKER has finished a
 * line, so the next line is typed only after the speech, and the input
 * unlocks soon after it. The open-loop estimate stays as the cap and the
 * fallback (see waitForSpeechEnd).
 *
 * The pure helpers (normalizeForSbtalker, toKeySequence, chunkLine,
 * planUtterance, estimateSpeechDuration, longestPauseMs) touch no browser
 * APIs and are unit-tested in Node.
 */

import { BUNDLE_URL, JSDOS_PATH_PREFIX } from './jsdos-config.js';
import {
  audioActivity,
  createSpeechEndTracker,
  installAudioTap,
  releaseAudioTap,
} from './audio-activity.js';

// ================================================================
// Key codes and limits
// ================================================================

/** js-dos key code for Enter (GLFW numbering, js-dos KBD_enter). */
export const KEY_ENTER = 257;

/** js-dos key code for the left Shift key (js-dos KBD_leftshift). */
export const KEY_LEFT_SHIFT = 340;

/**
 * Longest line typed into SPKLOOP. Its DOS buffer holds 253 characters and
 * DOS beeps (blocking later replies) for every key past that; 200 leaves room.
 */
export const MAX_LINE_CHARS = 200;

/**
 * Most characters spoken per speak() call, or per reply when follow-up lines
 * pass { continuation: true }. At ~100 ms per character this caps one reply
 * at roughly a minute of speech, so a giant paste cannot lock the UI for
 * minutes. The longest canned reply (HELP page 1, 566 chars) fits.
 */
export const MAX_SPOKEN_CHARS = 600;

// Typing cadence (ms). Plain keys: 8 ms hold, 8 ms gap (was 20/30).
// Measured on the real bundle, 20 rounds each of a 200-character line of
// letters, digits and shifted marks, the greeting and nine single letters,
// read back from the DOS screen: 5/5 and 8/8 typed every character
// intact, and 8/8 stayed intact with the page CPU-throttled 4x and with a
// second emulator speaking; 8/8 keeps one step of margin. Shift gets its
// own settle time on each side of the key.
const KEY_HOLD_MS = 8;
const KEY_GAP_MS = 8;
const SHIFT_SETTLE_MS = 20;
const ENTER_HOLD_MS = 50;
const ENTER_GAP_MS = 100;

/** The typing cadence, for tests and diagnostics. */
export const TYPING_CADENCE = Object.freeze({
  holdMs: KEY_HOLD_MS,
  gapMs: KEY_GAP_MS,
  shiftSettleMs: SHIFT_SETTLE_MS,
  enterHoldMs: ENTER_HOLD_MS,
  enterGapMs: ENTER_GAP_MS,
});

// Speech-length model (ms), see estimateSpeechDuration().
const SPEECH_OVERHEAD_MS = 300;
const MS_PER_CHAR = 100;
const MS_PER_DIGIT = 600;
const MS_PER_COMMA = 250;
const MS_PER_ELLIPSIS = 400;
const MS_PER_EXTRA_DOT = 50;
const MS_PER_SPELLED_W = 500;
const MIN_SPEECH_MS = 500;

// Symbols SBTALKER reads aloud as words, with their cost (replaces
// MS_PER_CHAR). Measured from Enter to end of audio for each symbol on its
// own: '@' 0.3 s up to '^' 1.3 s. '$' is silent alone but lengthens an amount
// such as "$5". Every other symbol is silent, so it keeps the prose rate.
const SPOKEN_SYMBOL_MS = new Map([
  ['"', 500], ['#', 600], ['$', 500], ['%', 600], ['&', 500], ['(', 1100],
  [')', 1000], ['*', 600], ['+', 500], ['=', 600], ['@', 400], ['^', 1300],
]);

// Silent pauses inside a line, see longestPauseMs(). SBTALKER pauses for
// every mark in a run and a run can be any length, so the bound grows with
// it: up to ~132 ms per mark measured (table below).
const PAUSE_BASE_MS = 50;
const MS_PER_PAUSE_MARK = 140;

// Closed-loop pacing, see waitForSpeechEnd(). Levels are the RMS of the
// analyser window (2048 samples, ~43 ms) on the js-dos output. Measured on
// the real bundle (headless Chromium, 48 kHz, 20/30 typing, from Enter):
//   between lines              0.0 exactly (digital silence)
//   speech start (>= 0.01)     158-274 ms over 95 lines; slowest
//                              '14581 99999 31337'
//   longest pause, ordinary    405 ms meltdown line ('!${"? ,'), 323 ms
//   lines                      196-char prose with '...', 304 ms
//                              'PARITY ERR ... 12345 ???', 160 ms ', '
//   pause per mark in a run    ~132 ms '.' ',' (100 commas: 13.2 s),
//                              ~67 ms '?' ';' "'" '_', 0 for '!' ':' '-'
// SILENCE_MS = 405 + 345 margin; a line whose run of marks can pause
// longer waits longestPauseMs() + PAUSE_MARGIN_MS. START_TIMEOUT_MS is 7x
// the slowest start (a line opening with a long run starts later and
// falls back to the estimate).
const START_LEVEL = 0.01;
const QUIET_LEVEL = 0.001;
const SILENCE_MS = 750;
const PAUSE_MARGIN_MS = 300;
const START_TIMEOUT_MS = 2000;
const POLL_MS = 25;

/** The closed-loop pacing constants, for tests and diagnostics. */
export const SPEECH_PACING = Object.freeze({
  startLevel: START_LEVEL,
  quietLevel: QUIET_LEVEL,
  silenceMs: SILENCE_MS,
  pauseMarginMs: PAUSE_MARGIN_MS,
  startTimeoutMs: START_TIMEOUT_MS,
  pollMs: POLL_MS,
});

const CI_TIMEOUT_MS = 30000;
const BOOT_SETTLE_MS = 5000;
const EXIT_TIMEOUT_MS = 3000;

// ================================================================
// Text -> keystrokes (pure)
// ================================================================

/**
 * @typedef {Object} KeyStroke
 * @property {number} code - js-dos key code (always < 128)
 * @property {boolean} shift - Hold Shift while pressing the key
 */

// US layout. Shifted characters are typed as Shift + the base key.
const UNSHIFTED_KEYS = {
  ' ': 32, "'": 39, ',': 44, '-': 45, '.': 46, '/': 47,
  ';': 59, '=': 61, '[': 91, '\\': 92, ']': 93, '`': 96,
};
const SHIFTED_KEYS = {
  '!': 49, '@': 50, '#': 51, '$': 52, '%': 53, '^': 54, '&': 55,
  '*': 56, '(': 57, ')': 48, '_': 45, '+': 61, '{': 91, '}': 93,
  '|': 92, ':': 59, '"': 39, '<': 44, '>': 46, '?': 47, '~': 96,
};

/** Every printable ASCII character -> the keystroke that types it. */
const KEY_TABLE = (() => {
  const table = new Map();
  for (let i = 0; i < 26; i++) {
    // Letters are sent unshifted, exactly as before; SBTALKER is case-blind.
    const stroke = Object.freeze({ code: 65 + i, shift: false });
    table.set(String.fromCharCode(65 + i), stroke);
    table.set(String.fromCharCode(97 + i), stroke);
  }
  for (let i = 0; i <= 9; i++) {
    table.set(String(i), Object.freeze({ code: 48 + i, shift: false }));
  }
  for (const [char, code] of Object.entries(UNSHIFTED_KEYS)) {
    table.set(char, Object.freeze({ code, shift: false }));
  }
  for (const [char, code] of Object.entries(SHIFTED_KEYS)) {
    table.set(char, Object.freeze({ code, shift: true }));
  }
  return table;
})();

// Typography that NFKD leaves alone, mapped to what SBTALKER can read.
const TYPOGRAPHY = [
  [/[\u2018\u2019\u201A\u201B\u2032\u2035]/g, "'"],
  [/[\u201C\u201D\u201E\u201F\u2033\u2036\u00AB\u00BB]/g, '"'],
  [/\u2026/g, '...'],
  [/\s*[\u2012\u2013\u2014\u2015]\s*/g, ', '],
  [/[\u2010\u2011\u2212]/g, '-'],
];

// Latin letters that NFKD does not decompose (sharp s, ae, oe, o/l/d with
// stroke, eth, thorn, dotless i).
const TRANSLITERATIONS = {
  '\u00DF': 'ss',
  '\u00E6': 'ae', '\u00C6': 'AE', '\u0153': 'oe', '\u0152': 'OE', '\u00F8': 'o', '\u00D8': 'O',
  '\u0142': 'l', '\u0141': 'L', '\u0111': 'd', '\u0110': 'D', '\u00F0': 'd', '\u00D0': 'D',
  '\u00FE': 'th', '\u00DE': 'TH', '\u0131': 'i',
};

/**
 * Reduce arbitrary text to what can be typed into SPKLOOP: uppercase
 * printable ASCII, one spoken line per '\n'. Accents are stripped (NFKD),
 * curly quotes become straight, en/em dashes become ', ', the ellipsis
 * character becomes '...', and anything else without a key is dropped.
 *
 * @param {*} text - Text to normalize (null/undefined -> '')
 * @returns {string} Normalized text; lines are trimmed with single spaces
 */
export function normalizeForSbtalker(text) {
  if (text === null || text === undefined) return '';
  let s = String(text);
  for (const [pattern, replacement] of TYPOGRAPHY) {
    s = s.replace(pattern, replacement);
  }
  s = s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/\u2044/g, '/');
  s = s.replace(/\r\n?|[\u0085\u2028\u2029]/g, '\n').replace(/[^\S\n]+/g, ' ');
  s = s.replace(/[^\x00-\x7F]/g, (char) => TRANSLITERATIONS[char] || '');
  s = s.toUpperCase();
  s = Array.from(s).filter((char) => char === '\n' || KEY_TABLE.has(char)).join('');
  return s
    .split('\n')
    .map((line) => line.replace(/ {2,}/g, ' ').trim())
    .join('\n');
}

/**
 * Map text to keystrokes, one per typeable character. Characters without a
 * key (including '\n'; lines are typed separately) are dropped, so no code
 * derived from the text can reach the emulator's special keys (>= 256).
 * Callers normally pass normalizeForSbtalker() output.
 *
 * @param {string} text
 * @returns {KeyStroke[]}
 */
export function toKeySequence(text) {
  const strokes = [];
  for (const char of String(text ?? '')) {
    const stroke = KEY_TABLE.get(char);
    if (stroke) strokes.push(stroke);
  }
  return strokes;
}

/**
 * Split a line into chunks of at most maxChars, breaking at the last space
 * (dropped) or comma (kept) that fits, or hard-splitting a word that is
 * longer than maxChars. No non-space character is lost.
 *
 * @param {string} line
 * @param {number} [maxChars=MAX_LINE_CHARS]
 * @returns {string[]} Trimmed, non-empty chunks in speaking order
 */
export function chunkLine(line, maxChars = MAX_LINE_CHARS) {
  const chunks = [];
  let rest = String(line ?? '').trim();
  while (rest.length > maxChars) {
    const space = rest.lastIndexOf(' ', maxChars);
    const comma = rest.lastIndexOf(',', maxChars - 1);
    let cut = maxChars;
    if (comma >= 0 && comma + 1 > space) {
      cut = comma + 1;
    } else if (space > 0) {
      cut = space;
    }
    const chunk = rest.slice(0, cut).trim();
    if (chunk) chunks.push(chunk);
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

/**
 * Never send a line that is exactly EXIT: an older SPKLOOP.COM (e.g. a
 * cached bundle) quits on that, ending speech for the session.
 *
 * @param {string} line
 * @returns {string} The line, with '.' appended if it reads EXIT
 */
export function guardExit(line) {
  const trimmed = String(line ?? '').trim();
  return /^exit$/i.test(trimmed) ? trimmed + '.' : line;
}

/**
 * Cut a line to at most maxChars, at a word boundary when there is one.
 * @param {string} line
 * @param {number} maxChars
 * @returns {string}
 */
function truncateAtWord(line, maxChars) {
  if (line.length <= maxChars) return line;
  const space = line.lastIndexOf(' ', maxChars);
  return (space > 0 ? line.slice(0, space) : line.slice(0, maxChars)).trim();
}

/**
 * Plan what one speak() call types into SPKLOOP: normalized, non-empty
 * lines, each split to MAX_LINE_CHARS, capped at `budget` characters in
 * total, with no line reading EXIT.
 *
 * @param {*} text - Text to speak; may contain several lines
 * @param {number} [budget=MAX_SPOKEN_CHARS] - Characters still allowed
 * @returns {{lines: string[], used: number, truncated: boolean}}
 *   lines to type in order, characters of budget consumed, and whether
 *   text was cut to fit the budget
 */
export function planUtterance(text, budget = MAX_SPOKEN_CHARS) {
  const lines = [];
  let used = 0;
  let truncated = false;
  for (const fullLine of normalizeForSbtalker(text).split('\n')) {
    if (!fullLine) continue;
    const remaining = budget - used;
    if (remaining <= 0) {
      truncated = true;
      break;
    }
    let line = fullLine;
    if (line.length > remaining) {
      line = truncateAtWord(line, remaining);
      truncated = true;
    }
    for (const chunk of chunkLine(line)) {
      lines.push(guardExit(chunk));
    }
    used += line.length;
    if (truncated) break;
  }
  return { lines, used, truncated };
}

/**
 * Estimate how long SBTALKER takes to speak one line, measured from Enter.
 * Open-loop: nothing reports when speech ends, so this errs long. If it runs
 * short, SPKLOOP is still inside the speak call while the next line is typed;
 * the BIOS buffer holds only 15 keys and the rest of that line is lost.
 * Prose runs ~100 ms per character; digits are read one by one at
 * ~0.5-0.6 s each; symbols SBTALKER reads aloud, such as '(' and '%', cost
 * up to ~1.3 s; commas and '...' add pauses; a W standing alone is spelled.
 * The estimate never shrinks as text grows.
 *
 * @param {string} text - Line being spoken
 * @returns {number} Estimated duration in milliseconds
 */
export function estimateSpeechDuration(text) {
  const s = String(text ?? '');
  let ms = speechMsUnfloored(s);
  // 'W' alone is spelled but 'WO' is not, so a line gets at least the
  // estimate of its start up to any W that opens a word. The character
  // before the W is matched, not looked behind at: Safari before 16.4
  // cannot parse a lookbehind, and one such regex stops the app loading.
  for (const match of s.matchAll(/(^|[^A-Z0-9])W(?=[A-Z0-9])/gi)) {
    const index = match.index + match[1].length; // The W itself
    ms = Math.max(ms, speechMsUnfloored(s.slice(0, index + 1)));
  }
  return Math.max(MIN_SPEECH_MS, ms);
}

/**
 * The speech-length model behind estimateSpeechDuration(), without its
 * floor and without the rule that keeps it from shrinking.
 * @param {string} s - Line being spoken
 * @returns {number} Milliseconds
 */
function speechMsUnfloored(s) {
  let ms = SPEECH_OVERHEAD_MS;
  for (const char of s) {
    if (char >= '0' && char <= '9') ms += MS_PER_DIGIT;
    else ms += SPOKEN_SYMBOL_MS.get(char) ?? MS_PER_CHAR;
  }
  ms += (s.match(/,/g) || []).length * MS_PER_COMMA;
  ms += (s.match(/\.{2,}/g) || []).length * MS_PER_ELLIPSIS;
  // A run of dots pauses ~130 ms per dot, more than the prose rate; past
  // the ellipsis allowance that adds up (20 dots: 2.5 s of silence).
  for (const run of s.match(/\.{4,}/g) || []) ms += (run.length - 3) * MS_PER_EXTRA_DOT;
  // A W standing alone is spelled "double-u", ~600 ms ('W W W W W W W W':
  // 5.1 s), at the end of a line too: the name prompt speaks each typed
  // letter as a line of its own, and 'W' alone ends 717 ms after Enter.
  // (No lookbehind, see estimateSpeechDuration.)
  ms += (s.match(/(?:^|[^A-Z0-9])W(?![A-Z0-9])/gi) || []).length * MS_PER_SPELLED_W;
  return ms;
}

/**
 * Upper bound on the longest silence SBTALKER leaves inside a line. Marks
 * (anything but letters, digits and spaces) pause, a run of them pauses
 * for the whole run, and spaces do not end a run: 'A , , , B' pauses as
 * long as 'A ,,, B'. Lines without marks pause only briefly (~110 ms).
 *
 * @param {string} text - Line being spoken
 * @returns {number} Milliseconds; 0 when the line has no marks
 */
export function longestPauseMs(text) {
  let longest = 0;
  for (const run of String(text ?? '').toUpperCase().match(/[^A-Z0-9]+/g) || []) {
    const marks = run.replace(/ /g, '').length;
    if (marks > 0) longest = Math.max(longest, PAUSE_BASE_MS + marks * MS_PER_PAUSE_MARK);
  }
  return longest;
}

// ================================================================
// Runtime state
// ================================================================

let dosCI = null;      // js-dos command interface
let dosProps = null;   // Value returned by Dos(), used for stop()
let container = null;  // Hidden element hosting DOSBox
/** @type {'idle'|'initializing'|'ready'|'failed'|'shutdown'} */
let status = 'idle';
let initGeneration = 0; // Bumped by every init and shutdown; stale boots bail out
let initPromise = null;
let shutdownPromise = null;
let readyWaiters = [];
let speakChain = Promise.resolve();
let replyBudget = MAX_SPOKEN_CHARS;
let timeScale = 1;     // Test hook: 0 makes every wait immediate
let activity = audioActivity; // Speech detector; tests swap in a fake
const pendingWaits = new Set(); // Finishers of waits that shutdown cuts short

/**
 * Utility delay function
 * @param {number} ms
 * @returns {Promise<void>}
 */
function delay(ms) {
  const scaled = ms * timeScale;
  if (scaled <= 0) return Promise.resolve(); // tests only (timeScale 0)
  return new Promise((resolve) => setTimeout(resolve, scaled));
}

/**
 * Run a teardown step, giving up on it after EXIT_TIMEOUT_MS. Errors
 * (synchronous or not) are logged, never thrown.
 * @param {function(): *} step
 * @returns {Promise<void>}
 */
async function teardownStep(step) {
  let timer;
  try {
    await Promise.race([
      Promise.resolve().then(step),
      new Promise((resolve) => { timer = setTimeout(resolve, EXIT_TIMEOUT_MS); }),
    ]);
  } catch (error) {
    console.warn('[JS-DOS TTS] Shutdown error:', error);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Exit the emulator and unmount the js-dos player.
 * @param {Object|null} ci - Command interface (ci.exit() stops DOSBox)
 * @param {Object|null} props - Dos() result (stop() also removes its
 *   keyboard listeners and closes its AudioContext)
 * @param {HTMLElement|null} element - Container to remove afterwards
 * @returns {Promise<void>}
 */
async function teardown(ci, props, element) {
  if (ci && typeof ci.exit === 'function') {
    await teardownStep(() => ci.exit());
  }
  if (props && typeof props.stop === 'function') {
    await teardownStep(() => props.stop());
  }
  if (element) element.remove();
}

/** @returns {Document|null} The document, or null outside a browser. */
function getDocument() {
  return typeof document === 'undefined' ? null : document;
}

/**
 * Resolve once the page is visible: immediately if it already is (or
 * outside a browser), otherwise on the next visibilitychange to visible.
 * @returns {Promise<void>}
 */
export function waitUntilVisible() {
  const doc = getDocument();
  if (!doc || !doc.hidden) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      doc.removeEventListener('visibilitychange', onChange);
      pendingWaits.delete(finish);
      resolve();
    };
    const onChange = () => {
      if (!doc.hidden) finish();
    };
    doc.addEventListener('visibilitychange', onChange);
    pendingWaits.add(finish);
  });
}

/**
 * Wait until ms of *visible* time has passed. js-dos pauses the emulator
 * while the page is hidden, which pauses SBTALKER mid-sentence, so the
 * speech clock has to stop with it. Outside a browser this is a plain delay.
 * shutdownTTS() ends pending waits early.
 * @param {number} ms
 * @returns {Promise<void>}
 */
export function visibleDelay(ms) {
  const doc = getDocument();
  const isHidden = () => Boolean(doc && doc.hidden);
  return new Promise((resolve) => {
    let remaining = Math.max(0, ms * timeScale);
    let timer = null;
    let startedAt = 0;
    const finish = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      if (doc) doc.removeEventListener('visibilitychange', onChange);
      pendingWaits.delete(finish);
      resolve();
    };
    const start = () => {
      startedAt = Date.now();
      timer = setTimeout(finish, remaining);
    };
    const onChange = () => {
      if (isHidden() && timer !== null) {
        clearTimeout(timer);
        timer = null;
        remaining = Math.max(0, remaining - (Date.now() - startedAt));
      } else if (!isHidden() && timer === null) {
        start();
      }
    };
    if (doc) doc.addEventListener('visibilitychange', onChange);
    pendingWaits.add(finish);
    if (!isHidden()) start();
  });
}

/** @returns {number} Milliseconds on a monotonic clock */
function now() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

/**
 * Wait until SBTALKER has finished speaking a line that was just entered.
 *
 * Closed loop when the audio tap works: once speech has started, the line
 * is over after continuous quiet longer than any pause it can hold:
 * SILENCE_MS, or longestPauseMs(line) + PAUSE_MARGIN_MS when a long run of
 * marks pauses longer. Quiet counts only while the page is visible and the
 * AudioContext runs, and starts afresh when the page comes back (js-dos
 * paused the emulator, which sounds like silence).
 * The open-loop estimate, in visible time, caps the wait, so the worst case
 * is the old timed pacing. It is also the fallback when there is no tap,
 * when the context is not running as the line starts (keyboard-only boot
 * before the first key), or when no speech starts within START_TIMEOUT_MS.
 * Polls only while waiting; shutdownTTS() ends the wait at once.
 *
 * @param {string} line - The line just typed (sets the estimate)
 * @returns {Promise<void>}
 */
function waitForSpeechEnd(line) {
  const estimateMs = estimateSpeechDuration(line);
  const detector = activity;
  if (!detector || !detector.available()) return visibleDelay(estimateMs);

  const doc = getDocument();
  const isHidden = () => Boolean(doc && doc.hidden);
  const capMs = estimateMs * timeScale;
  const pollMs = Math.max(1, POLL_MS * timeScale);
  const silenceMs = Math.max(SILENCE_MS, longestPauseMs(line) + PAUSE_MARGIN_MS);
  const tracker = createSpeechEndTracker({
    startLevel: START_LEVEL,
    quietLevel: QUIET_LEVEL,
    silenceMs: silenceMs * timeScale,
    startTimeoutMs: START_TIMEOUT_MS * timeScale,
  });

  return new Promise((resolve) => {
    let bankedMs = 0;                       // Visible time before the current stretch
    let shownAt = isHidden() ? null : now(); // Start of the current visible stretch
    let capTimer = null;
    let pollTimer = null;
    const visibleMs = () => bankedMs + (shownAt === null ? 0 : now() - shownAt);
    const stopTimers = () => {
      clearTimeout(capTimer);
      clearTimeout(pollTimer);
      capTimer = null;
      pollTimer = null;
    };
    const finish = () => {
      stopTimers();
      if (doc) doc.removeEventListener('visibilitychange', onChange);
      pendingWaits.delete(finish);
      resolve();
    };
    const poll = () => {
      pollTimer = null;
      const countable = !isHidden() && detector.available();
      const phase = tracker.update(visibleMs(), detector.level(), countable);
      if (phase === 'ended') finish();
      else if (phase !== 'no-start') pollTimer = setTimeout(poll, pollMs);
    };
    const run = () => {
      capTimer = setTimeout(finish, Math.max(0, capMs - visibleMs()));
      poll();
    };
    const onChange = () => {
      if (isHidden() && shownAt !== null) {
        bankedMs += now() - shownAt;
        shownAt = null;
        stopTimers();
      } else if (!isHidden() && shownAt === null) {
        shownAt = now();
        tracker.restartQuiet();
        run();
      }
    };
    if (doc) doc.addEventListener('visibilitychange', onChange);
    pendingWaits.add(finish);
    if (shownAt !== null) run();
  });
}

/** Resolve everyone waiting for readiness. */
function settleReadyWaiters(ok) {
  const waiters = readyWaiters;
  readyWaiters = [];
  waiters.forEach((resolve) => resolve(ok));
}

// ================================================================
// Lifecycle
// ================================================================

/**
 * Initialize JS-DOS with SPKLOOP
 * @returns {Promise<boolean>} True if initialization successful
 */
export function initTTS() {
  if (status === 'ready') return Promise.resolve(true);
  if (status === 'initializing') return initPromise;
  status = 'initializing';
  shutdownPromise = null;
  initPromise = startEmulator(++initGeneration);
  return initPromise;
}

/**
 * Boot the hidden DOSBox and wait for SPKLOOP.
 * @param {number} generation - initGeneration this boot belongs to
 * @returns {Promise<boolean>}
 */
async function startEmulator(generation) {
  // False once shutdownTTS() (or a newer init) has superseded this boot
  const isCurrent = () => generation === initGeneration && status === 'initializing';
  let ci = null;
  let props = null;
  let element = null;

  console.log('[JS-DOS TTS] Initializing...');
  // Before Dos(): js-dos creates its audio node while the emulator starts
  installAudioTap();
  try {
    // Wait for Dos to be available (loaded from CDN)
    if (typeof Dos === 'undefined') {
      throw new Error('JS-DOS library not loaded');
    }

    // Hidden but still functional - DOSBox needs some size to render
    element = document.createElement('div');
    element.id = 'dos-container';
    element.style.cssText = 'position:fixed;bottom:0;right:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;';
    document.body.appendChild(element);
    container = element;

    // Wait for CI to be ready via event
    ci = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('JS-DOS CI timeout'));
      }, CI_TIMEOUT_MS);

      props = Dos(element, {
        url: BUNDLE_URL,
        pathPrefix: JSDOS_PATH_PREFIX,
        autoStart: true,
        onEvent: (event, ciArg) => {
          if (event === 'ci-ready') {
            clearTimeout(timeout);
            resolve(ciArg);
          }
        },
      });
      dosProps = props;
    });

    if (!isCurrent()) {
      // shutdownTTS() ran while DOSBox was booting; it may not have seen ci
      await teardown(ci, null, null);
      return false;
    }

    dosCI = ci;
    if (typeof dosCI.unmute === 'function') {
      dosCI.unmute();
    }

    // dosbox.conf's autoexec starts SBTALKER and SPKLOOP; give them time
    console.log('[JS-DOS TTS] DOSBox running, waiting for SBTALKER and SPKLOOP...');
    await visibleDelay(BOOT_SETTLE_MS);
    if (!isCurrent()) return false;

    status = 'ready';
    console.log('[JS-DOS TTS] Ready');
    settleReadyWaiters(true);
    return true;
  } catch (error) {
    if (!isCurrent()) return false;
    console.error('[JS-DOS TTS] Initialization failed:', error);
    status = 'failed';
    dosCI = null;
    dosProps = null;
    container = null;
    settleReadyWaiters(false);
    // Don't leave a half-booted DOSBox running behind the fallback voice
    await teardown(ci, props, element);
    return false;
  }
}

/**
 * Stop the hidden DOSBox for good (an idle emulator at cycles=max keeps a
 * CPU core busy). Exits the emulator, tears down the js-dos player, marks
 * TTS not ready and makes pending and later speak() calls resolve without
 * speaking. Idempotent. initTTS() may be called again afterwards.
 *
 * @returns {Promise<void>} Resolves when teardown finished or timed out
 */
export function shutdownTTS() {
  if (status === 'shutdown') return shutdownPromise || Promise.resolve();

  const ci = dosCI;
  const props = dosProps;
  const element = container;
  const wasActive = status === 'ready' || status === 'initializing';
  dosCI = null;
  dosProps = null;
  container = null;
  status = 'shutdown';
  initGeneration++;
  settleReadyWaiters(false);
  [...pendingWaits].forEach((finish) => finish());
  releaseAudioTap(); // js-dos closes that AudioContext; a new boot taps afresh

  shutdownPromise = teardown(ci, props, element).then(() => {
    if (wasActive) console.log('[JS-DOS TTS] Shut down');
  });
  return shutdownPromise;
}

/**
 * Check if TTS is ready
 * @returns {boolean}
 */
export function isTTSReady() {
  return status === 'ready';
}

/**
 * Wait for TTS to be ready
 * @returns {Promise<boolean>} False if initialization failed or was shut down
 */
export function waitForReady() {
  if (status === 'ready') return Promise.resolve(true);
  return new Promise((resolve) => {
    readyWaiters.push(resolve);
  });
}

/**
 * Readiness for a speak() call: waits through boot (or until initTTS() is
 * called), but gives up at once after a failed init or a shutdown.
 * @returns {Promise<boolean>}
 */
function whenReadyToSpeak() {
  if (status === 'ready') return Promise.resolve(true);
  if (status === 'idle' || status === 'initializing') return waitForReady();
  return Promise.resolve(false);
}

// ================================================================
// Speaking
// ================================================================

/**
 * Send one key event straight to the emulator.
 * @param {number} code
 * @param {boolean} pressed
 */
function sendKey(code, pressed) {
  if (dosCI) dosCI.sendKeyEvent(code, pressed);
}

/**
 * Type one character: Shift down, key down/up, Shift up when needed.
 * @param {KeyStroke} stroke
 */
async function typeStroke({ code, shift }) {
  if (shift) {
    sendKey(KEY_LEFT_SHIFT, true);
    await delay(SHIFT_SETTLE_MS);
  }
  try {
    sendKey(code, true);
    await delay(KEY_HOLD_MS);
    sendKey(code, false);
  } finally {
    if (shift) {
      await delay(SHIFT_SETTLE_MS);
      sendKey(KEY_LEFT_SHIFT, false);
    }
  }
  await delay(KEY_GAP_MS);
}

/**
 * Type one line into SPKLOOP and press Enter. Never types while the page
 * is hidden (js-dos pauses the emulator then).
 * @param {string} line - At most MAX_LINE_CHARS printable ASCII characters
 */
async function typeLine(line) {
  for (const stroke of toKeySequence(line)) {
    await waitUntilVisible();
    if (status !== 'ready') return;
    await typeStroke(stroke);
  }
  await waitUntilVisible();
  if (status !== 'ready') return;
  sendKey(KEY_ENTER, true);
  await delay(ENTER_HOLD_MS);
  sendKey(KEY_ENTER, false);
  await delay(ENTER_GAP_MS);
}

/**
 * Speak one queued request (runs only when the previous one finished).
 * @param {*} text
 * @param {{continuation?: boolean}} options
 */
async function speakNow(text, options) {
  if (!(options && options.continuation)) {
    replyBudget = MAX_SPOKEN_CHARS;
  }
  if (!(await whenReadyToSpeak())) return;

  const plan = planUtterance(text, replyBudget);
  replyBudget -= plan.used;
  if (plan.truncated) {
    console.warn(`[JS-DOS TTS] Reply longer than ${MAX_SPOKEN_CHARS} characters; speaking the start only`);
  }

  for (const line of plan.lines) {
    if (status !== 'ready') return;
    await typeLine(line);
    if (status !== 'ready') return; // shut down mid-line
    await waitForSpeechEnd(line);
  }
}

/**
 * Speak text using SBTALKER
 *
 * Calls are strictly sequential: a call made while another is in flight
 * (or before TTS is ready) waits its turn, so keystrokes never interleave.
 * A failed call rejects its own promise without blocking later calls.
 *
 * Multi-line text is spoken line by line. Lines longer than MAX_LINE_CHARS
 * are split, and at most MAX_SPOKEN_CHARS characters are spoken per call.
 *
 * @param {string} text - Text to speak
 * @param {Object} [options]
 * @param {boolean} [options.continuation=false] - This text continues the
 *   previous call's reply (e.g. its next line), so it shares that reply's
 *   MAX_SPOKEN_CHARS budget instead of starting a fresh one
 * @returns {Promise<void>} Resolves when the speech should have finished
 */
export function speak(text, options = {}) {
  const task = speakChain.then(() => speakNow(text, options));
  // The caller sees the rejection; the chain itself must keep going
  speakChain = task.catch(() => {});
  return task;
}

/**
 * Speak text character by character (for name entry)
 * @param {string} char - Single character to speak
 * @returns {Promise<void>}
 */
export async function speakChar(char) {
  if (!char || char.length === 0) return;

  // Just speak the character
  await speak(char);
}

// ================================================================
// Test hooks (not used by the app)
// ================================================================

/**
 * Reset all module state (status 'idle', empty queue, real timing).
 * Pending waits and readiness waiters are released.
 */
export function __resetForTest() {
  settleReadyWaiters(false);
  [...pendingWaits].forEach((finish) => finish());
  dosCI = null;
  dosProps = null;
  container = null;
  status = 'idle';
  initGeneration++;
  initPromise = null;
  shutdownPromise = null;
  speakChain = Promise.resolve();
  replyBudget = MAX_SPOKEN_CHARS;
  timeScale = 1;
  activity = audioActivity;
}

/**
 * Use a fake command interface instead of booting js-dos, and mark TTS
 * ready (releasing calls queued before ready).
 *
 * @param {{sendKeyEvent: function(number, boolean): void, exit?: function(): Promise<void>}} ci
 * @param {Object} [options]
 * @param {number} [options.timeScale=0] - Multiplier for every wait; 0 runs
 *   at full speed while keeping each wait asynchronous
 */
export function __setCIForTest(ci, { timeScale: scale = 0 } = {}) {
  dosCI = ci;
  timeScale = scale;
  status = 'ready';
  settleReadyWaiters(true);
}

/**
 * Use a fake speech detector instead of the js-dos audio tap.
 * @param {{level: function(): number, available: function(): boolean}|null} detector
 */
export function __setAudioActivityForTest(detector) {
  activity = detector;
}

export default { initTTS, speak, speakChar, isTTSReady, waitForReady, shutdownTTS };
