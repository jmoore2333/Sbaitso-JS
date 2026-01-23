/**
 * Dr. Sbaitso - Main Entry Point
 *
 * This is a JavaScript port of the classic 1991 DOS program.
 * All synthesis and chatbot logic runs client-side.
 */

import { Sbaitso } from './api/sbaitso.js';
import { initUI } from './ui/index.js';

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
  console.log('Dr. Sbaitso initializing...');
  setupDebugMode();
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
