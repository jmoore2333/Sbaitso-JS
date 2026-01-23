/**
 * Sbaitso API - Unified interface for TTS and Chatbot
 *
 * This layer keeps TTS and chatbot loosely coupled.
 * Future versions can swap chatbot for LLM while keeping same voice.
 */

import { TTS } from '../tts/index.js';
import { Chatbot } from '../chatbot/index.js';

export class Sbaitso {
  constructor() {
    this.tts = null;
    this.chatbot = null;
    this.initialized = false;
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
   * @returns {Promise<{text: string, audio: AudioBuffer}>}
   */
  async respond(text) {
    if (!this.initialized) {
      throw new Error('Sbaitso not initialized');
    }

    const response = this.chatbot.getResponse(text);
    const audio = await this.tts.speak(response);

    return { text: response, audio };
  }

  /**
   * Speak text without chatbot processing
   * @param {string} text - Text to speak
   * @returns {Promise<AudioBuffer>}
   */
  async speak(text) {
    if (!this.initialized) {
      throw new Error('Sbaitso not initialized');
    }
    return this.tts.speak(text);
  }
}
