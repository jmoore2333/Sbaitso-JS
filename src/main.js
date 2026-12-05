/**
 * Dr. Sbaitso - Main Entry Point
 *
 * This is a JavaScript port of the classic 1991 DOS program.
 * All synthesis and chatbot logic runs client-side.
 */

import { Sbaitso } from './api/sbaitso.js';
import { initUI, installKeyGuard } from './ui/index.js';

// Mobile debug log keeps only the most recent lines
const MAX_DEBUG_LOG_LINES = 200;

/**
 * Detect if running on a mobile device.
 * Mobile browsers require a user gesture before Web Audio can play.
 */
function isMobile() {
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const mobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  // iPad with desktop mode reports as Macintosh but has touch
  const iPadDesktopMode = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 2;
  return hasTouch && (mobileUA || iPadDesktopMode);
}

/**
 * Setup on-screen debug log for mobile (tap title to reveal).
 * Shows console output directly on the loading screen.
 */
function setupMobileDebugLog() {
  const debugLog = document.getElementById('debug-log');
  const loadingTitle = document.getElementById('loading-title');
  if (!debugLog || !loadingTitle) return;

  // Tap title to toggle debug log
  loadingTitle.addEventListener('click', () => {
    debugLog.classList.toggle('visible');
  });

  // Intercept console methods
  const originalLog = console.log;
  const originalWarn = console.warn;
  const originalError = console.error;
  const lines = [];

  function formatArg(a) {
    if (a instanceof Error) {
      return a.message;
    }
    if (a !== null && typeof a === 'object') {
      try {
        return JSON.stringify(a);
      } catch {
        return String(a);  // e.g. circular structures
      }
    }
    return String(a);
  }

  function appendLog(prefix, args) {
    lines.push(prefix + Array.from(args).map(formatArg).join(' '));
    // Bounded: drop the oldest lines instead of growing forever
    if (lines.length > MAX_DEBUG_LOG_LINES) {
      lines.splice(0, lines.length - MAX_DEBUG_LOG_LINES);
    }
    debugLog.textContent = lines.join('\n') + '\n';
    debugLog.scrollTop = debugLog.scrollHeight;
  }

  console.log = function(...args) {
    originalLog.apply(console, args);
    appendLog('', args);
  };
  console.warn = function(...args) {
    originalWarn.apply(console, args);
    appendLog('[WARN] ', args);
  };
  console.error = function(...args) {
    originalError.apply(console, args);
    appendLog('[ERR] ', args);
  };
}

/**
 * Pre-warm the audio system by creating an AudioContext and playing silence.
 * Must be called synchronously within a user gesture handler.
 */
function warmUpAudio() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    // Play a tiny silent buffer to fully activate the audio system
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    console.log('[Mobile] Audio pre-warmed, state:', ctx.state);
    window._warmupAudioContext = ctx;
  } catch (err) {
    console.warn('[Mobile] Audio warm-up failed:', err.message);
  }
}

/**
 * Wait for user tap/click before proceeding.
 * Required on mobile for Web Audio to work.
 */
function waitForUserGesture() {
  return new Promise(resolve => {
    const loadingScreen = document.getElementById('loading-screen');
    const tapButton = document.getElementById('tap-to-start');

    loadingScreen.classList.add('waiting-for-tap');
    tapButton.classList.add('visible');
    updateLoadingText('WELCOME TO SBAITSO-JS');

    const handleGesture = (e) => {
      e.preventDefault();
      tapButton.removeEventListener('click', handleGesture);
      tapButton.removeEventListener('touchend', handleGesture);
      loadingScreen.removeEventListener('click', handleGesture);
      loadingScreen.removeEventListener('touchend', handleGesture);

      // Pre-warm audio immediately in gesture handler
      warmUpAudio();

      tapButton.classList.remove('visible');
      loadingScreen.classList.remove('waiting-for-tap');
      loadingScreen.classList.add('mobile-loading');

      console.log('[Mobile] User gesture received, audio unlocked');
      resolve();
    };

    // Use touchend (reliable on iOS) and click (desktop fallback)
    tapButton.addEventListener('click', handleGesture);
    tapButton.addEventListener('touchend', handleGesture);
    loadingScreen.addEventListener('click', handleGesture);
    loadingScreen.addEventListener('touchend', handleGesture);
  });
}

// Update loading progress text
function updateLoadingText(text) {
  const loadingText = document.querySelector('.loading-text');
  if (loadingText) {
    loadingText.textContent = text;
  }
}

// Hidden debug mode - type "DEBUG" during loading to show DOSBox window
let debugSequence = '';
const DEBUG_CODE = 'DEBUG';
let debugModeEnabled = false;

function setupDebugMode() {
  document.addEventListener('keydown', (e) => {
    // Only listen during loading or if already enabled
    const loadingScreen = document.getElementById('loading-screen');
    const isLoading = loadingScreen && !loadingScreen.classList.contains('hidden');

    if (isLoading || debugModeEnabled) {
      debugSequence += e.key.toUpperCase();

      // Keep only last N characters
      if (debugSequence.length > DEBUG_CODE.length) {
        debugSequence = debugSequence.slice(-DEBUG_CODE.length);
      }

      if (debugSequence === DEBUG_CODE && !debugModeEnabled) {
        debugModeEnabled = true;
        showDosboxWindow();
        console.log('[DEBUG MODE] DOSBox window revealed');
      }
    }
  });
}

function showDosboxWindow() {
  // Remove the CSS that hides JS-DOS - show in bottom right corner
  const style = document.createElement('style');
  style.textContent = `
    #dos-container,
    .jsdos-rso,
    [class*="jsdos"] {
      position: fixed !important;
      width: 320px !important;
      height: 240px !important;
      overflow: visible !important;
      opacity: 1 !important;
      pointer-events: auto !important;
      z-index: 9999 !important;
      right: 10px !important;
      bottom: 10px !important;
      left: auto !important;
      top: auto !important;
      transform: none !important;
      border: 2px solid #FFFF55 !important;
      background: #000 !important;
    }
    [class*="jsdos"] canvas {
      width: 100% !important;
      height: auto !important;
    }
  `;
  document.head.appendChild(style);

  // Also update loading text to show debug mode
  updateLoadingText('DEBUG MODE - DOSBOX VISIBLE');
}

async function main() {
  const mobile = isMobile();

  // Keep keys typed during loading out of DOSBox (SPKLOOP would speak them)
  installKeyGuard();

  // Setup mobile debug log (tap title to reveal)
  if (mobile) {
    setupMobileDebugLog();
  }

  console.log('Dr. Sbaitso initializing...');
  console.log('[Init] Mobile device:', mobile);
  setupDebugMode();

  // On mobile, wait for user gesture before initializing (required for audio)
  if (mobile) {
    console.log('[Mobile] Waiting for user gesture to unlock audio...');
    await waitForUserGesture();
  }

  updateLoadingText('INITIALIZING SOUND BLASTER TTS ENGINE');

  const sbaitso = new Sbaitso();

  updateLoadingText('LOADING JS-DOS/SBTALKER MODULES');
  await sbaitso.init();

  updateLoadingText('READY');

  // Small delay to let user see "READY" and animation complete
  await new Promise(resolve => setTimeout(resolve, 500));

  initUI(sbaitso);

  console.log('Dr. Sbaitso ready.');
}

main().catch(console.error);
