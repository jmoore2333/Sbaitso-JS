/**
 * UI Controller
 *
 * DOS-authentic terminal interface matching the original Dr. Sbaitso:
 * - Loading screen during JS-DOS initialization
 * - Name entry phase with letter-by-letter TTS
 * - Greeting sequence
 * - Chat phase
 * - Width and color mode changes
 * - The crisis message, and the crisis line under the terminal
 *   (src/chatbot/safety.js)
 *
 * @module ui
 */

import { isParityCascade, isSignal, spokenText } from '../chatbot/index.js';
import { CRISIS_LINES, CRISIS_SIGNAL, CRISIS_SPEECH, isCrisisMessage } from '../chatbot/safety.js';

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

/** Longest name: letters past it are not spoken and not kept. */
export const NAME_MAX_LENGTH = 30;

/**
 * Characters the name input holds: as many as the chat input (index.html),
 * so a sentence typed at the first prompt reaches the crisis check whole.
 */
export const NAME_INPUT_MAX_LENGTH = 200;

// Pause after each line of a PARITY ERR cascade as it appears (about a
// second for all 17 lines)
const CASCADE_LINE_MS = 60;

// Chatbot signals and the UI action each one triggers
const SIGNAL_ACTIONS = [
  [/^__WIDTH_(40|80)__$/, 'width'],
  [/^__COLOR_([0-7])__$/, 'color'],
  [/^__QUIT__$/, 'quit'],
  [/^__NEW_PATIENT__$/, 'newPatient'],
  [new RegExp(`^${CRISIS_SIGNAL}$`), 'crisis'],
];

/**
 * @typedef {Object} ReplyPlan
 * @property {?string} action - 'width', 'color', 'quit', 'newPatient',
 *   'crisis', or null for a plain reply
 * @property {?string} value - The width or color number, else null
 * @property {string} display - Text to show ('' for none)
 * @property {string} speech - Text to speak ('' for none)
 */

/**
 * Decide what the UI does with a chatbot response. Signals print nothing;
 * the crisis signal shows the crisis message and speaks CRISIS_SPEECH. A
 * reply is shown in full and spoken as spokenText() says, so a PARITY
 * cascade speaks only "PARITY" (manifest 2.2).
 *
 * @param {string} response - Chatbot response or UI signal
 * @returns {ReplyPlan}
 */
export function planReply(response) {
  const text = String(response ?? '');
  for (const [pattern, action] of SIGNAL_ACTIONS) {
    const match = text.match(pattern);
    if (match) {
      return { action, value: match[1] ?? null, display: '', speech: spokenText(text) };
    }
  }
  // Any other signal is unknown: neither shown nor spoken, never leaked
  if (isSignal(text)) {
    return { action: null, value: null, display: '', speech: '' };
  }
  return { action: null, value: null, display: text, speech: spokenText(text) };
}

/**
 * Pause after each displayed line of a reply: a PARITY cascade scrolls in
 * line by line, anything else appears at once. No pause for users who ask
 * for reduced motion.
 *
 * @param {string} reply - Reply text as displayed
 * @param {Object} [options]
 * @param {boolean} [options.reducedMotion=false] - prefers-reduced-motion
 * @returns {number} Milliseconds to wait after each line (0 for none)
 */
export function lineDelay(reply, { reducedMotion = false } = {}) {
  return isParityCascade(reply) && !reducedMotion ? CASCADE_LINE_MS : 0;
}

/**
 * Build the crisis message as DOM nodes: text nodes and links, never HTML.
 * Web links open in a new tab without access to this page.
 *
 * @param {Document} doc - Document that creates the nodes
 * @param {ReadonlyArray<ReadonlyArray<string|{href: string, text: string, external?: boolean}>>} [lines]
 *   Lines of text and links (default: CRISIS_LINES)
 * @returns {HTMLElement} Block for the terminal output
 */
export function buildCrisisBlock(doc, lines = CRISIS_LINES) {
  const block = doc.createElement('span');
  block.setAttribute('class', 'crisis');
  for (const parts of lines) {
    const line = doc.createElement('span');
    line.setAttribute('class', 'crisis-line');
    for (const part of parts) {
      if (typeof part === 'string') {
        line.appendChild(doc.createTextNode(part));
        continue;
      }
      const link = doc.createElement('a');
      link.setAttribute('href', part.href);
      if (part.external) {
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener noreferrer');
      }
      link.appendChild(doc.createTextNode(part.text));
      line.appendChild(link);
    }
    block.appendChild(line);
    // A line break in the text as well, for screen readers and copying; the
    // block layout already puts each line on its own row
    block.appendChild(doc.createTextNode('\n'));
  }
  return block;
}

/**
 * @typedef {Object} NamePlan
 * @property {?string} action - 'crisis' (show the crisis message, then ask
 *   again), 'name' (greet the user), 'error' (ENTER ALPHABETS ONLY, then ask
 *   again), or null for an empty entry, which does nothing
 * @property {string} name - The uppercased name, at most NAME_MAX_LENGTH
 *   letters ('' unless action is 'name')
 */

/**
 * Decide what the name prompt does with the text typed there. The crisis
 * check comes first and sees the whole text, because someone may type a
 * sentence at the first prompt they see. Only then is the text checked as a
 * name: letters only, cut to NAME_MAX_LENGTH.
 *
 * @param {string} typed - Text typed at the name prompt
 * @returns {NamePlan}
 */
