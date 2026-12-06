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

import { CRISIS_SIGNAL, CRISIS_SPEECH, isCrisisMessage, straightenQuotes } from './safety.js';

export { CRISIS_SIGNAL };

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
    // Empty input has a single answer (manifest 8.1)
    empty: 'PLEASE TYPE SOMETHING',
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

// Pronoun reflection (first <-> second person) for echoing the patient's words.
// The original answers in the second person: "I LOVE MY HUSBAND" ->
// "ARE YOU HAPPY WHEN YOU LOVE YOUR HUSBAND", "BECAUSE I AM LONELY" ->
// "YOU ARE LONELY , SO WHAT?" (docs/research/validation-keywords.md) and
// "MY MOTHER IS MEAN" -> "HOW OLD IS YOUR MOTHER?" (keyword-triggers.md).
// Applied one token at a time, so a word is swapped at most once.
const REFLECTIONS = {
  I: 'YOU',
  ME: 'YOU',
  MY: 'YOUR',
  MINE: 'YOURS',
  MYSELF: 'YOURSELF',
  AM: 'ARE',
  "I'M": "YOU'RE",
  "I'VE": "YOU'VE",
  "I'LL": "YOU'LL",
  "I'D": "YOU'D",
  YOUR: 'MY',
  YOURS: 'MINE',
  YOURSELF: 'MYSELF',
  "YOU'RE": "I'M",
  "YOU'VE": "I'VE",
  "YOU'LL": "I'LL",
  "YOU'D": "I'D",
};

