/**
 * JS-DOS TTS - Authentic SBTALKER voice via hidden DOSBox
 *
 * Uses SPKLOOP.COM to receive keystrokes and call SBTALKER.EXE
 * for 100% authentic Dr. Sbaitso voice synthesis.
 *
 * Uses JS-DOS v8 API with event-based CI access.
 */

let dosCI = null;  // Command interface
let isReady = false;
let isInitializing = false;
let speakQueue = [];
let onReadyCallbacks = [];

/**
 * Initialize JS-DOS with SPKLOOP
 * @returns {Promise<boolean>} True if initialization successful
 */
export async function initTTS() {
  if (isReady) return true;
  if (isInitializing) {
    // Wait for existing initialization
    return new Promise(resolve => {
      onReadyCallbacks.push(resolve);
    });
  }

  isInitializing = true;
  console.log('[JS-DOS TTS] Initializing...');

  try {
    // Wait for Dos to be available (loaded from CDN)
    if (typeof Dos === 'undefined') {
      throw new Error('JS-DOS library not loaded');
    }

    // Create container for DOSBox (hidden - runs in background)
    const container = document.createElement('div');
    container.id = 'dos-container';
    // Hidden but still functional - DOSBox needs some size to render
    container.style.cssText = 'position:fixed;bottom:0;right:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;';
    document.body.appendChild(container);

    console.log('[JS-DOS TTS] Creating DOSBox instance...');

    // Wait for CI to be ready via event
    const ci = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('JS-DOS CI timeout'));
      }, 30000);

      Dos(container, {
        url: '/dos/sbaitso-v2.jsdos',
        autoStart: true,
        onEvent: (event, ciArg) => {
          console.log('[JS-DOS TTS] Event:', event);
          if (event === 'ci-ready') {
            clearTimeout(timeout);
            resolve(ciArg);
          }
        }
      });
    });

    dosCI = ci;
    console.log('[JS-DOS TTS] DOSBox CI ready');

    // Ensure audio is unmuted
    if (typeof dosCI.unmute === 'function') {
      dosCI.unmute();
      console.log('[JS-DOS TTS] Audio unmuted');
    }

    // The dosbox.conf autoexec runs SBTALKER and SPKLOOP automatically
    // Wait for SBTALKER to load and SPKLOOP to be ready
    console.log('[JS-DOS TTS] Waiting for SBTALKER and SPKLOOP to initialize...');
    await delay(5000);

    isReady = true;
    isInitializing = false;
    console.log('[JS-DOS TTS] Ready!');

    // Notify any waiting callers
    onReadyCallbacks.forEach(cb => cb(true));
    onReadyCallbacks = [];

    // Process any queued speak requests
    processQueue();

    return true;
  } catch (error) {
    console.error('[JS-DOS TTS] Initialization failed:', error);
    isInitializing = false;
    onReadyCallbacks.forEach(cb => cb(false));
    onReadyCallbacks = [];
    return false;
  }
}

/**
 * Send raw keystrokes to DOSBox (internal)
 * Uses sendKeyEvent (key down + key up) which was confirmed working for text
 */
async function sendKeysRaw(text) {
  if (!dosCI) {
    console.error('[JS-DOS TTS] dosCI not available');
    return;
  }

  // Log available methods for debugging
  console.log('[JS-DOS TTS] CI methods:', Object.keys(dosCI).filter(k => typeof dosCI[k] === 'function'));

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (char === '\r' || char === '\n') {
      // Enter key - dispatch actual DOM KeyboardEvent to canvas
      // CI methods don't work for Enter, but DOM events do!
      console.log('[JS-DOS TTS] Sending Enter key via DOM event...');

      const canvas = document.querySelector('#dos-container canvas');
      if (canvas) {
        const enterDown = new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          bubbles: true,
          cancelable: true
        });
        canvas.dispatchEvent(enterDown);

        await delay(50);

        const enterUp = new KeyboardEvent('keyup', {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          bubbles: true,
          cancelable: true
        });
        canvas.dispatchEvent(enterUp);

        console.log('[JS-DOS TTS] Enter key dispatched to canvas');
        await delay(100);
      } else {
        console.error('[JS-DOS TTS] Canvas not found for Enter key');
      }
    } else {
      // For regular characters, use sendKeyEvent (confirmed working)
      const code = char.toUpperCase().charCodeAt(0);
      if (typeof dosCI.sendKeyEvent === 'function') {
        dosCI.sendKeyEvent(code, true);  // key down
        await delay(20);
        dosCI.sendKeyEvent(code, false); // key up
        await delay(30);
      } else {
        console.error('[JS-DOS TTS] sendKeyEvent not available!');
      }
    }
  }

  console.log('[JS-DOS TTS] Keystrokes sent, waiting for speech...');
}

/**
 * Speak text using SBTALKER
 * @param {string} text - Text to speak
 * @returns {Promise<void>} Resolves when speech starts (not when it ends)
 */
export async function speak(text) {
  if (!text || text.trim() === '') return;

  if (!isReady) {
    console.log('[JS-DOS TTS] Queuing:', text);
    speakQueue.push(text);
    return;
  }

  // Clean and uppercase the text (SBTALKER expects uppercase)
  const cleanText = text.trim().toUpperCase();

  console.log('[JS-DOS TTS] Speaking:', cleanText);

  // Send text to SPKLOOP which will call SBTALKER
  await sendKeysRaw(cleanText + '\r');

  // Estimate speech duration and wait
  const duration = estimateSpeechDuration(cleanText);
  await delay(duration);
}

/**
 * Speak text character by character (for name entry)
 * @param {string} char - Single character to speak
 */
export async function speakChar(char) {
  if (!char || char.length === 0) return;

  // Just speak the character
  await speak(char);
}

/**
 * Estimate how long SBTALKER will take to speak text
 * @param {string} text - Text being spoken
 * @returns {number} Estimated duration in milliseconds
 */
function estimateSpeechDuration(text) {
  // SBTALKER speaks at roughly 100ms per character
  // Plus some overhead for processing
  return Math.max(500, text.length * 100 + 300);
}

/**
 * Process queued speak requests
 */
async function processQueue() {
  while (speakQueue.length > 0 && isReady) {
    const text = speakQueue.shift();
    await speak(text);
  }
}

/**
 * Check if TTS is ready
 * @returns {boolean}
 */
export function isTTSReady() {
  return isReady;
}

/**
 * Wait for TTS to be ready
 * @returns {Promise<boolean>}
 */
export function waitForReady() {
  if (isReady) return Promise.resolve(true);
  return new Promise(resolve => {
    onReadyCallbacks.push(resolve);
  });
}

/**
 * Utility delay function
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export default { initTTS, speak, speakChar, isTTSReady, waitForReady };
