/**
 * Sbaitso API - Unified interface for TTS and Chatbot
 *
 * This layer keeps TTS and chatbot loosely coupled.
 * Future versions can swap chatbot for LLM while keeping same voice.
 */

import { TTS } from '../tts/index.js';
import { Chatbot, spokenText } from '../chatbot/index.js';

export class Sbaitso {
  constructor() {
    this.tts = null;
    this.chatbot = null;
    this.initialized = false;
    this.isShutdown = false;
  }

  async init() {
    this.tts = new TTS();
    await this.tts.init();

    this.chatbot = new Chatbot();
    await this.chatbot.init();

    this.initialized = true;
  }

  /**
   * Process user input and generate spoken response
   * @param {string} text - User's input text
   * @returns {Promise<{text: string, audio: AudioBuffer|undefined}>} The
   *   response (possibly a UI signal) and the speech result, if anything was
   *   spoken (see spokenText)
   */
  async respond(text) {
    if (!this.initialized) {
      throw new Error('Sbaitso not initialized');
    }

    const response = this.chatbot.getResponse(text);
    const speech = spokenText(response);
    const audio = speech ? await this.tts.speak(speech) : undefined;

    return { text: response, audio };
  }

  /**
   * Speak text without chatbot processing
   * @param {string} text - Text to speak
   * @param {Object} [options] - Passed through to the TTS engine
   * @param {boolean} [options.continuation] - This text continues the previous
   *   call's reply (its next line), so both share one length cap
   * @returns {Promise<AudioBuffer>}
   */
  async speak(text, options = {}) {
    if (!this.initialized) {
      throw new Error('Sbaitso not initialized');
    }
    return this.tts.speak(text, options);
  }

  /**
   * Start over with a new patient (quit menu <N>ew patient): forget the
   * conversation so far.
   */
  resetConversation() {
    if (this.chatbot) {
      this.chatbot.reset();
    }
  }

  /**
   * End the session (quit menu <Q>uit / .QUIT): stop the TTS engine so the
   * hidden DOSBox no longer burns CPU. Further speak() calls are rejected.
   * @returns {Promise<void>}
   */
  async shutdown() {
    if (this.isShutdown) return;
    this.isShutdown = true;
    this.initialized = false;
    console.log('[Sbaitso] Shutting down TTS engine');
    await this.tts?.shutdown?.();
  }
}
