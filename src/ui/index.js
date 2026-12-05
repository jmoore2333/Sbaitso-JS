/**
 * UI Controller
 *
 * DOS-authentic terminal interface matching the original Dr. Sbaitso:
 * - Loading screen during JS-DOS initialization
 * - Name entry phase with letter-by-letter TTS
 * - Greeting sequence
 * - Chat phase
 * - Width and color mode changes
 *
 * @module ui
 */

// UI States
const STATE = {
  INIT: 'init',
  NAME_ENTRY: 'name_entry',
  GREETING: 'greeting',
  CHAT: 'chat',
  QUIT: 'quit',
};

// Name prompt (manifest 1.1) and name entry limits
const NAME_PROMPT = 'Please enter your name ...';
const NAME_ERROR = 'ENTER ALPHABETS ONLY';
const NAME_MAX_LENGTH = 30;

/**
 * Split a reply into the lines SBTALKER should speak, one TTS call per line,
 * so a multi-line reply (SAY PARITY, HELP pages) is never typed in one burst.
 *
 * @param {string} text - Reply text, possibly multi-line
 * @returns {string[]} Trimmed, non-empty lines
 */
export function splitSpeechLines(text) {
  return String(text ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

/**
 * Speak a reply line by line, waiting for each line before the next.
 *
 * Every line after the first is sent with { continuation: true }: in the TTS
 * layer that means "this continues the previous call's reply", so the whole
 * reply shares one length cap. The first line starts a fresh cap, unless the
 * caller says the text itself continues an earlier call.
 *
 * @param {(line: string, options: {continuation: boolean}) => Promise<*>} speak - TTS speak function
 * @param {string} text - Reply text, possibly multi-line
 * @param {Object} [options]
 * @param {boolean} [options.continuation=false] - The first line continues an
 *   earlier call's reply too (e.g. the next line of the greeting)
 * @returns {Promise<void>}
 */
export async function speakLines(speak, text, { continuation = false } = {}) {
  const lines = splitSpeechLines(text);
  for (let i = 0; i < lines.length; i++) {
    await speak(lines[i], { continuation: continuation || i > 0 });
  }
}

/**
 * Whether a key event must be kept away from js-dos. js-dos listens on window
 * and forwards every key whose target is not a text input to DOSBox, where
 * SPKLOOP would read it as part of the next spoken line.
 *
 * @param {KeyboardEvent} event - keydown/keyup event
 * @returns {boolean} True for trusted (user) keys outside a text input
 */
export function shouldBlockKey(event) {
  if (!event || !event.isTrusted) {
    return false;  // Synthetic keys from the TTS layer must still get through
  }
  const target = event.target;
  const isTextInput = typeof HTMLInputElement !== 'undefined' &&
    target instanceof HTMLInputElement && target.type === 'text';
  return !isTextInput;
}

let keyGuardInstalled = false;

/**
 * Install (once) a bubble-phase keydown/keyup guard on document that stops
 * user keys from propagating to js-dos's window listener, e.g. while the chat
 * input is hidden and focus has fallen back to <body>. Other listeners on
 * document itself (the DEBUG keyword, js-dos's audio unlock) still run.
 *
 * @param {Document} [doc] - Document to guard (default: the global document)
 */
export function installKeyGuard(doc = globalThis.document) {
  if (keyGuardInstalled || !doc) {
    return;
  }
  keyGuardInstalled = true;
  const guard = (e) => {
    if (shouldBlockKey(e)) {
      e.stopPropagation();
    }
  };
  doc.addEventListener('keydown', guard);
  doc.addEventListener('keyup', guard);
}

/**
 * Initialize the UI
 *
 * @param {import('../api/sbaitso.js').Sbaitso} sbaitso - The Sbaitso API instance
 */
export function initUI(sbaitso) {
  const output = document.getElementById('output');
  const inputContainer = document.getElementById('input-container');
  const inputElement = document.getElementById('input');
  const loadingScreen = document.getElementById('loading-screen');
  const quitOverlay = document.getElementById('quit-overlay');

  let state = STATE.INIT;
  let userName = '';
  let isProcessing = false;

  // Keep the user's keys out of DOSBox (no-op if main.js already did this)
  installKeyGuard();

  // Hide loading screen
  function hideLoadingScreen() {
    if (loadingScreen) {
      loadingScreen.classList.add('hidden');
    }
  }

  // Show quit screen
  function showQuitScreen() {
    if (quitOverlay) {
      quitOverlay.classList.add('visible');
    }
  }

  // Set background color (0-7)
  function setBackgroundColor(colorIndex) {
    // Remove all color classes
    for (let i = 0; i <= 7; i++) {
      document.body.classList.remove(`color-${i}`);
    }
    // Add the new color class
    document.body.classList.add(`color-${colorIndex}`);
  }

  // Set width mode (40 or 80)
  function setWidthMode(width) {
    if (width === '40') {
      document.body.classList.add('width-40');
    } else {
      document.body.classList.remove('width-40');
    }
  }

  // End the session: quit screen, then stop the TTS engine (hidden DOSBox)
  function quit() {
    state = STATE.QUIT;
    hideInput();
    showQuitScreen();
    sbaitso.shutdown().catch((err) => console.error('Shutdown error:', err));
  }

  // Handle special chatbot signals
  function handleSignal(response) {
    // Check for width signal
    const widthMatch = response.match(/^__WIDTH_(40|80)__$/);
    if (widthMatch) {
      setWidthMode(widthMatch[1]);
      return null; // Don't display this
    }

    // Check for color signal
    const colorMatch = response.match(/^__COLOR_([0-7])__$/);
    if (colorMatch) {
      setBackgroundColor(colorMatch[1]);
      return null; // Don't display this
    }

    // Check for quit signal
    if (response === '__QUIT__') {
      quit();
      return null;
    }

    // Check for new patient signal
    if (response === '__NEW_PATIENT__') {
      // Forget the previous patient, then restart with a new name
      sbaitso.resetConversation();
      clearOutput();
      startNameEntry().catch((err) => console.error('Name entry error:', err));
      return null;
    }

    // Not a signal, return the response as-is
    return response;
  }

  // Greeting lines (matching original exactly)
  const greetingLines = [
    'HELLO {NAME},  MY NAME IS DOCTOR SBAITSO.',
    '',
    'I AM HERE TO HELP YOU.',
    'SAY WHATEVER IS IN YOUR MIND FREELY,',
    'OUR CONVERSATION WILL BE KEPT IN STRICT CONFIDENCE.',
    'MEMORY CONTENTS WILL BE WIPED OFF AFTER YOU LEAVE,',
    '',
    'SO, TELL ME ABOUT YOUR PROBLEMS.',
  ];

  // Scroll terminal to bottom
  function scrollToBottom() {
    const terminal = document.getElementById('terminal');
    terminal.scrollTop = terminal.scrollHeight;
  }

  // Append text to output
  function appendText(text) {
    output.insertAdjacentText('beforeend', text);
    scrollToBottom();
  }

  // Append colored text (for user input with yellow prompt)
  function appendUserInput(text) {
    const span = document.createElement('span');
    span.className = 'user-input';
    span.textContent = '>' + text.toUpperCase() + '\n';
    output.appendChild(span);
    scrollToBottom();
  }

  // Clear output
  function clearOutput() {
    output.textContent = '';
  }

  // Hide input during speaking/processing
  function hideInput() {
    inputContainer.classList.add('hidden');
  }

  // Show input
  function showInput() {
    inputContainer.classList.remove('hidden');
    inputElement.focus();
  }

  // All UI speech goes through one queue, so utterances never interleave
  // (e.g. typed name letters and the greeting) even if the TTS layer does not
  // serialize calls itself. TTS errors are logged and never block the queue.
  let speechQueue = Promise.resolve();

  function queueSpeech(job) {
    speechQueue = speechQueue.then(job).catch((err) => {
      console.error('TTS error:', err);
    });
    return speechQueue;
  }

  // Speak text one line per TTS call and wait until all of it was spoken
  function speakAndWait(text, options) {
    return queueSpeech(() => speakLines((line, lineOptions) => sbaitso.speak(line, lineOptions), text, options));
  }

  // Speak a single letter (queued behind any earlier speech)
  function speakLetter(letter) {
    return queueSpeech(() => sbaitso.speak(letter.toUpperCase()));
  }

  // Remove the inline name input, if any
  function removeNameInput() {
    document.getElementById('name-input')?.remove();
    document.getElementById('name-cursor')?.remove();
  }

  // Name entry phase
  async function startNameEntry() {
    state = STATE.NAME_ENTRY;
    hideInput();
    removeNameInput();

    appendText(NAME_PROMPT);

    // Speak the prompt
    await speakAndWait(NAME_PROMPT);

    // Now show a simple text area for name input
    userName = '';
    showNameInput();
  }

  // Show name input (inline after prompt)
  function showNameInput() {
    // Create inline input for name - positioned right after the prompt text
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.id = 'name-input';
    nameInput.maxLength = NAME_MAX_LENGTH;
    nameInput.autocomplete = 'off';
    nameInput.setAttribute('aria-label', 'Your name');
    nameInput.style.cssText = `
      background: transparent;
      border: none;
      color: #FFFFFF;
      font-family: inherit;
      font-size: inherit;
      outline: none;
      width: 1ch;
      min-width: 1ch;
      caret-color: transparent;
      padding: 0;
      margin: 0;
    `;

    const cursor = document.createElement('span');
    cursor.className = 'cursor';
    cursor.id = 'name-cursor';
    cursor.setAttribute('aria-hidden', 'true');

    // Inline right after the prompt, but outside the #output live region
    output.after(nameInput, cursor);
    nameInput.focus();

    let submitted = false;

    nameInput.addEventListener('input', (e) => {
      // Auto-resize input as user types (capped to prevent overflow)
      nameInput.style.width = Math.min(NAME_MAX_LENGTH, Math.max(1, nameInput.value.length)) + 'ch';

      // Speak each letter as it is typed (only letters that were inserted)
      if (e.inputType === 'insertText' && /^[a-zA-Z]$/.test(e.data || '')) {
        speakLetter(e.data);
      }
    });

    nameInput.addEventListener('keypress', async (e) => {
      if (e.key !== 'Enter') {
        return;
      }
      e.preventDefault();
      const typed = nameInput.value;
      const name = typed.trim();
      if (submitted || !name) {
        return;
      }
      submitted = true;

      // Keep the entered text on screen after the prompt
      removeNameInput();
      appendText(typed + '\n');

      if (/^[a-zA-Z]+$/.test(name)) {
        userName = name.toUpperCase();
        sbaitso.chatbot.setName(userName);

        // Let the letters still being spoken finish before the greeting
        await speechQueue;
        await startGreeting();
      } else {
        // Invalid input - show and speak the error, then ask again
        appendText(' ' + NAME_ERROR + '\n');
        await speakAndWait(NAME_ERROR);
        appendText(NAME_PROMPT);
        showNameInput();
      }
    });
  }

  // Greeting phase
  async function startGreeting() {
    state = STATE.GREETING;
    hideInput();

    // Each line is shown and spoken individually (manifest 1.2). The lines
    // after the first continue the same reply, sharing its TTS length cap.
    for (let i = 0; i < greetingLines.length; i++) {
      const displayLine = greetingLines[i].replace('{NAME}', userName);
      appendText(' ' + displayLine + '\n');

      if (displayLine.trim()) {
        await speakAndWait(displayLine, { continuation: i > 0 });
      }
    }

    // Transition to chat
    appendText('\n');
    state = STATE.CHAT;
    showInput();
  }

  // Handle chat input (empty input too: the chatbot answers it, manifest 8.1)
  async function handleChatInput(text) {
    if (isProcessing || state !== STATE.CHAT) {
      return;
    }
    isProcessing = true;
    hideInput();

    try {
      // Echo user input with yellow ">" prompt (matching original)
      appendUserInput(text);

      // Get response, handling any special signals
      const response = handleSignal(sbaitso.chatbot.getResponse(text));

      // Signals and the quit menu's silent "continue" print nothing
      if (response) {
        // Display and speak response (with 1-space indent like original)
        for (const line of response.split('\n')) {
          appendText(' ' + line + '\n');
        }
        appendText('\n');

        // Ensure text is visible before speaking starts
        scrollToBottom();

        await speakAndWait(response);
      }
    } catch (err) {
      console.error('Chat error:', err);
    } finally {
      // Never leave the session without an input line
      isProcessing = false;
      if (state === STATE.CHAT) {
        showInput();
        scrollToBottom();
      }
    }
  }

  // Set up input handling
  inputElement.addEventListener('keypress', (e) => {
    if (e.key !== 'Enter') {
      return;
    }
    e.preventDefault();
    // Ignore Enter while a reply is still being processed or spoken
    if (state !== STATE.CHAT || isProcessing) {
      return;
    }
    const text = inputElement.value.trim();
    inputElement.value = '';
    inputElement.style.width = '1ch';
    handleChatInput(text);
  });

  // Auto-resize input as user types (capped at ~70 chars to prevent overflow)
  inputElement.addEventListener('input', () => {
    const maxChars = 70;
    inputElement.style.width = Math.min(maxChars, Math.max(1, inputElement.value.length)) + 'ch';
  });

  // Enable audio on any interaction
  document.addEventListener('click', () => {
    sbaitso.tts?.ensureAudioContext?.();
  }, { once: true });

  document.addEventListener('keydown', () => {
    sbaitso.tts?.ensureAudioContext?.();
  }, { once: true });

  // Mobile tap support - tap terminal to focus input and show keyboard
  const terminal = document.getElementById('terminal');
  const screen = document.getElementById('screen');

  function focusCurrentInput() {
    // Find the active input (either name input or chat input)
    const nameInput = document.getElementById('name-input');
    if (nameInput) {
      nameInput.focus();
      return;
    }
    if (state === STATE.CHAT && !inputContainer.classList.contains('hidden')) {
      inputElement.focus();
    }
  }

  terminal.addEventListener('click', focusCurrentInput);
  screen.addEventListener('click', focusCurrentInput);

  // Start the application
  async function start() {
    // Hide loading screen once we're ready
    hideLoadingScreen();
    clearOutput();
    await startNameEntry();
  }

  // Start immediately - loading is already complete by the time initUI is called
  start().catch((err) => console.error('UI start error:', err));

  console.log('UI initialized');
}

export default { initUI };
