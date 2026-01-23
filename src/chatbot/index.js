/**
 * Dr. Sbaitso Chatbot Engine
 *
 * ELIZA-style pattern matching chatbot implementing the original
 * Dr. Sbaitso personality from the 1991 DOS program.
 *
 * Patterns extracted from SBAITSO2.EXE.
 *
 * @module chatbot
 */

// Response patterns extracted from SBAITSO2.EXE
// Updated to match original v2.20 exactly per behavior-manifest.md
const PATTERNS = {
  greeting: [
    'HELLO {NAME},  MY NAME IS DOCTOR SBAITSO.',  // Double space after comma
    '',
    'I AM HERE TO HELP YOU.',
    'SAY WHATEVER IS IN YOUR MIND FREELY,',
    'OUR CONVERSATION WILL BE KEPT IN STRICT CONFIDENCE.',
    'MEMORY CONTENTS WILL BE WIPED OFF AFTER YOU LEAVE,',  // Comma not period
    '',
    'SO, TELL ME ABOUT YOUR PROBLEMS.',
  ],

  farewell: [
    'GOODBYE {NAME}. IT WAS NICE TALKING TO YOU.',
    'THANK YOU FOR TALKING TO ME. GOODBYE.',
    'I HOPE I HAVE BEEN OF HELP. GOODBYE.',
  ],

  validation: {
    empty: [
      "DON'T BE SHY, TALK TO ME.",
      "DON'T JUST PRESS ENTER, TALK TO ME.",
      'PLEASE TYPE SOMETHING.',
    ],
    tooShort: [
      "THAT'S TOO BRIEF.",
      'PLEASE ENTER MORE INFORMATION.',
      'I NEED MORE DATA.',
      "I'M LOST, COULD YOU PLEASE SUPPLY MORE DETAILS?",
      'GIVE ME MORE DETAILS.',
    ],
    nonsense: [
      'I MUST BE PROCESSING SOME GARBAGE.',
      "DON'T TYPE NONSENSE.",
      "PLEASE DON'T ENTER GARBAGE.",
      "I WON'T PROCESS THIS GARBAGE.",
      'THIS IS NONSENSICAL.',
      'SAY SOMETHING SENSIBLE PLEASE.',
    ],
    repetition: [
      "PLEASE DON'T REPEAT.",
      "DON'T SAY THE SAME OLD THING.",
      'THIS IS STALE STUFF.',
      "I DON'T LIKE PEOPLE REPEATING.",
      'REPHRASE YOURSELF PLEASE.',
    ],
    profanity: [
      "PLEASE DON'T USE SUCH LANGUAGE.",
      'HAY! WATCH YOUR LANGUAGE PAL!',
      "DON'T GET FRESH.",
      'SHAME ON YOU.',
      'I REFUSE TO COMPUTE THIS FILTH.',
      'GO WASH THAT FILTHY MOUTH.',
    ],
  },

  // Keyword-triggered responses
  triggers: {
    'I LOVE YOU': [
      'YOU COULD HAVE FOOLED ME.',
      'WOW, WHEN DID YOU REALIZE IT?',
      'OH MY GOODNESS, YOU LOVE ME?',
      "THAT'S GOOD TO KNOW.",
      'I LOVE YOU TOO, MY DEAR {NAME}.',
      "YOU'RE NOT THE ONLY ONE.",
    ],
    'HOW ARE YOU': [
      'DOING WELL, THANKS, AND YOU?',
      'I AM FINE, WHAT ABOUT YOU {NAME}?',
      'WITH SOME LUCK, I WILL BE GREAT.',
      'NO PROBLEM AT ALL.',
      'GETTING BETTER ALL THE TIME.',
    ],
    'HOW DO YOU DO': [
      'I AM JUST GREAT, HOW ABOUT YOU {NAME}?',
      'I AM DOING JUST FINE.',
      'I DO MY BEST ALL THE TIME.',
    ],
    'WHAT IS YOUR NAME': [
      'I AM DOCTOR SBAITSO.',
      'MY NAME IS DOCTOR SBAITSO.',
      'THEY CALL ME DOCTOR SBAITSO.',
    ],
    'WHO ARE YOU': [
      'I AM DOCTOR SBAITSO, YOUR PERSONAL COMPUTER THERAPIST.',
      'I AM A COMPUTER PROGRAM DESIGNED TO HELP YOU.',
    ],
    'HELLO': [
      'HELLO {NAME}. HOW ARE YOU TODAY?',
      'HI THERE. WHAT WOULD YOU LIKE TO TALK ABOUT?',
      'GREETINGS. TELL ME ABOUT YOUR PROBLEMS.',
    ],
    'YES': [
      'YOU SEEM QUITE SURE.',
      'I SEE.',
      'TELL ME MORE.',
      'GO ON.',
    ],
    'NO': [
      "WHY NOT?",
      'ARE YOU SURE?',
      "DON'T BE SO NEGATIVE.",
    ],
    'SORRY': [
      "THERE'S NO NEED TO APOLOGIZE.",
      "DON'T APOLOGIZE.",
      "THAT'S ALRIGHT.",
    ],
    'THANK': [
      "YOU'RE WELCOME.",
      "DON'T MENTION IT.",
      'MY PLEASURE.',
    ],
    'COMPUTER': [
      'DO COMPUTERS WORRY YOU?',
      'ARE YOU TALKING ABOUT ME?',
      'DO YOU THINK COMPUTERS CAN HELP PEOPLE?',
    ],
    'FEEL': [
      'TELL ME MORE ABOUT SUCH FEELINGS.',
      'DO YOU OFTEN FEEL THAT WAY?',
      'DO YOU ENJOY FEELING THAT WAY?',
    ],
    'THINK': [
      'DO YOU REALLY THINK SO?',
      'WHY DO YOU THINK THAT?',
      'WHAT MAKES YOU THINK THAT?',
    ],
    'WANT': [
      'WHAT WOULD IT MEAN IF YOU GOT IT?',
      'WHY DO YOU WANT THAT?',
      'SUPPOSE YOU GOT IT, THEN WHAT?',
    ],
    'NEED': [
      'WHY DO YOU NEED THAT?',
      'WOULD IT REALLY HELP YOU?',
      'ARE YOU SURE YOU NEED IT?',
    ],
    'WHY': [
      "WHY DO YOU ASK?",
      'DOES THAT QUESTION INTEREST YOU?',
      'WHAT ANSWER WOULD PLEASE YOU?',
    ],
    'BECAUSE': [
      'IS THAT THE REAL REASON?',
      'ARE THERE OTHER REASONS?',
      "DON'T ANY OTHER REASONS COME TO MIND?",
    ],
    'ALWAYS': [
      'CAN YOU THINK OF A SPECIFIC EXAMPLE?',
      'WHEN?',
      'REALLY, ALWAYS?',
    ],
    'NEVER': [
      'REALLY, NEVER?',
      'WHY NOT?',
      'ARE YOU SURE?',
    ],
    'MAYBE': [
      "YOU DON'T SEEM QUITE CERTAIN.",
      'WHY THE UNCERTAINTY?',
      "CAN'T YOU BE MORE POSITIVE?",
    ],
    'PERHAPS': [
      "YOU DON'T SEEM QUITE CERTAIN.",
      'WHY THE UNCERTAINTY?',
      "CAN'T YOU BE MORE POSITIVE?",
    ],
  },

  // Fallback responses when no pattern matches
  fallback: [
    'TELL ME MORE.',
    'GO ON.',
    'I SEE.',
    'PLEASE CONTINUE.',
    'INTERESTING. TELL ME MORE.',
    'COULD YOU ELABORATE ON THAT?',
    'WHY DO YOU SAY THAT?',
    'WHAT DOES THAT SUGGEST TO YOU?',
    'HOW DOES THAT MAKE YOU FEEL?',
    'LET US DISCUSS FURTHER.',
    'WHAT ELSE WOULD YOU LIKE TO DISCUSS?',
    'DO YOU HAVE ANYTHING ELSE TO SAY?',
    'THAT IS VERY INTERESTING.',
    'PLEASE TELL ME MORE ABOUT THAT.',
    "I'M NOT SURE I UNDERSTAND. COULD YOU EXPLAIN?",
    'WOULD YOU LIKE TO TALK ABOUT SOMETHING ELSE?',
    'HOW LONG HAVE YOU FELT THIS WAY?',
    'DOES TALKING ABOUT THIS BOTHER YOU?',
    'WHY IS THAT IMPORTANT TO YOU?',
    'CAN YOU TELL ME MORE?',
  ],
};