// Context for "YOU": a subject ("YOU ARE", "DO YOU", "THE WAY YOU TALK")
// becomes "I", an object ("I LOVE YOU", "ANGRY AT YOU", "I LIKE YOU A LOT")
// becomes "ME".
//
// In a question these auxiliaries come before their subject, so a "YOU" after
// them is the subject even at the end of a clause: "HOW OLD ARE YOU" ->
// "HOW OLD AM I", "YOU LIKE ME, DON'T YOU" -> "I LIKE YOU, DON'T I".
const INVERTING = new Set([
  'ARE', "AREN'T", 'WERE', "WEREN'T", 'DO', "DON'T", 'DID', "DIDN'T",
  'CAN', "CAN'T", 'COULD', "COULDN'T", 'WILL', "WON'T", 'WOULD', "WOULDN'T",
  'SHALL', 'SHOULD', "SHOULDN'T", 'MAY', 'MIGHT', 'MUST',
]);
// HAVE and HAD invert too ("HAVE YOU SEEN IT", "HAVE YOU?"), but as main verbs
// they take "YOU" as their object ("I HAVE YOU").
const PERFECT = new Set(['HAVE', "HAVEN'T", 'HAD', "HADN'T"]);
// AM and WAS never invert with "YOU": "IT WAS YOU" -> "IT WAS ME".
const AUXILIARIES = new Set([...INVERTING, ...PERFECT, 'AM', 'WAS']);
const SUBJECT_PRONOUNS = new Set(['I', 'YOU', 'WE', 'THEY', 'HE', 'SHE', 'IT']);
const CLAUSE_STARTERS = new Set([
  'AND', 'BUT', 'OR', 'SO', 'IF', 'WHEN', 'BECAUSE', 'THAT', 'WHY', 'HOW',
  'WHAT', 'WHERE', 'WHO',
]);
// Question words that can lead a phrase before the auxiliary: "HOW LONG HAVE
// YOU", "WHAT ELSE HAVE YOU", "WHICH ONE HAD YOU".
const QUESTION_WORDS = new Set(['HOW', 'WHAT', 'WHICH', 'WHOSE', 'WHO', 'WHOM']);
// Words ending in 'S that are a subject and its verb ("IT IS", "LET US"), not
// a noun's possessive like "JOHN'S".
const S_CONTRACTIONS = new Set([
  "IT'S", "HE'S", "SHE'S", "THAT'S", "WHAT'S", "WHO'S", "THERE'S", "HERE'S",
  "WHERE'S", "HOW'S", "LET'S",
]);
// Prepositions and verbs whose object "YOU" is even when more words follow:
// "WITH YOU I AM HAPPY", "I SAW YOU LEAVE", and HAVE and DO when they are not
// a question's auxiliary: "I HAD YOU FIRED", "I DID YOU A FAVOR".
const OBJECT_TAKERS = new Set([
  'ABOUT', 'AGAINST', 'AMONG', 'AT', 'BEHIND', 'BESIDE', 'BETWEEN', 'BY',
  'EXCEPT', 'FOR', 'FROM', 'IN', 'INTO', 'LIKE', 'NEAR', 'OF', 'ON', 'ONTO',
  'TO', 'TOWARD', 'TOWARDS', 'UNLIKE', 'UPON', 'WITH', 'WITHOUT',
  'ANNOY', 'ANNOYS', 'ASK', 'ASKED', 'BEAT', 'BLAME', 'BOTHER', 'BOTHERS',
  'BOUGHT', 'BRING', 'BROUGHT', 'BUY', 'CALL', 'CALLED', 'CONSIDER', 'DID',
  'DO', 'DOES', 'FIND', 'FORGIVE', 'FOUND', 'GAVE', 'GET', 'GIVE', 'GOT', 'HAD',
  'HAS', 'HATE', 'HATED', 'HAVE', 'HEAR', 'HEARD', 'HELP', 'HELPED', 'HIT',
  'HUG', 'HURT', 'IGNORE', 'IGNORED', 'KEEP', 'KEPT', 'KILL', 'KISS', 'LEAVE',
  'LEFT', 'LET', 'LETS', 'LIKED', 'LOVE', 'LOVED', 'MADE', 'MAKE', 'MAKES',
  'MEET', 'MET', 'MISS', 'MISSED', 'NEED', 'OWE', 'PAID', 'PAY', 'SAW', 'SEE',
  'SEEN', 'SEND', 'SENT', 'SHOW', 'SHOWED', 'TAKE', 'TAUGHT', 'TEACH', 'TELL',
  'THANK', 'TOLD', 'TOOK', 'TRUST', 'WANT', 'WATCH', 'WATCHED',
]);
// After these verbs DO and HAVE are infinitives of which "YOU" is the object:
// "WHAT MAKES YOU DO THAT", "I LET YOU HAVE IT", "I SAW YOU DO IT".
const CAUSATIVES = new Set([
  'HAD', 'HAVE', 'HELP', 'HELPED', 'LET', 'LETS', 'MADE', 'MAKE', 'MAKES',
  'SAW', 'WATCH', 'WATCHED',
]);
// Words that, right after an object "YOU", go on with the same verb phrase:
// "I LIKE YOU A LOT", "I WILL CALL YOU LATER", "I TOLD YOU SO".
const OBJECT_FOLLOWERS = new Set([
  'A', 'AN', 'THE', 'THAT', 'THIS', 'THESE', 'THOSE', 'SOME', 'ANY', 'NO',
  'EVERY', 'EACH', 'ALL', 'BOTH', 'ONE', 'MY', 'YOUR', 'HIS', 'HER', 'OUR',
  'THEIR', 'IT', 'THEM', 'HIM', 'ME', 'US', 'EVERYTHING', 'SOMETHING',
  'ANYTHING', 'NOTHING', 'NOW', 'THEN', 'TODAY', 'TOMORROW', 'TONIGHT',
  'YESTERDAY', 'LATER', 'SOON', 'AGAIN', 'FOREVER', 'ANYMORE', 'ANYWAY', 'TOO',
  'SO', 'VERY', 'MUCH', 'MORE', 'LESS', 'BETTER', 'WELL', 'ENOUGH', 'HOW',
  'WHAT', 'WHY', 'WHERE', 'WHEN', 'WHO', 'IF', 'BACK', 'OFF', 'ON', 'UP',
  'DOWN', 'OUT', 'IN', 'AWAY', 'AROUND', 'OVER', 'HERE', 'THERE', 'TO', 'FOR',
  'WITH', 'ABOUT', 'AT', 'OF', 'FROM', 'BY', 'AS', 'THAN', 'AND', 'OR', 'BUT',
  'BECAUSE',
]);
// Adverbs that can stand between a subject and its verb ("THE WAY YOU ALWAYS
// LIE"), as can most words ending in LY ("YOU REALLY CARE").
const ADVERBS = new Set([
  'ALWAYS', 'NEVER', 'ALSO', 'JUST', 'STILL', 'SOMETIMES', 'OFTEN', 'EVER',
  'EVEN', 'ALREADY', 'SELDOM', 'ONCE',
]);
const LY_VERBS = new Set([
  'ALLY', 'APPLY', 'BULLY', 'COMPLY', 'FLY', 'IMPLY', 'RELY', 'REPLY', 'SUPPLY',
]);
// Verbs ending in ING; other ING words after "YOU" are not its verb, so "YOU"
// is an object: "I REMEMBER YOU SINGING" -> "YOU REMEMBER ME SINGING".
const ING_VERBS = new Set([
  'BRING', 'CLING', 'FLING', 'RING', 'SING', 'SPRING', 'STING', 'STRING',
  'SWING', 'WRING',
]);