export function planNameEntry(typed) {
  const text = String(typed ?? '').trim();
  if (!text) {
    return { action: null, name: '' };
  }
  if (isCrisisMessage(text)) {
    return { action: 'crisis', name: '' };
  }
  if (/^[a-zA-Z]+$/.test(text)) {
    return { action: 'name', name: text.slice(0, NAME_MAX_LENGTH).toUpperCase() };
  }
  return { action: 'error', name: '' };
}

/**
 * Create the inline name input: plain text without autocomplete, labelled
 * for screen readers, holding NAME_INPUT_MAX_LENGTH characters.
 *
 * @param {Document} doc - Document that creates the element
 * @returns {HTMLInputElement}
 */
export function createNameInput(doc) {
  const nameInput = doc.createElement('input');
  nameInput.type = 'text';
  nameInput.id = 'name-input';
  nameInput.maxLength = NAME_INPUT_MAX_LENGTH;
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
  return nameInput;
}

/** @returns {boolean} The user asked for reduced motion */
function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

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
  const crisisFooter = document.getElementById('crisis-footer');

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

  // Act on a chatbot signal (see planReply); plain replies need nothing here
  function handleSignal(plan) {
    switch (plan.action) {
      case 'width':
        setWidthMode(plan.value);
        break;
      case 'color':
        setBackgroundColor(plan.value);
        break;
      case 'quit':
        quit();
        break;
      case 'newPatient':
        // Forget the previous patient, then restart with a new name
        sbaitso.resetConversation();
        clearOutput();
        if (crisisFooter) crisisFooter.hidden = true;
        startNameEntry().catch((err) => console.error('Name entry error:', err));
        break;
      case 'crisis':
        showCrisisMessage();
        break;
      default:
        break;
    }
  }

  // The latest crisis message, until the input line under it is back
  let crisisBlock = null;

  // Show the crisis message in the terminal output: the role=log live region
  // announces it to screen readers, and it is scrolled into view. The crisis
  // line under the terminal then stays for the rest of the conversation
  // (owner decision, 2026-12-05): nothing shows it before a match, and a new
  // patient hides it again.
  function showCrisisMessage() {
    crisisBlock = buildCrisisBlock(document);
    output.appendChild(crisisBlock);
    if (crisisFooter) crisisFooter.hidden = false;
    keepCrisisInView();
  }

  // The page grows with the conversation, so the crisis line can land below
  // the fold: bring it into view, then the message, which wins when both do
  // not fit on the screen. Runs again once the input line is back, since
  // that pushes the crisis line down.
  function keepCrisisInView() {
    if (!crisisBlock) return;
    crisisFooter?.scrollIntoView?.({ block: 'nearest' });
    crisisBlock.scrollIntoView?.({ block: 'nearest' });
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

  // Speak a single letter (queued behind any earlier speech). Raising
  // letterEpoch drops the letters still waiting in the queue.
  let letterEpoch = 0;

  function speakLetter(letter) {
    const epoch = letterEpoch;
    return queueSpeech(() => (epoch === letterEpoch ? sbaitso.speak(letter.toUpperCase()) : undefined));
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
    const nameInput = createNameInput(document);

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

      // Speak each letter as it is typed (only letters that were inserted),
      // up to the longest name
      if (e.inputType === 'insertText' && /^[a-zA-Z]$/.test(e.data || '') &&
          nameInput.value.length <= NAME_MAX_LENGTH) {
        speakLetter(e.data);
      }
    });

    nameInput.addEventListener('keypress', async (e) => {
      if (e.key !== 'Enter') {
        return;
      }
      e.preventDefault();
      const typed = nameInput.value;
      const plan = planNameEntry(typed);
      if (submitted || !plan.action) {
        return;
      }
      submitted = true;

      // Keep the entered text on screen after the prompt
      removeNameInput();
      appendText(typed + '\n');

      if (plan.action === 'crisis') {
        // The crisis safety net comes before the name check too: someone
        // may type it at the first prompt they see. The help line is spoken
        // next, without the typed letters still waiting; then ask again.
        letterEpoch++;
        showCrisisMessage();
        await speakAndWait(CRISIS_SPEECH);
        appendText(NAME_PROMPT);
        showNameInput();
        keepCrisisInView();
        crisisBlock = null;
      } else if (plan.action === 'name') {
        userName = plan.name;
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

  // Display a reply with a 1-space indent, like the original. A PARITY
  // cascade appears line by line (see lineDelay), at once in a hidden tab,
  // whose timers the browser throttles.
  async function showReply(reply) {
    const delay = lineDelay(reply, { reducedMotion: prefersReducedMotion() });
    for (const line of reply.split('\n')) {
      appendText(' ' + line + '\n');
      if (delay && !document.hidden) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
    appendText('\n');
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

      // Act on signals; they and the quit menu's silent "continue" print
      // nothing. A PARITY cascade is shown in full but speaks only PARITY.
      const plan = planReply(sbaitso.chatbot.getResponse(text));
      handleSignal(plan);
      if (plan.display) {
        await showReply(plan.display);
        // Ensure text is visible before speaking starts
        scrollToBottom();
      }
      if (plan.speech) {
        await speakAndWait(plan.speech);
      }
    } catch (err) {
      console.error('Chat error:', err);
    } finally {
      // Never leave the session without an input line
      isProcessing = false;
      if (state === STATE.CHAT) {
        showInput();
        scrollToBottom();
        keepCrisisInView();
      }
      crisisBlock = null;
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

  function focusCurrentInput(event) {
    // A tap on a link (crisis message, footer) follows the link; focusing
    // the input would pop up the on-screen keyboard under it
    if (event?.target?.closest?.('a')) {
      return;
    }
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
