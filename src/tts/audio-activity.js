/**
 * Audio activity tap - hears when SBTALKER is talking
 *
 * js-dos never reports when speech ends: ci.soundFrequency() is 0 ("backend
 * managed"), so ci.events().onSoundPush never fires. The emulator posts its
 * samples straight into the AudioWorkletNode that js-dos 8.5.4 creates in
 * emulators.js createAudioPort():
 *
 *   node = new AudioWorkletNode(ctx, 'jsdos-audio', {...});
 *   node.connect(ctx.destination);
 *
 * so that node's output is the only place the page can hear SBTALKER.
 * installAudioTap() swaps the global AudioWorkletNode for a subclass that
 * also feeds that one node into an AnalyserNode. js-dos's own path to the
 * speakers is left as it is.
 *
 * Why a subclass rather than wrapping AudioNode.prototype.connect: only the
 * constructor sees the processor name, so the tap can pick out 'jsdos-audio'
 * and leave every other node alone; it runs once per emulator boot instead
 * of on every connect() in the page; and it composes with other connect()
 * wrappers (test harnesses) because it calls connect() like any page code.
 * instanceof AudioWorkletNode still holds, and every argument is passed on.
 *
 * Nothing here runs at import time, so the module loads in Node for tests.
 *
 * @module tts/audio-activity
 */

/** Processor name js-dos registers for its audio worklet. */
export const JSDOS_PROCESSOR_NAME = 'jsdos-audio';

/**
 * Analyser window in samples (~43 ms at 48 kHz). Polled every ~25 ms, so
 * consecutive reads overlap and no sample goes unseen.
 */
export const TAP_FFT_SIZE = 2048;

// Marks a constructor this module installed, so a second install is a no-op.
const TAP_MARK = Symbol.for('sbaitso-js.audioTap');

/**
 * The tapped js-dos node, its context, analyser and read buffer.
 * @type {{context: BaseAudioContext, analyser: AnalyserNode, samples: Float32Array}|null}
 */
let tap = null;

/**
 * Connect a js-dos audio node to a fresh analyser. The analyser drives a
 * muted GainNode into the destination: an analyser whose output goes nowhere
 * is not reliably processed in every browser, and gain 0 keeps it silent.
 * Never throws: a failed tap must not break js-dos audio.
 *
 * @param {AudioNode} node - The 'jsdos-audio' AudioWorkletNode
 */
function attachTap(node) {
  try {
    const context = node.context;
    const analyser = context.createAnalyser();
    analyser.fftSize = TAP_FFT_SIZE;
    const sink = context.createGain();
    sink.gain.value = 0;
    node.connect(analyser);
    analyser.connect(sink);
    sink.connect(context.destination);
    tap = { context, analyser, samples: new Float32Array(analyser.fftSize) };
  } catch (error) {
    tap = null;
    console.warn('[Audio tap] Could not tap js-dos audio; using timed pacing:', error);
  }
}

/**
 * Make every later 'jsdos-audio' AudioWorkletNode also feed an analyser.
 * Call before js-dos creates its audio port (i.e. before Dos()). Idempotent,
 * and a no-op where AudioWorkletNode does not exist (Node, old browsers).
 *
 * @param {Object} [scope=globalThis] - Global object holding AudioWorkletNode
 * @returns {boolean} True if the tap is installed on scope
 */
export function installAudioTap(scope = globalThis) {
  const Base = scope ? scope.AudioWorkletNode : undefined;
  if (typeof Base !== 'function') return false;
  if (Base[TAP_MARK]) return true;

  class TappedAudioWorkletNode extends Base {
    constructor(...args) {
      super(...args);
      if (args[1] === JSDOS_PROCESSOR_NAME) attachTap(this);
    }
  }
  Object.defineProperty(TappedAudioWorkletNode, TAP_MARK, { value: true });

  try {
    scope.AudioWorkletNode = TappedAudioWorkletNode;
  } catch {
    return false; // Read-only global: keep timed pacing
  }
  return scope.AudioWorkletNode === TappedAudioWorkletNode;
}

/**
 * Loudness of the js-dos output right now: RMS of the latest analyser
 * window. 0 when nothing is tapped. Silence from the emulator is exact 0.
 * @returns {number}
 */
export function audioLevel() {
  if (!tap) return 0;
  const { analyser, samples } = tap;
  analyser.getFloatTimeDomainData(samples);
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

/**
 * Whether audioLevel() means anything: a js-dos node is tapped and its
 * AudioContext is running. A suspended context (no user activation yet, or
 * an interrupted iOS session) renders nothing, so its silence proves nothing.
 * @returns {boolean}
 */
export function audioTapAvailable() {
  return Boolean(tap && tap.context.state === 'running');
}

/** Forget the tapped node (its context is closed when js-dos stops). */
export function releaseAudioTap() {
  tap = null;
}

/**
 * The detector jsdos-tts.js polls while a line is being spoken.
 * @type {{level: function(): number, available: function(): boolean}}
 */
export const audioActivity = Object.freeze({ level: audioLevel, available: audioTapAvailable });

/**
 * @typedef {'waiting'|'speaking'|'ended'|'no-start'} SpeechPhase
 * waiting: no speech yet; speaking: speech started; ended: speech started
 * and then stayed quiet for silenceMs; no-start: nothing started within
 * startTimeoutMs. ended and no-start are final.
 */

/**
 * Decide from polled levels when a spoken line has ended. Pure: the caller
 * supplies the clock and the levels.
 *
 * Time `t` is ms since Enter, counting only time the page was visible.
 * Speech starts, and quiet counts, only on "countable" polls (page visible,
 * AudioContext running). Any loud or uncountable poll restarts the quiet
 * window, and so does restartQuiet(): call it when the page becomes visible
 * again, because js-dos paused the emulator meanwhile.
 *
 * @param {Object} options
 * @param {number} options.startLevel - Level at or above which speech has started
 * @param {number} options.quietLevel - Level below which speech counts as quiet
 * @param {number} options.silenceMs - Quiet needed after speech to end the line
 * @param {number} options.startTimeoutMs - Give up waiting for speech after this
 * @returns {{readonly phase: SpeechPhase, update: function(number, number, boolean): SpeechPhase, restartQuiet: function(): void}}
 */
export function createSpeechEndTracker({ startLevel, quietLevel, silenceMs, startTimeoutMs }) {
  /** @type {SpeechPhase} */
  let phase = 'waiting';
  let quietSince = null;

  return {
    get phase() {
      return phase;
    },

    /**
     * @param {number} t - Visible ms since Enter
     * @param {number} level - Current audio level
     * @param {boolean} countable - Page visible and context running
     * @returns {SpeechPhase}
     */
    update(t, level, countable) {
      if (phase === 'waiting') {
        if (countable && level >= startLevel) {
          phase = 'speaking';
          quietSince = null;
        } else if (t >= startTimeoutMs) {
          phase = 'no-start';
        }
      } else if (phase === 'speaking') {
        if (!countable || level >= quietLevel) {
          quietSince = null;
        } else {
          if (quietSince === null) quietSince = t;
          if (t - quietSince >= silenceMs) phase = 'ended';
        }
      }
      return phase;
    },

    restartQuiet() {
      quietSince = null;
    },
  };
}

/** Test hook: forget the tap (installAudioTap marks are per scope). */
export function __resetAudioTapForTest() {
  tap = null;
}

export default { installAudioTap, audioActivity, createSpeechEndTracker };
