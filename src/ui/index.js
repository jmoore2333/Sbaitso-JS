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
};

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
  let isSpeaking = false;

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

  // Handle special chatbot signals
  function handleSignal(response) {
    // Check for width signal
    const widthMatch = response.match(/__WIDTH_(\d+)__/);
    if (widthMatch) {
      setWidthMode(widthMatch[1]);
      return null; // Don't display this
    }

    // Check for color signal
    const colorMatch = response.match(/__COLOR_(\d)__/);
    if (colorMatch) {
      setBackgroundColor(colorMatch[1]);
      return null; // Don't display this
    }

    // Check for quit signal
    if (response === '__QUIT__') {
      showQuitScreen();
      return null;
    }

    // Check for new patient signal
    if (response === '__NEW_PATIENT__') {
      // Restart with new name
      clearOutput();
      startNameEntry();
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

  // Speak text and wait for completion
  async function speakAndWait(text) {
    if (isSpeaking) return;
    isSpeaking = true;
    try {
      await sbaitso.speak(text);
    } catch (err) {
      console.error('TTS error:', err);
    }
    isSpeaking = false;
  }

  // Speak a single letter
  async function speakLetter(letter) {
    // Map letter to speakable form
    const letterName = letter.toUpperCase();
    try {
      await sbaitso.speak(letterName);
    } catch (err) {
      // Ignore TTS errors for letters
    }
  }

  // Name entry phase
  async function startNameEntry() {
    state = STATE.NAME_ENTRY;
    hideInput();

    const prompt = 'Please enter your name ...';
    appendText(prompt);

    // Speak the prompt
    await speakAndWait(prompt);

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

    output.appendChild(nameInput);
    output.appendChild(cursor);
    nameInput.focus();

    // Auto-resize input as user types (capped to prevent overflow)
    nameInput.addEventListener('input', () => {
      const maxChars = 30;
      nameInput.style.width = Math.min(maxChars, Math.max(1, nameInput.value.length)) + 'ch';
    });

    // Handle keypress for letter-by-letter TTS
    nameInput.addEventListener('keypress', async (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const name = nameInput.value.trim();
        if (name && /^[a-zA-Z]+$/.test(name)) {
          userName = name.toUpperCase();
          sbaitso.chatbot.setName(userName);

          // Remove name input elements
          nameInput.remove();
          cursor.remove();

          // Show the entered name
          appendText('\n');

          // Start greeting
          await startGreeting();
        } else if (name) {
          // Invalid input - speak error
          await speakAndWait('Enter alphabets only');
        }
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        // Speak the letter as it's typed
        setTimeout(() => speakLetter(e.key), 50);
      }
    });
  }

  // Greeting phase
  async function startGreeting() {
    state = STATE.GREETING;
    hideInput();

    for (const line of greetingLines) {
      const displayLine = line.replace('{NAME}', userName);
      appendText(' ' + displayLine + '\n');

      if (displayLine.trim()) {
        await speakAndWait(displayLine.replace('{NAME}', userName));
      }
    }

    // Transition to chat
    appendText('\n');
    state = STATE.CHAT;
    showInput();
  }

  // Handle chat input
  async function handleChatInput(text) {
    if (isProcessing || !text.trim()) return;
    isProcessing = true;
    hideInput();

    // Echo user input with yellow ">" prompt (matching original)
    appendUserInput(text);

    // Get response
    const rawResponse = sbaitso.chatbot.getResponse(text);

    // Handle any special signals
    const response = handleSignal(rawResponse);

    // If it was a signal, no display needed
    if (response === null) {
      showInput();
      isProcessing = false;
      return;
    }

    // Display and speak response (with 1-space indent like original)
    const lines = response.split('\n');
    for (const line of lines) {
      appendText(' ' + line + '\n');
    }
    appendText('\n');

    // Ensure text is visible before speaking starts
    scrollToBottom();

    await speakAndWait(response);

    showInput();
    scrollToBottom();
    isProcessing = false;
  }

  // Set up input handling
  inputElement.addEventListener('keypress', async (e) => {
    if (e.key === 'Enter' && state === STATE.CHAT) {
      e.preventDefault();
      const text = inputElement.value.trim();
      inputElement.value = '';
      inputElement.style.width = '1ch';
      // Handle input (including empty input - chatbot will respond appropriately)
      await handleChatInput(text);
    }
  });

  // Auto-resize input as user types (capped at ~70 chars to prevent overflow)
  inputElement.addEventListener('input', () => {
    const maxChars = 70;
    inputElement.style.width = Math.min(maxChars, Math.max(1, inputElement.value.length)) + 'ch';
  });

  // Enable audio on any interaction
  document.addEventListener('click', () => {
    sbaitso.tts.ensureAudioContext();
  }, { once: true });

  document.addEventListener('keydown', () => {
    sbaitso.tts.ensureAudioContext();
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
  start();

  console.log('UI initialized');
}

export default { initUI };
