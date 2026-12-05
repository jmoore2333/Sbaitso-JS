/**
 * Text-to-Speech Engine
 *
 * Uses authentic SBTALKER voice via hidden JS-DOS canvas.
 * Falls back to formant synthesis if JS-DOS fails.
 *
 * @module tts
 */

import {
  initTTS as initJsDos,
  speak as speakJsDos,
  isTTSReady,
  shutdownTTS as shutdownJsDos,
} from './jsdos-tts.js';

// Fallback imports (formant synth)
import { parse } from './parser.js';
import { synthesize, createAudioBuffer, playSamples } from './synthesizer.js';
import { SAMPLE_RATE, DEFAULT_PITCH } from './phonemes.js';

/**
 * Dr. Sbaitso Text-to-Speech Engine
 *
 * Uses authentic SBTALKER.EXE voice via hidden JS-DOS DOSBox.
 * Falls back to formant synthesis if JS-DOS fails to load.
 *
 * @example
 * const tts = new TTS();
 * await tts.init();
 * await tts.speak('Hello, I am Doctor Sbaitso.');
 */
export class TTS {
  /**
   * Create a new TTS instance
   *
   * @param {Object} options - Configuration options
   * @param {number} options.pitch - Base pitch in Hz (default: 100) - fallback only
   * @param {number} options.speed - Speed multiplier (default: 1.0) - fallback only
   */
  constructor(options = {}) {
    this.audioContext = null;
    this.initialized = false;
    this.useJsDos = false;
    this.pitch = options.pitch || DEFAULT_PITCH;
    this.speed = options.speed || 1.0;
    this.speaking = false;
    this.queue = [];
    this.isShutDown = false;
  }

  /**
   * Initialize the TTS engine
   *
   * Attempts to load JS-DOS with SBTALKER. Falls back to formant synth.
   *
   * @returns {Promise<void>}
   */
  async init() {
    // Try JS-DOS first
    try {
      const success = await initJsDos();
      if (success) {
        this.useJsDos = true;
        console.log('TTS: Using authentic SBTALKER via JS-DOS');
      } else {
        throw new Error('JS-DOS initialization returned false');
      }
    } catch (error) {
      console.warn('TTS: JS-DOS failed, using formant synth fallback:', error.message);
      this.useJsDos = false;
      this.ensureAudioContext();
    }

    this.initialized = true;
  }

  /**
   * Convert text to speech and play immediately
   *
   * @param {string} text - Text to speak
   * @param {Object} [options] - Passed through to the JS-DOS voice
   * @param {boolean} [options.continuation=false] - Text continues the
   *   previous call's reply and shares its length cap (see jsdos-tts.js)
   * @returns {Promise<void>} Resolves when speech completes
   */
  async speak(text, options = {}) {
    if (this.isShutDown) return;

    if (!this.initialized) {
      await this.init();
    }

    // Use JS-DOS if available
    if (this.useJsDos && isTTSReady()) {
      await speakJsDos(text, options);
      return;
    }

    // Fallback: Add to formant synth queue
    return new Promise((resolve, reject) => {
      this.queue.push({ text, resolve, reject });
      this.processQueue();
    });
  }

  /**
   * Process the speech queue (fallback mode only)
   * @private
   */
  async processQueue() {
    if (this.speaking || this.queue.length === 0) {
      return;
    }

    this.speaking = true;
    const { text, resolve, reject } = this.queue.shift();

    try {
      // Convert text to phonemes
      const phonemes = parse(text);

      // Synthesize audio
      const samples = synthesize(phonemes, {
        pitch: this.pitch,
        speed: this.speed,
        sampleRate: SAMPLE_RATE,
      });

      // Play audio
      await playSamples(this.audioContext, samples, SAMPLE_RATE);

      resolve();
    } catch (error) {
      console.error('TTS error:', error);
      reject(error);
    } finally {
      this.speaking = false;
      // Process next item in queue
      this.processQueue();
    }
  }

  /**
   * Convert text to audio buffer without playing (fallback only)
   *
   * @param {string} text - Text to convert
   * @returns {Promise<AudioBuffer>} Audio buffer that can be played later
   */
  async textToAudio(text) {
    if (!this.initialized) {
      await this.init();
    }

    // Convert text to phonemes
    const phonemes = parse(text);

    // Synthesize audio
    const samples = synthesize(phonemes, {
      pitch: this.pitch,
      speed: this.speed,
      sampleRate: SAMPLE_RATE,
    });

    // Create AudioBuffer
    return createAudioBuffer(this.audioContext, samples, SAMPLE_RATE);
  }

  /**
   * Get phoneme sequence for text (for debugging)
   *
   * @param {string} text - Text to convert
   * @returns {string[]} Array of phoneme codes
   */
  textToPhonemes(text) {
    return parse(text);
  }

  /**
   * Set pitch (fundamental frequency) - fallback only
   *
   * @param {number} hz - Pitch in Hz (typically 80-200)
   */
  setPitch(hz) {
    this.pitch = Math.max(50, Math.min(300, hz));
  }

  /**
   * Set speech speed - fallback only
   *
   * @param {number} multiplier - Speed multiplier (0.5-2.0)
   */
  setSpeed(multiplier) {
    this.speed = Math.max(0.5, Math.min(2.0, multiplier));
  }

  /**
   * Stop current speech and clear queue
   * (fallback mode; dropped requests resolve without speaking)
   */
  stop() {
    const dropped = this.queue;
    this.queue = [];
    dropped.forEach(({ resolve }) => resolve());
  }

  /**
   * Shut speech down for good, e.g. when the user quits: stops the hidden
   * DOSBox (which otherwise keeps a CPU core busy) and drops queued speech.
   * Later speak() calls resolve without speaking. Idempotent.
   *
   * @returns {Promise<void>} Resolves once the emulator has been stopped
   */
  async shutdown() {
    this.isShutDown = true;
    this.stop();
    await shutdownJsDos();
  }

  /**
   * Ensure AudioContext is created (call on user interaction)
   * For JS-DOS mode this is a no-op (DOSBox handles audio).
   *
   * @returns {AudioContext|null} The audio context or null if using JS-DOS
   */
  ensureAudioContext() {
    // JS-DOS handles its own audio
    if (this.useJsDos) {
      return null;
    }

    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    // Resume if suspended (browser autoplay policy)
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }

    return this.audioContext;
  }
}

// Re-export components for advanced usage
export { parse, formatPhonemes } from './parser.js';
export { synthesize, createAudioBuffer, playSamples } from './synthesizer.js';
export { PHONEMES, CONSONANTS, getPhoneme, SAMPLE_RATE, DEFAULT_PITCH } from './phonemes.js';
export { EXCEPTIONS, RULES, PHONEME_CODES } from './rules.js';

export default TTS;