/**
 * @param {string} word - Uppercase word
 * @returns {boolean} The word is an adverb such as ALWAYS or REALLY
 */
function isAdverb(word) {
  return ADVERBS.has(word) || (/LY$/.test(word) && !LY_VERBS.has(word));
}

/**
 * @param {string} word - The word after "YOU", past an adverb
 * @returns {boolean} The word goes on with the verb phrase of an object "YOU":
 *   "A LOT", "DEARLY", "SINGING"
 */
function continuesObject(word) {
  return OBJECT_FOLLOWERS.has(word) || isAdverb(word) ||
    (/ING$/.test(word) && !ING_VERBS.has(word));
}

/**
 * An auxiliary right after its own subject, TO, NOT, a modal or a contraction
 * is a statement's verb, not a question's, so a "YOU" after it is an object:
 * "I HAVE YOU TO THANK", "LUCKY TO HAVE YOU HERE", "I WOULD HAVE YOU KNOW",
 * "I'LL HAVE YOU KNOW".
 *
 * @param {string} word - The word before an auxiliary
 * @returns {boolean} The auxiliary after the word belongs to a statement
 */
function startsStatement(word) {
  return SUBJECT_PRONOUNS.has(word) || AUXILIARIES.has(word) || word === 'TO' ||
    word === 'NOT' || /'(D|LL|M|RE|S|VE)$/.test(word);
}

/**
 * @param {string[]} clause - Uppercase words of the clause
 * @param {number} end - Index of the last word before the auxiliary
 * @returns {boolean} The words up to `end` are a question phrase, such as
 *   "HOW LONG", "WHAT ELSE", "HOW MANY CATS OR DOGS" or "WHICH OF JOHN'S BOOKS"
 */