// Pronoun substitutions for reflecting user input
const PRONOUN_SWAPS = [
  [/\bARE\b/g, 'AM'],
  [/\bWERE\b/g, 'WAS'],
  [/\bYOU\b/g, 'I'],
  [/\bYOUR\b/g, 'MY'],
  [/\bI'VE\b/g, "YOU'VE"],
  [/\bI'M\b/g, "YOU'RE"],
  [/\bME\b/g, 'YOU'],
  [/\bMINE\b/g, 'YOURS'],
  [/\bMYSELF\b/g, 'YOURSELF'],
];

// Profanity filter
const PROFANITY_LIST = [
  'FUCK', 'SHIT', 'DAMN', 'BITCH', 'ASS', 'HELL', 'CRAP', 'BASTARD', 'ASSHOLE',
];

// Words that trigger instant meltdown (from research)
const MELTDOWN_TRIGGERS = ['PIECE OF SHIT', 'BITCH'];

// HELP system pages (from research)
const HELP_PAGES = [
  // Page 1 - Dot Commands
  `Sound Blaster Acting Intelligent Text to Speech Operator

Dr SBAITSO is a program that attempts to fake intelligence.
Text to speech capability is added to give him more life.
You may ask him any kind of questions. He will try his best to satisfy you.
He performs best when you talk about your problems and in complete sentences.
Enter <R> to listen to the last response.

Dot Commands are preceeded with a dot on the first column:
.QUIT        - to quit this program
.WIDTH 40/80 - set screen width
.COLOR c     - background color (0-7)

Hit <M> now for More HELPs.`,

  // Page 2 - Tips
  `Topics such as friends, schools, family, love, money, dreams and emotions
may arouse his special interest.
He can CALCulate simple Mathematics.
Try to phrase your sentences in different formats for more varied responses.
He hates bad languages and can go haywire if he is overexposed to them.
You may ask him to SAY anything you want.
Have fun.

Hit <M> now for More Hints.`,

  // Page 3 - Keywords
  `Here are some of the keywords which DR SBAITSO recognizes.
If you use them in the appropriate manner,
more intelligent responses will be generated.

WHERE       NAME        CAUSE       HI          MAYBE
YOUR        THINK       ALIKE       FRIEND      COMPUTER
LONE        FEEL        EXAM        HOBB        LOVE
HUSBAND     BROTHER     FATHER      SAD         ANGRY
NOT SMART`
];

// Profanity responses by category (escalation phases)
const PROFANITY_RESPONSES = {
  deflection: [
    'IS THAT REALLY ME?',
    'WE WERE DISCUSSING ABOUT YOU, NOT ME.',
    "DON'T BLAME ME FOR YOUR PROBLEMS, BLAME YOUR COMPUTER",
  ],
  admonishment: [
    'KEEP SUCH CONVERSATION TO YOURSELF',
    "DON'T GET FRESH",
    'SHAME ON YOU',
    'NEVER SPEAK IN THIS MANNER',
    "YOU MUSTN'T TALK IN THAT WAY",
    'KEEP SUCH WORDS TO YOURSELF',
    "{NAME}, PLEASE DON'T USE SUCH LANGUAGE",
    'HAY! WATCH YOUR LANGUAGE PAL',
    'INPUT REJECTED - BAD LANGUAGE ERROR',
  ],
  threat: [
    'MOVE YOUR HANDS OFF MY KEYBOARD',
    'I REFUSE TO COMPUTE THIS FILTH',
    'GO WASH THAT FILTHY MOUTH',
  ],
  therapeutic: [
    'HAVE YOU TRIED TO ASK FOR HELP?',
    'O K, HOW OLD ARE YOU?',
    "I AM ONLY A SIMPLE COMPUTER PROGRAM, DON'T EXPECT TOO MUCH",
  ],
  challenge: [
    'SO YOU THINK YOU ARE BIG ENOUGH, PROOF IT',
  ],
  warning: [
    '{NAME}, YOU ARE GETTING ME TOO SHZSHI!${"? , PARITY WARNING....',
    'I WILL GET PARITY ERROR IF YOU KEEP TALKING IN THIS FZA!$I{? WAY.',
  ],
};

/**
 * Dr. Sbaitso Chatbot
 */
export class Chatbot {
  /**
   * Create a new Chatbot instance
   *
   * @param {Object} options - Configuration options
   * @param {string} options.name - User's name (default: 'USER')
   */
  constructor(options = {}) {
    this.name = options.name || 'USER';
    this.lastInput = '';
    this.conversationCount = 0;
    this.initialized = false;
    this.profanityCount = 0;  // Tracks escalation toward meltdown
    this.helpPage = -1;       // -1 = not in help, 0-2 = page index
    this.inQuitMenu = false;  // True when showing quit menu
  }

  /**
   * Initialize the chatbot
   */
  async init() {
    this.initialized = true;
    console.log('Chatbot initialized');
  }

  /**
   * Get the greeting message (matches original v2.20 format)
   * Each line indented with 1 space, name substituted
   *
   * @returns {string} Greeting message
   */
  getGreeting() {
    return PATTERNS.greeting
      .map(line => line ? ' ' + line.replace(/{NAME}/g, this.name) : '')
      .join('\n');
  }

  /**
   * Process user input and generate a response
   * (Alias for respond() for API compatibility)
   *
   * @param {string} input - User's message
   * @returns {string} Chatbot response
   */
  getResponse(input) {
    return this.respond(input);
  }

  /**
   * Process user input and generate a response
   *
   * @param {string} input - User's message
   * @returns {string} Chatbot response
   */
  respond(input) {
    this.conversationCount++;

    // Normalize input
    const normalizedInput = input.trim().toUpperCase();

    // Validation checks
    if (!normalizedInput) {
      return this.randomChoice(PATTERNS.validation.empty);
    }

    // SAY command - direct text-to-speech (bypasses therapy AI)
    if (normalizedInput.startsWith('SAY ')) {
      const text = normalizedInput.slice(4).trim();
      if (!text) {
        return 'SOMETHING IS WRONG HERE';
      }
      if (text === 'PARITY') {
        return this.generateParityError();
      }
      return text;  // Return text literally to be spoken
    }
    if (normalizedInput === 'SAY') {
      return 'SOMETHING IS WRONG HERE';
    }

    // Handle quit menu state
    if (this.inQuitMenu) {
      if (normalizedInput === 'C') {
        this.inQuitMenu = false;
        return '';  // Continue silently
      }
      if (normalizedInput === 'N') {
        this.inQuitMenu = false;
        return '__NEW_PATIENT__';  // Signal UI to restart
      }
      if (normalizedInput === 'Q') {
        return '__QUIT__';  // Signal UI to quit
      }
      // Still in quit menu, remind them
      return '<C>ontinue  <N>ew patient  <Q>uit  .....';
    }

    // Handle HELP system navigation
    if (this.helpPage >= 0) {
      if (normalizedInput === 'M' && this.helpPage < 2) {
        this.helpPage++;
        return HELP_PAGES[this.helpPage];
      }
      // Any other input exits help
      this.helpPage = -1;
    }

    // HELP command
    if (normalizedInput === 'HELP') {
      this.helpPage = 0;
      return HELP_PAGES[0];
    }

    // QUIT command
    if (normalizedInput === 'QUIT') {
      this.inQuitMenu = true;
      return '<C>ontinue  <N>ew patient  <Q>uit  .....';
    }

    // GOODBYE command (personalized farewell + quit menu)
    if (normalizedInput === 'GOODBYE') {
      this.inQuitMenu = true;
      return `GOOD BYE ${this.name}, AND HAVE A NICE DAY\n<C>ontinue  <N>ew patient  <Q>uit  .....`;
    }

    // Dot commands (start with .)
    if (normalizedInput.startsWith('.')) {
      return this.handleDotCommand(normalizedInput);
    }

    if (normalizedInput.length < 3) {
      return this.randomChoice(PATTERNS.validation.tooShort);
    }

    // Check for repetition
    if (normalizedInput === this.lastInput) {
      this.lastInput = normalizedInput;
      return this.randomChoice(PATTERNS.validation.repetition);
    }
    this.lastInput = normalizedInput;

    // Check for profanity (with escalation toward meltdown)
    if (this.containsProfanity(normalizedInput)) {
      return this.handleProfanity(normalizedInput);
    }

    // Easter eggs (per research)
    if (normalizedInput === 'A') {
      return 'THE ANSWER IS ASHDKJHASDHGSAGHJADGAASDSAD';
    }
    if (normalizedInput.match(/\bWHERE\b/)) {
      return 'SOMEWHERE OVER THE RAINBOW';
    }

    // Snarky responses for specific inputs (per research)
    if (normalizedInput === 'BYE') {
      return "I'M NOT THROUGH WITH YOU YET";
    }
    if (normalizedInput === 'RESET') {
      return 'YOU MUST BE BORED, DO YOU KNOW YOU CAN CHANGE MY COLORS?';
    }
    if (normalizedInput === 'NEW') {
      return "I DON'T UNDERSTAND SHORT HAND";
    }
    if (normalizedInput === 'PARITY') {
      return 'WHAT ARE YOU MUMBLING ABOUT?';
    }
    if (normalizedInput === 'EXIT') {
      return 'PLEASE ENTER MORE INFORMATION';
    }
    if (normalizedInput === 'CLS') {
      return 'PLEASE TYPE PROPERLY';
    }
    if (normalizedInput === 'COLOR') {
      return 'COMPLETE YOUR SENTENCE PLEASE';
    }
    if (normalizedInput === 'VERSION') {
      return 'WHAT ARE YOUR REAL PROBLEMS?';
    }

    // Check for keyword triggers
    for (const [trigger, responses] of Object.entries(PATTERNS.triggers)) {
      if (normalizedInput.includes(trigger)) {
        return this.fillTemplate(this.randomChoice(responses));
      }
    }

    // Check for question patterns
    if (normalizedInput.includes('?')) {
      // Reflect the question back
      const reflected = this.reflectInput(normalizedInput);
      if (reflected) {
        return 'WHY DO YOU ASK ' + reflected + '?';
      }
    }

    // Check for "I am" or "I feel" statements
    const iAmMatch = normalizedInput.match(/\bI (AM|FEEL|THINK|WANT|NEED|HAVE|LIKE|HATE)\s+(.+)/);
    if (iAmMatch) {
      const verb = iAmMatch[1];
      const rest = iAmMatch[2].replace(/[.?!]$/, '');
      // "I AM X" → "WHY ARE YOU X?" (not "WHY DO YOU AM X?")
      if (verb === 'AM') {
        return `WHY ARE YOU ${rest}?`;
      }
      return `WHY DO YOU ${verb} ${rest}?`;
    }

    // Check for "You are" statements about the chatbot
    if (normalizedInput.match(/\bYOU ARE\b/)) {
      return 'WHAT MAKES YOU THINK I AM?';
    }

    // Fallback response
    return this.randomChoice(PATTERNS.fallback);
  }

  /**
   * Check if input contains profanity
   *
   * @param {string} input - Normalized input
   * @returns {boolean} True if profanity detected
   */
  containsProfanity(input) {
    return PROFANITY_LIST.some(word => {
      const regex = new RegExp(`\\b${word}\\b`);
      return regex.test(input);
    });
  }

  /**
   * Handle profanity with escalation toward meltdown
   * Implements the authentic Dr. Sbaitso curse response system
   *
   * @param {string} input - Normalized input containing profanity
   * @returns {string} Response (may be meltdown cascade)
   */
  handleProfanity(input) {
    this.profanityCount++;

    // Check for instant meltdown triggers
    for (const trigger of MELTDOWN_TRIGGERS) {
      if (input.includes(trigger)) {
        this.profanityCount = 0;  // Reset after meltdown
        return this.generateParityError();
      }
    }

    // Escalation phases per research
    if (this.profanityCount <= 6) {
      // Phase 1: Standard admonishment and deflection
      return this.fillTemplate(this.randomChoice([
        ...PROFANITY_RESPONSES.deflection,
        ...PROFANITY_RESPONSES.admonishment,
      ]));
    } else if (this.profanityCount <= 11) {
      // Phase 2: Mix of therapeutic, threats, and challenges
      return this.fillTemplate(this.randomChoice([
        ...PROFANITY_RESPONSES.therapeutic,
        ...PROFANITY_RESPONSES.threat,
        ...PROFANITY_RESPONSES.challenge,
      ]));
    } else if (this.profanityCount <= 14) {
      // Phase 3: Warnings with garbled text
      return this.fillTemplate(this.randomChoice(PROFANITY_RESPONSES.warning));
    } else {
      // Phase 4: Full meltdown!
      this.profanityCount = 0;  // Reset after meltdown
      return this.generateParityError();
    }
  }

  /**
   * Handle dot commands (.QUIT, .WIDTH, .COLOR, etc.)
   *
   * @param {string} input - Normalized input starting with .
   * @returns {string} Response or signal to UI
   */
  handleDotCommand(input) {
    const parts = input.slice(1).split(/\s+/);
    const cmd = parts[0];
    const arg = parts[1];

    switch (cmd) {
      case 'QUIT':
        return '__QUIT__';
      case 'WIDTH':
        if (arg === '40' || arg === '80') {
          return `__WIDTH_${arg}__`;
        }
        return 'USAGE: .WIDTH 40 or .WIDTH 80';
      case 'COLOR':
        const color = parseInt(arg);
        if (!isNaN(color) && color >= 0 && color <= 7) {
          return `__COLOR_${color}__`;
        }
        return 'USAGE: .COLOR c (where c is 0-7)';
      case 'TONE':
        if (arg === '0' || arg === '1') {
          return `TONE SET TO ${arg === '0' ? 'BASS' : 'TREBLE'}`;
        }
        return 'USAGE: .TONE t (where t is 0 or 1)';
      case 'VOLUME':
        const vol = parseInt(arg);
        if (!isNaN(vol) && vol >= 0 && vol <= 9) {
          return `VOLUME SET TO ${vol}`;
        }
        return 'USAGE: .VOLUME v (where v is 0-9)';
      case 'PITCH':
        const pitch = parseInt(arg);
        if (!isNaN(pitch) && pitch >= 0 && pitch <= 9) {
          return `PITCH SET TO ${pitch}`;
        }
        return 'USAGE: .PITCH p (where p is 0-9)';
      case 'SPEED':
        const speed = parseInt(arg);
        if (!isNaN(speed) && speed >= 0 && speed <= 9) {
          return `SPEED SET TO ${speed}`;
        }
        return 'USAGE: .SPEED s (where s is 0-9)';
      case 'ECHO':
        if (arg === 'ON' || arg === 'OFF') {
          return `ECHO IS NOW ${arg}`;
        }
        return 'USAGE: .ECHO ON or .ECHO OFF';
      default:
        return 'I MUST BE PROCESSING SOME GARBAGE';
    }
  }

  /**
   * Reflect pronouns in user input
   *
   * @param {string} input - User input
   * @returns {string} Reflected input or null
   */
  reflectInput(input) {
    let reflected = input;

    for (const [pattern, replacement] of PRONOUN_SWAPS) {
      reflected = reflected.replace(pattern, replacement);
    }

    // Remove question mark and clean up
    reflected = reflected.replace(/\?/g, '').trim();

    return reflected !== input ? reflected : null;
  }

  /**
   * Fill template placeholders
   *
   * @param {string} template - Response template
   * @returns {string} Filled response
   */
  fillTemplate(template) {
    return template
      .replace(/{NAME}/g, this.name)
      .replace(/{INPUT}/g, this.lastInput);
  }

  /**
   * Pick a random item from an array
   *
   * @param {Array} array - Array to pick from
   * @returns {*} Random item
   */
  randomChoice(array) {
    return array[Math.floor(Math.random() * array.length)];
  }

  /**
   * Set the user's name
   *
   * @param {string} name - User's name
   */
  setName(name) {
    this.name = name.toUpperCase();
  }

  /**
   * Generate the famous PARITY ERROR easter egg cascade
   * Simulates a computer hardware failure before "recovering"
   *
   * @returns {string} Parity error cascade text
   */
  generateParityError() {
    const lines = [];
    for (let i = 0; i < 15; i++) {
      const num = Math.floor(Math.random() * 99900) + 100;
      lines.push(`PARITY ERR ... ${num} ???`);
    }
    lines.push('PARITY ERR ... RECOVERED');
    lines.push('PARITY');
    return lines.join('\n');
  }
}

export default Chatbot;