function isQuestionPhrase(clause, end) {
  for (let n = end; n >= 0; n--) {
    const word = clause[n];
    if (QUESTION_WORDS.has(word)) return true;
    // AND / OR and a noun's possessive stay inside the phrase: "HOW MANY
    // BROTHERS AND SISTERS", "HOW MANY OF MOM'S COOKIES"
    if (word === 'AND' || word === 'OR') continue;
    if (/'S$/.test(word) && !S_CONTRACTIONS.has(word)) continue;
    if (startsStatement(word) || CLAUSE_STARTERS.has(word)) return false;
  }
  return false;
}

/**
 * Pick the subject ("I") or object ("ME") form for a "YOU" in a clause.
 *
 * @param {string[]} clause - Uppercase words of the clause
 * @param {number} k - Index of "YOU" in the clause
 * @returns {'I'|'ME'} Reflected "YOU"
 */
function reflectYou(clause, k) {
  const prev = clause[k - 1] ?? '';
  const prev2 = clause[k - 2] ?? '';
  const next = clause[k + 1] ?? '';
  // The verb after "YOU", past an adverb: "THE WAY YOU ALWAYS LIE"
  const verb = isAdverb(next) ? clause[k + 2] ?? '' : next;

  // A question's auxiliary comes before its subject: "ARE YOU", "HOW OLD ARE
  // YOU", "HAVE YOU SEEN IT", "HAVE YOU?", "HOW LONG HAVE YOU?"
  if (AUXILIARIES.has(prev) && !startsStatement(prev2) && (INVERTING.has(prev) ||
    (PERFECT.has(prev) && (next !== '' || prev2 === '' ||
      CLAUSE_STARTERS.has(prev2) || isQuestionPhrase(clause, k - 2))))) {
    return 'I';
  }
  // An object at the end of a clause: "I LOVE YOU", "IT WAS YOU"
  if (next === '') return 'ME';
  // A subject at the start of a clause ("YOU ARE", "IF YOU GO") or before an
  // auxiliary ("THE BOOKS YOU HAVE READ", "THE PROBLEM WAS YOU WERE LATE")
  const infinitive = CAUSATIVES.has(prev) && (verb === 'DO' || verb === 'HAVE');
  if (prev === '' || CLAUSE_STARTERS.has(prev) ||
    (AUXILIARIES.has(verb) && !infinitive)) {
    return 'I';
  }
  // An object of a preposition or verb ("I SAW YOU LEAVE", "I DID YOU A
  // FAVOR"), or followed by the rest of its verb phrase ("IT WAS YOU WHO",
  // "I LIKE YOU A LOT", "I LOVE YOU DEARLY")
  if (OBJECT_TAKERS.has(prev) || verb === '' || continuesObject(verb)) return 'ME';
  // Otherwise the subject of a clause: "IS IT TRUE YOU LIED", "THE WAY YOU TALK"
  return 'I';
}

/**
 * Reflect the word at an index of a clause, using its neighbours to pick verb
 * agreement and the subject/object form of "YOU".
 *
 * @param {string[]} clause - Uppercase words of the clause
 * @param {number} k - Index of the word in the clause
 * @returns {string} Reflected word
 */
function reflectWord(clause, k) {
  const word = clause[k];
  const next = clause[k + 1] ?? '';
  // The subject before a verb, past an adverb: "YOU REALLY ARE", "I STILL WAS"
  const s = isAdverb(clause[k - 1] ?? '') ? k - 2 : k - 1;
  const prev = clause[s] ?? '';
  // ARE and WERE agree with a "YOU" that becomes "I" ("YOU ARE" -> "I AM"),
  // not with an object ("IF I WERE YOU" -> "IF YOU WERE ME")
  const withI = () => (prev === 'YOU' && reflectYou(clause, s) === 'I') ||
    (next === 'YOU' && reflectYou(clause, k + 1) === 'I');
  switch (word) {
    case 'YOU':
      return reflectYou(clause, k);
    case 'ARE':
      return withI() ? 'AM' : word;
    case 'WERE':
      return withI() ? 'WAS' : word;
    case 'WAS':
      return prev === 'I' || next === 'I' ? 'WERE' : word;
    default:
      return REFLECTIONS[word] || word;
  }
}

/**
 * Split uppercase text into words, each with the text before it.
 *
 * @param {string} text - Uppercase text
 * @returns {{ tokens: { gap: string, word: string }[], tail: string }} Words,
 *   and the text after the last one
 */
function tokenize(text) {
  const tokens = [];
  let end = 0;
  for (const match of text.matchAll(/[A-Z0-9]+(?:'[A-Z]+)?/g)) {
    tokens.push({ gap: text.slice(end, match.index), word: match[0] });
    end = match.index + match[0].length;
  }
  return { tokens, tail: text.slice(end) };
}

/**
 * Swap first and second person pronouns in uppercase text in a single pass,
 * keeping punctuation and spacing intact.
 *
 * @param {string} text - Uppercase text
 * @param {string} [before] - Text that comes before `text` in the sentence.
 *   It is only context for the first words ("I LIKE" makes the "YOU" in
 *   "YOU A LOT" an object) and is not returned.
 * @returns {string} Reflected text
 */
export function reflectPronouns(text, before = '') {
  const context = tokenize(before);
  const own = tokenize(text);
  const offset = context.tokens.length;
  // Split all the words into clauses: punctuation between two words ends one
  const clauses = [];
  const places = [...context.tokens, ...own.tokens].map(({ gap, word }, i) => {
    const between = i === offset ? `${context.tail} ${gap}` : gap;
    if (i === 0 || /[.,;:!?]/.test(between)) clauses.push([]);
    const clause = clauses.at(-1);
    return { clause, k: clause.push(word) - 1 };
  });
  return own.tokens.map(({ gap }, j) => {
    const { clause, k } = places[offset + j];
    return gap + reflectWord(clause, k);
  }).join('') + own.tail;
}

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

const DEFAULT_NAME = 'USER';
const QUIT_MENU = '<C>ontinue  <N>ew patient  <Q>uit  .....';

/**
 * Whether a response is a control signal for the UI (e.g. '__QUIT__')
 *
 * @param {string} response - Chatbot response
 * @returns {boolean} True for signals such as '__COLOR_3__'
 */
export function isSignal(response) {
  return /^__[A-Z0-9_]+__$/.test(response);
}

/**
 * The text SAY speaks and shows. SAY repeats the user's words (manifest 2.1),
 * so it must never pass the UI a control signal: "SAY __QUIT__" says QUIT and
 * "SAY __COLOR_3__" says COLOR 3 instead of acting on them.
 *
 * @param {string} text - Normalized text after "SAY "
 * @returns {string} Trimmed text, never a signal ('' if nothing is left)
 */
function sayText(text) {
  const trimmed = text.trim();
  return isSignal(trimmed) ? trimmed.replace(/_+/g, ' ').trim() : trimmed;
}

// The cascade generateParityError() builds: errors, RECOVERED, then PARITY
const PARITY_CASCADE = /^(?:PARITY ERR \.\.\. \d+ \?\?\?\n)+PARITY ERR \.\.\. RECOVERED\nPARITY$/;

/**
 * @param {*} response - Chatbot response
 * @returns {boolean} True for a PARITY ERR cascade, from SAY PARITY, a
 *   profanity meltdown or <R> replaying either
 */
export function isParityCascade(response) {
  return typeof response === 'string' && PARITY_CASCADE.test(response);
}

/**
 * The words SBTALKER speaks for a response. The PARITY ERR cascade is shown
 * in full but only "PARITY" is spoken: the original "ends with RECOVERED
 * then speaks PARITY" (manifest 2.2), and the meltdown shows the same cascade
 * (manifest 7.4). Every other response is spoken as shown.
 *
 * @param {*} response - Chatbot response as displayed
 * @returns {*} 'PARITY' for a cascade, otherwise the response unchanged
 */
export function speechFor(response) {
  return isParityCascade(response) ? 'PARITY' : response;
}

/**
 * The words to speak for anything respond() returns: CRISIS_SPEECH for the
 * crisis signal, nothing for the other UI signals, and speechFor() for a
 * reply.
 *
 * @param {*} response - Chatbot response or UI signal
 * @returns {string} Text to speak ('' for none)
 */
export function spokenText(response) {
  if (response === CRISIS_SIGNAL) return CRISIS_SPEECH;
  if (isSignal(response)) return '';
  return String(speechFor(response) ?? '');
}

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
    this.initialized = false;
    this.reset();
    this.name = options.name || DEFAULT_NAME;
  }

  /**
   * Forget the current patient, as the quit menu's <N>ew patient does
   * (manifest 3.4): clears repetition memory, the profanity counter (and with
   * it the escalation phase), HELP pager and quit menu state, the response
   * kept for <R> replay, and the patient's name.
   */
  reset() {
    this.name = DEFAULT_NAME;
    this.lastInput = '';         // Repetition detection (manifest 8.2)
    this.lastResponse = '';      // Replayed by <R> (manifest 5.1)
    this.conversationCount = 0;
    this.profanityCount = 0;     // Tracks escalation toward meltdown (manifest 7.4)
    this.helpPage = -1;          // -1 = not in help, 0-2 = page index
    this.inQuitMenu = false;     // True when showing quit menu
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
   * @returns {string} Chatbot response, or a UI signal such as '__QUIT__' or
   *   CRISIS_SIGNAL (see isSignal)
   */
  respond(input) {
    // Normalize input. Curly apostrophes (iOS Smart Punctuation) become
    // straight ones, so "I’M" reflects like "I'M".
    const normalizedInput = straightenQuotes(String(input ?? '')).trim().toUpperCase();

    // Crisis safety net first (owner decisions, 2026-12-05): a plain
    // statement about suicide or self-harm gets the help message instead of
    // any classic reply, even inside the HELP pager or the quit menu. SAY is
    // left alone: it only makes the doctor talk. The check leaves the
    // conversation state alone: not kept for <R>, and not counted as
    // repetition or profanity.
    if (!normalizedInput.startsWith('SAY ') && isCrisisMessage(input)) {
      return CRISIS_SIGNAL;
    }

    this.conversationCount++;

    // <R> replays the last response ("Enter <R> to listen to the last
    // response", HELP page 1; manifest 5.1). The replay itself is not stored,
    // and an open HELP pager stays open so <M> still pages.
    if (normalizedInput === 'R' && this.lastResponse && !this.inQuitMenu) {
      return this.lastResponse;
    }

    const response = this.generateResponse(normalizedInput);

    // Keep real answers for <R>: UI signals, the silent "continue" and the
    // quit menu prompt are not responses worth replaying.
    if (response && !isSignal(response) && !this.inQuitMenu) {
      this.lastResponse = response;
    }
    return response;
  }

  /**
   * Generate a response for normalized (trimmed, uppercase) input
   *
   * @param {string} normalizedInput - Normalized user input
   * @returns {string} Chatbot response or UI signal
   * @private
   */
  generateResponse(normalizedInput) {
    // HELP pager: <M> shows the next page, any other input leaves it (manifest 5.1)
    if (this.helpPage >= 0) {
      if (normalizedInput === 'M' && this.helpPage < HELP_PAGES.length - 1) {
        this.helpPage++;
        return HELP_PAGES[this.helpPage];
      }
      this.helpPage = -1;
    }

    // Empty input (manifest 8.1)
    if (!normalizedInput) {
      return PATTERNS.validation.empty;
    }

    // SAY command - direct text-to-speech (bypasses therapy AI)
    if (normalizedInput.startsWith('SAY ')) {
      const raw = normalizedInput.slice(4).trim();
      if (raw === 'PARITY') {
        return this.generateParityError();
      }
      const text = sayText(raw);
      if (!text) {
        return 'SOMETHING IS WRONG HERE';
      }
      return text;  // Spoken literally, but never a UI signal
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
      return QUIT_MENU;
    }

    // HELP command
    if (normalizedInput === 'HELP') {
      this.helpPage = 0;
      return HELP_PAGES[0];
    }

    // QUIT command
    if (normalizedInput === 'QUIT') {
      this.inQuitMenu = true;
      return QUIT_MENU;
    }

    // GOODBYE command (personalized farewell + quit menu)
    if (normalizedInput === 'GOODBYE') {
      this.inQuitMenu = true;
      return `GOOD BYE ${this.name}, AND HAVE A NICE DAY\n${QUIT_MENU}`;
    }

    // Dot commands (start with .)
    if (normalizedInput.startsWith('.')) {
      return this.handleDotCommand(normalizedInput);
    }

    // Easter egg: a lone "A" (manifest 6.4). Must come before the too-short
    // guard, which would otherwise swallow every single-letter input.
    if (normalizedInput === 'A') {
      return 'THE ANSWER IS ASHDKJHASDHGSAGHJADGAASDSAD';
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

    // Easter egg (per research; manifest 6.4)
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
      // Echo the rest in the second person: "MY JOB" -> "YOUR JOB". The
      // verb before it is context: "I LIKE YOU A LOT" -> "ME A LOT"
      const rest = reflectPronouns(iAmMatch[2].replace(/[.?!]$/, ''), `I ${verb}`);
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
    const [, cmd = '', rest = ''] = input.match(/^\.(\S*)\s*(.*)$/) || [];
    // Numeric arguments are exactly one digit: "c is a background color number
    // from 0 - 7", "v is a digit from 0 - 9" (HELP page 1; manifest 4)
    const arg = rest.trim();

    switch (cmd) {
      case 'QUIT':
        return '__QUIT__';
      case 'WIDTH':
        if (arg === '40' || arg === '80') {
          return `__WIDTH_${arg}__`;
        }
        return 'USAGE: .WIDTH 40 or .WIDTH 80';
      case 'COLOR':
        if (/^[0-7]$/.test(arg)) {
          return `__COLOR_${arg}__`;
        }
        return 'USAGE: .COLOR c (where c is 0-7)';
      case 'TONE':
        if (arg === '0' || arg === '1') {
          return `TONE SET TO ${arg === '0' ? 'BASS' : 'TREBLE'}`;
        }
        return 'USAGE: .TONE t (where t is 0 or 1)';
      case 'VOLUME':
        if (/^[0-9]$/.test(arg)) {
          return `VOLUME SET TO ${arg}`;
        }
        return 'USAGE: .VOLUME v (where v is 0-9)';
      case 'PITCH':
        if (/^[0-9]$/.test(arg)) {
          return `PITCH SET TO ${arg}`;
        }
        return 'USAGE: .PITCH p (where p is 0-9)';
      case 'SPEED':
        if (/^[0-9]$/.test(arg)) {
          return `SPEED SET TO ${arg}`;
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
   * Reflect pronouns in user input (for echoing a question back)
   *
   * @param {string} input - Normalized user input
   * @returns {string|null} Reflected input without question marks, or null if
   *   nothing is left to echo
   */
  reflectInput(input) {
    const reflected = reflectPronouns(input).replace(/\?/g, '').trim();
    return reflected || null;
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
