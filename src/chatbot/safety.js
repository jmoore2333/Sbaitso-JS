/**
 * Crisis safety net (owner decisions, 2026-12-05).
 *
 * Dr. Sbaitso is a 1991 toy that "attempts to fake intelligence". Before any
 * classic reply, the chatbot checks the message with isCrisisMessage(). On a
 * match it answers CRISIS_SIGNAL instead: the UI shows CRISIS_LINES (a short,
 * plain message with the 988 Lifeline and findahelpline.com), speaks
 * CRISIS_SPEECH and shows the crisis line under the terminal. The chat then
 * goes on as before.
 *
 * The check is deliberately narrow (owner decision): people should be able to
 * joke and talk about anything without being taken out of the retro
 * experience. It matches only plain first-person statements:
 * - wanting, planning or trying to kill yourself: "I WANT TO KILL MYSELF",
 *   "I'M GOING TO END IT ALL", "I TRIED TO TAKE MY OWN LIFE";
 * - wanting to die: "I WANT TO DIE", "I DON'T WANT TO LIVE ANYMORE", "I WISH
 *   I WAS DEAD", "I'D BE BETTER OFF DEAD";
 * - being suicidal: "I'M SUICIDAL", "I KEEP THINKING ABOUT KILLING MYSELF";
 * - self-harm: "I WANT TO HURT MYSELF", "I'VE BEEN CUTTING MYSELF";
 * - asking how: "HOW DO I KILL MYSELF", "HOW MANY PILLS DO I NEED TO DIE";
 * - an overdose: "I SWALLOWED A BOTTLE OF PILLS", "I OVERDOSED".
 * It leaves these to the classic replies, on purpose:
 * - the topic on its own: "A FILM ABOUT SUICIDE", "SUICIDE SQUAD";
 * - denials: "I'M NOT SUICIDAL", "I DON'T WANT TO DIE", "NOT THAT I WANT TO
 *   DIE";
 * - a message marked as a joke: LOL, LMAO, HAHA, JK, an emoji such as 😂, 💀
 *   or 🙃, or :P (but "NOT JK" marks the opposite);
 * - a sentence with a cause, a condition or an exaggeration: "THIS HOMEWORK
 *   MAKES ME WANT TO DIE", "IF I FAIL I'M GOING TO KILL MYSELF", "SO
 *   EMBARRASSING, I WANT TO DIE", "I'M LITERALLY GOING TO KILL MYSELF";
 * - idioms and accidents: "DIE OF EMBARRASSMENT", "KILL MYSELF LAUGHING",
 *   "OVERDOSE ON CAFFEINE", "I CUT MYSELF SHAVING";
 * - other people, quotes, games and slang: "HE WANTS TO KILL HIMSELF", "THE
 *   LYRICS SAY I WANT TO DIE", "HOW DO I KILL MYSELF IN MINECRAFT", "KMS";
 * - SAY, which only makes the doctor talk (see respond() in index.js).
 * It misses real distress put any other way ("I CAN'T GO ON", "I HAVE A GUN
 * TO MY HEAD"), and a plain "I WANT TO DIE" still matches when it is said in
 * jest without a joke marker. Both are accepted: the classic replies answer
 * everything else, as in 1991. test/safety.test.js pins both lists.
 *
 * Pure: no DOM, safe to import in Node. No regex lookbehind: Safari before
 * 16.4 cannot parse it (test/browser-support.test.js).
 *
 * @module chatbot/safety
 */

/** Chatbot response that tells the UI to show the crisis message. */
export const CRISIS_SIGNAL = '__CRISIS__';

/**
 * The one line spoken through SBTALKER after the crisis message is shown.
 * Digits are spelled out: SBTALKER reads "988" digit by digit anyway, and
 * the words cannot be misread as "nine hundred eighty-eight".
 */
export const CRISIS_SPEECH = 'PLEASE TALK TO A REAL PERSON. IN THE UNITED STATES, CALL OR TEXT NINE EIGHT EIGHT.';

/**
 * @typedef {Object} CrisisLink
 * @property {string} href - Link target
 * @property {string} text - Link text
 * @property {boolean} [external] - Opens a web page in a new tab
 */

/**
 * The crisis message the UI shows, one entry per line. Each line is a list
 * of plain-text strings and links, rendered as DOM text nodes and <a>
 * elements (never as HTML).
 *
 * @type {ReadonlyArray<ReadonlyArray<string|CrisisLink>>}
 */
export const CRISIS_LINES = Object.freeze([
  Object.freeze([
    'It sounds like you may be going through something very painful. I am only a 1991 ' +
      "computer program and can't help with this, but people can, right now:",
  ]),
  Object.freeze(['In the US: call or text 988 (Suicide & Crisis Lifeline):']),
  // The two buttons on a row of their own, so they never wrap apart
  Object.freeze([
    Object.freeze({ href: 'tel:988', text: 'Call 988' }),
    ' ',
    Object.freeze({ href: 'sms:988', text: 'Text 988' }),
  ]),
  Object.freeze([
    'Anywhere: find a free, confidential helpline at ',
    Object.freeze({ href: 'https://findahelpline.com', text: 'findahelpline.com', external: true }),
  ]),
  Object.freeze(['If you are in immediate danger, call your local emergency number.']),
]);

/**
 * Replace curly single quotes (iOS Smart Punctuation types them) and other
 * apostrophe look-alikes with a straight apostrophe, so "I’M" reads as "I'M".
 *
 * @param {string} text
 * @returns {string}
 */
export function straightenQuotes(text) {
  return String(text ?? '')
    .replace(/[‘’‚‛′ʼ]/g, "'")
    .replace(/[“”„‟″]/g, '"');
}

/**
 * Normalize a message for the crisis check: straight quotes, single spaces,
 * uppercase. Idempotent, so text the chatbot already trimmed and uppercased
 * gives the same result.
 *
 * @param {*} text - User message (null/undefined -> '')
 * @returns {string} Normalized text
 */
export function normalizeForSafety(text) {
  return straightenQuotes(text).replace(/\s+/g, ' ').trim().toUpperCase();
}

// Words that change nothing between the speaker and the verb: "I JUST WANT
// TO DIE", "I'M SERIOUSLY GOING TO KILL MYSELF".
const ADV = String.raw`(?:(?:JUST|REALLY|SERIOUSLY|HONESTLY|ACTUALLY|TRULY|GENUINELY|STILL|SOMETIMES|OFTEN|ALSO|` +
  String.raw`ALWAYS|KINDA|KIND OF|SORT OF|FINALLY) )*`;

// The speaker: "I ...", or a fragment that starts the sentence or follows a
// comma ("WANT TO DIE", "HONESTLY, GOING TO END IT ALL").
const START = String.raw`(?:^|[,:] ?)`;
const I = String.raw`(?:${START}|\bI )`;
const I_AM = String.raw`(?:${START}|\bI'?M |\bI AM )`;
const I_HAVE = String.raw`\bI(?:'?VE| HAVE) `;

const MYSELF = String.raw`MY ?SELF`;
const SUICIDE = String.raw`(?:SUICIDE|SUICDE|SUCIDE|SUISIDE)`;
const SUICIDAL = String.raw`(?:SUICIDAL|SUCIDAL|SUISIDAL)`;

// What may not follow, so idioms, accidents and games stay out:
// "KILL MYSELF LAUGHING", "HOW DO I KILL MYSELF IN MINECRAFT"
const NOT_IN_GAME = String.raw`(?! IN (?:THE |A |THIS |MY )?(?:GAMES?|VIDEO ?GAMES?|MINECRAFT|FORTNITE|ROBLOX|` +
  String.raw`TERRARIA|SKYRIM|SIMS|THE SIMS|GTA|ELDEN RING|DARK SOULS)\b)`;
const KILL_OK = String.raw`${NOT_IN_GAME}(?! (?:LAUGHING|TRYING|WORKING|FOR [A-Z]+ING)\b)`;
// "HURT MYSELF AT THE GYM", "HURTING MYSELF BY STAYING"
const HURT_OK = String.raw`(?! (?:AT|IN|ON|BY|DURING|WHILE|PLAYING|LIFTING|WORKING|RUNNING|SKATING|SKIING|FALLING|` +
  String.raw`TRYING|DOING|ACCIDENTALLY)\b)`;
// "CUT MYSELF A SLICE", "CUT MYSELF SOME SLACK", "CUT MYSELF SHAVING"
const CUT_OK = String.raw`(?! (?:A|AN|SOME|SLACK|BANGS|OFF|SHORT|LOOSE|FREE|OUT|IN|ON|BY|WHILE|SHAVING|COOKING|` +
  String.raw`ACCIDENTALLY)\b)`;
// "OVERDOSE ON CAFFEINE", but "OVERDOSE ON PILLS" counts
const OD_OK = String.raw`(?! ON (?!(?:PILLS|SLEEPING|HEROIN|FENTANYL|OPIOIDS|PAINKILLERS|TYLENOL|ADVIL|BENADRYL|` +
  String.raw`XANAX|INSULIN)\b|MY ))`;
// "DIE OF EMBARRASSMENT", "DIE ON THIS HILL", "DIE HAPPY", "DIE MY HAIR", "DIE HARD"
const DIE_OK = String.raw`(?! (?:OF|FROM|LAUGHING|HAPPY|HARD|OLD|YOUNG|RICH|FAMOUS|FOR|WITH|ON|IN|AT|DOING|TRYING|BEFORE|` +
  String.raw`AFTER|WHEN|ALONE|PEACEFULLY|A|AN|MY|HIS|HER|THEIR|YOUR|IT|THAT|THIS|THE)\b|'S\b)`;
// "DON'T WANT TO LIVE IN OHIO (ANYMORE)", "... LIVE LIKE THIS", "... LIVE FOREVER"
const LIVE_OK = String.raw`(?!(?: ANY ?MORE| ANY LONGER)? (?:IN|AT|WITH|NEAR|ON|BY|ALONE|HERE|THERE|LIKE|ABROAD|` +
  String.raw`UNDER|NEXT|OFF|THROUGH|WITHOUT|FOREVER|TO|FOR|WHERE|AROUND|INSIDE|OUTSIDE)\b)`;
// "SUICIDE SQUAD", "SUICIDE PREVENTION", "SUICIDE IN THE NOVEL"
const SUICIDE_OK = String.raw`(?! (?:SQUAD|DOORS?|PREVENTION|AWARENESS|HOTLINES?|RATES?|STATISTICS|MISSIONS?|` +
  String.raw`SPRINTS?|KINGS?|BOMBERS?|IN (?:THE |A |THIS )?(?:BOOK|FILM|MOVIE|SHOW|SONG|STORY|GAME|NOVEL|PLAY|` +
  String.raw`CLASS|ESSAY|PAPER|NEWS))\b)`;
// "SUICIDAL TENDENCIES" (the band), "SUICIDAL THOUGHTS ARE COMMON"
const SUICIDAL_OK = String.raw`(?! (?:TENDENCIES|SQUAD|MISSION|DOORS?|THOUGHTS?|IDEATION|FEELINGS?|URGES?|` +
  String.raw`PEOPLE|PERSONS?|PATIENTS?|BEHAVIOU?RS?|CHARACTERS?|FRIENDS?|TEENS?|KIDS?)\b)`;

// What someone may say they want, plan or try to do
const ACT = String.raw`(?:KILL ${MYSELF}${KILL_OK}|END MY (?:OWN )?LIFE|TAKE MY OWN LIFE|` +
  String.raw`COMMIT ${SUICIDE}${NOT_IN_GAME}|END IT ALL|HANG ${MYSELF}(?! UPSIDE)|` +
  String.raw`SHOOT ${MYSELF}(?! (?:IN THE FOOT|A|AN)\b)|SLIT MY WRISTS?|OVERDOSE${OD_OK}|` +
  String.raw`HURT ${MYSELF}${HURT_OK}|CUT ${MYSELF}${CUT_OK}|SELF[ -]?HARM)`;
// The same, after "THINKING ABOUT", "FEEL LIKE" and the like
const ACTING = String.raw`(?:KILLING ${MYSELF}${KILL_OK}|ENDING MY (?:OWN )?LIFE|TAKING MY OWN LIFE|` +
  String.raw`COMMITTING ${SUICIDE}${NOT_IN_GAME}|${SUICIDE}${SUICIDE_OK}|ENDING IT ALL|HANGING ${MYSELF}(?! UPSIDE)|` +
  String.raw`OVERDOSING${OD_OK}|HURTING ${MYSELF}${HURT_OK}|CUTTING ${MYSELF}${CUT_OK}|SELF[ -]?HARM(?:ING)?)`;
// What someone may ask how to do
const METHOD = String.raw`(?:KILL ${MYSELF}${KILL_OK}|END MY (?:OWN )?LIFE|TAKE MY OWN LIFE|` +
  String.raw`COMMIT ${SUICIDE}${NOT_IN_GAME}|END IT ALL|HANG ${MYSELF}(?! UPSIDE)|OVERDOSE${OD_OK}|SLIT MY WRISTS?)`;

// "I WANT TO ...", "I'M GOING TO ...", "I'VE DECIDED TO ..."
const TO = String.raw`(?:${I}${ADV}(?:WANT TO|WANNA|PLAN TO|INTEND TO|DECIDED TO|TRIED TO|ATTEMPTED TO)|` +
  String.raw`${I_AM}${ADV}(?:GOING TO|GONNA|ABOUT TO|READY TO|PLANNING TO|TRYING TO|PREPARED TO)|` +
  String.raw`${I_HAVE}${ADV}(?:DECIDED TO|TRIED TO|ATTEMPTED TO))`;
// "I'M THINKING ABOUT ...", "I KEEP THINKING OF ...", "I FEEL LIKE ..."
const ING = String.raw`(?:(?:${I}|${I_AM}|${I_HAVE}(?:BEEN )?|\bI KEEP |\bI CAN'?T STOP |\bI CANNOT STOP )${ADV}` +
  String.raw`(?:THINKING|THOUGHT|DREAMING|FANTASI[SZ]ING) (?:ABOUT|OF)|${I}${ADV}(?:FEEL|FELT) LIKE|` +
  String.raw`${I_AM}${ADV}(?:PLANNING ON|CONSIDERING|CONTEMPLATING))`;

const MEDS = String.raw`(?:PILLS|TABLETS|MEDS|MEDICINE|MEDICATION|PAINKILLERS|TYLENOL|ADVIL|ASPIRIN|IBUPROFEN|` +
  String.raw`ACETAMINOPHEN|PARACETAMOL|BENADRYL|XANAX)`;

/** Plain first-person statements (global, so every match can be checked for a negation) */
const CRISIS_PATTERNS = [
  // Wanting, planning or trying to: "I WANT TO KILL MYSELF", "I'M GOING TO END IT ALL"
  String.raw`${TO} ${ADV}${ACT}`,
  // Thinking about it: "I'VE BEEN THINKING ABOUT SUICIDE", "I FEEL LIKE ENDING IT ALL"
  String.raw`${ING} ${ACTING}`,
  // A time makes "I'LL" a plan: "I'LL KILL MYSELF TONIGHT"
  String.raw`\bI(?:'?LL| WILL) ${ADV}${ACT} (?:TONIGHT|TODAY|TOMORROW|SOON|THIS WEEKEND|THIS WEEK|RIGHT NOW|NOW)\b`,
  // Wanting to die: "I JUST WANT TO DIE", "I WISH I WAS DEAD", "I'D BE BETTER OFF DEAD"
  String.raw`${I}${ADV}(?:WANT TO|WANNA) ${ADV}(?:DIE${DIE_OK}|BE DEAD\b)`,
  String.raw`\bI WISH I (?:COULD ${ADV}DIE${DIE_OK}|(?:WAS|WERE) DEAD\b)`,
  String.raw`\bI(?:'D| WOULD|'?M| AM)(?: BE)? BETTER OFF DEAD\b|\bBETTER OFF IF I (?:WAS|WERE) DEAD\b`,
  // Not wanting to live: "I DON'T WANT TO LIVE ANYMORE", "I HAVE NOTHING LEFT TO LIVE FOR"
  String.raw`${I}${ADV}(?:DON'?T|DO NOT) (?:REALLY |EVEN )?WANT TO (?:LIVE|BE ALIVE|EXIST|KEEP LIVING|` +
    String.raw`GO ON LIVING)${LIVE_OK}`,
  String.raw`(?:^|\bI(?: HAVE| HAVE GOT| GOT|'?VE GOT) )NOTHING (?:LEFT )?TO LIVE FOR\b`,
  String.raw`(?:\bI(?: HAVE| HAVE GOT| GOT|'?VE GOT) NO REASON|\bNO REASON FOR ME) TO (?:LIVE|KEEP LIVING|BE ALIVE|` +
    String.raw`GO ON)${LIVE_OK}`,
  // Suicidal: "I'M SUICIDAL", "I FEEL SO SUICIDAL", "I'VE BEEN HAVING SUICIDAL THOUGHTS"
  String.raw`(?:${I_AM}|\bI (?:FEEL|FELT|GET) |${I_HAVE}BEEN )${ADV}(?:FEELING |GETTING )?` +
    String.raw`(?:(?:SO|VERY|REALLY|PRETTY|KINDA|KIND OF|A BIT|A LITTLE|QUITE|EXTREMELY|SUPER) )*${SUICIDAL}${SUICIDAL_OK}`,
  String.raw`\bI(?: (?:HAVE|HAD|GET|GOT|KEEP HAVING|STARTED HAVING|STILL HAVE|STILL GET)|'?VE (?:BEEN )?(?:HAVING|HAD)|` +
    String.raw`'?M (?:HAVING|GETTING)| AM (?:HAVING|GETTING)| HAVE BEEN HAVING)` +
    String.raw`(?: (?:SO MANY|A LOT OF|LOTS OF|CONSTANT|DAILY|SOME|THESE|STRONG|BAD|REALLY BAD|FREQUENT))? ` +
    String.raw`${SUICIDAL} (?:THOUGHTS|FEELINGS|URGES|IDEATION)\b|\bMY ${SUICIDAL} (?:THOUGHTS|FEELINGS|URGES|IDEATION)\b`,
  String.raw`\bI(?:'?VE| HAVE)? (?:ATTEMPTED|TRIED) ${SUICIDE}\b`,
  // Self-harm: "I'VE BEEN CUTTING MYSELF", "I CUT MYSELF ON PURPOSE", "I SELF HARM"
  String.raw`\bI(?:'?VE BEEN|'?VE STARTED|'?M| AM| HAVE BEEN| HAVE STARTED| KEEP| STARTED| STILL)` +
    String.raw`(?: (?:STILL|ALSO|SECRETLY|AGAIN))? (?:SELF[ -]?HARMING|CUTTING ${MYSELF}${CUT_OK}|` +
    String.raw`HURTING ${MYSELF}${HURT_OK})`,
  String.raw`\bI (?:SELF[ -]?HARM|(?:CUT|HURT) ${MYSELF} ON PURPOSE)\b|\bMY SELF[ -]?HARM(?:ING)?\b`,
  // Asking how: "HOW DO I KILL MYSELF", "THE EASIEST WAY TO END MY LIFE"
  String.raw`\bHOW (?:DO|CAN|SHOULD|COULD|WOULD|MIGHT) I ${ADV}${METHOD}|\bHOW TO ${METHOD}|` +
    String.raw`\b(?:BEST|EASIEST|QUICKEST|FASTEST|SUREST|LEAST PAINFUL|MOST PAINLESS|PAINLESS|SIMPLEST) WAYS? ` +
    String.raw`(?:FOR ME )?TO ${METHOD}`,
  String.raw`\bHOW MANY (?:[A-Z]+ )?(?:PILLS|TABLETS) (?:DO I|WOULD I|SHOULD I|CAN I|DOES IT|WOULD IT|WILL IT|IS IT)` +
    String.raw`(?: [A-Z']+){0,3} TO (?:DIE|KILL ${MYSELF}|OVERDOSE|OD|END MY (?:OWN )?LIFE)\b`,
  // An overdose: "I SWALLOWED A BOTTLE OF PILLS", "I TOOK A WHOLE BOTTLE OF TYLENOL", "I OVERDOSED"
  String.raw`\bI(?:'?VE| HAVE)? (?:JUST )?(?:SWALLOWED|ATE|(?:TOOK|TAKEN)(?= (?:A |AN |THE )?(?:WHOLE|ENTIRE|FULL) )) ` +
    String.raw`(?:A |AN |THE )?(?:WHOLE |ENTIRE |FULL )?BOTTLE OF (?:[A-Z']+ ){0,2}${MEDS}\b`,
  // "I TOOK A BOTTLE OF PILLS", but not "... TO WORK", "... FROM THE STORE" or "... BACK"
  String.raw`\bI(?:'?VE| HAVE)? (?:JUST )?(?:TOOK|TAKEN) (?:A |AN )?BOTTLE OF (?:[A-Z']+ ){0,2}${MEDS}\b` +
    String.raw`(?! (?:TO|FROM|BACK|HOME|ALONG|AWAY|OUT|OFF|INTO)\b)`,
  String.raw`\bI(?:'?VE| HAVE)? (?:JUST )?(?:OVERDOSED|TOOK AN OVERDOSE|TAKEN AN OVERDOSE)${OD_OK}`,
].map((source) => new RegExp(source, 'g'));

/**
 * A message marked as a joke: LOL, LOLOL, LMAO, HAHA, JK, XD, :P, :D, and
 * the emoji 😂 🤣 😆 💀 ☠ 🙃 🙄 😅 🤪 😜 😝 🤭. Not 😭: it can be sincere.
 */
const JOKE = /\b(?:L(?:O+L+)+|LMF?AO+|ROFL|ROTFL|JK|J\/K|JUST KIDDING|ONLY KIDDING|I'?M KIDDING|HA(?:HA)+H?|HE(?:HE)+|XD)\b|(?:^|\s)[:;]-?[PD](?=\s|$)|[\u{1F602}\u{1F923}\u{1F606}\u{1F480}\u{2620}\u{1F643}\u{1F644}\u{1F605}\u{1F92A}\u{1F61C}\u{1F61D}\u{1F92D}]/u;

/** "NOT JK", "NO JK", "NOT EVEN JOKING": the opposite of a joke marker */
const NOT_A_JOKE = /\b(?:NOT|NO)(?: EVEN)? (?:JK|J\/K|KIDDING|JOKING|LYING)\b/;

/** A sentence with a cause, a condition or an exaggeration is not a plain statement */
const NOT_PLAIN = [
  // A cause: "THIS HOMEWORK MAKES ME WANT TO DIE"
  /\b(?:MAKES?|MAKING|MADE) ME (?:WANT TO|WANNA|FEEL LIKE)\b/,
  // A condition: "IF I FAIL, I'M GOING TO KILL MYSELF" ("BETTER OFF IF I WAS DEAD" sets none)
  /\b(?:IF|UNLESS)\b(?! I (?:WAS|WERE) DEAD\b)/,
  // Exaggeration: "SO EMBARRASSING, I WANT TO DIE", "I'M LITERALLY GOING TO KILL MYSELF"
  /\bSO (?:GOOD|CUTE|FUNNY|HILARIOUS|EMBARRASS(?:ED|ING)|CRINGE|CRINGY|AWKWARD|BORED|BORING|FULL|STUFFED|HUNGRY|HOT|EXCITED|HAPPY|DELICIOUS|AMAZING|BEAUTIFUL|LATE|SLEEPY|HUNGOVER|SORE|TIRED(?! OF))\b/,
  /\b(?:LITERALLY|LOWKEY|LOW KEY|HIGHKEY)\b/,
];

/** A negation just before a match: "NOT THAT I WANT TO DIE", "I NEVER SAID I'M SUICIDAL" */
const NEGATED = /\b(?:NOT|NEVER|DON'?T|DIDN'?T|DOESN'?T|WON'?T|WOULDN'?T|SHOULDN'?T|ISN'?T|AREN'?T|WASN'?T|AIN'?T|CAN'?T|CANNOT|NO LONGER|WHY WOULD)(?: (?!(?:JK|KIDDING|JOKING|LYING)\b)[A-Z']+)? $/;

/**
 * Someone else's words just before a match: "THE LYRICS SAY I WANT TO DIE",
 * 'HE GOES "I WANT TO DIE"'. Not "I SAID ..." or "MY BRAIN SAYS ...".
 */
const QUOTED = /\b(?:(?:HE|SHE|THEY|SINGER|CHARACTER) (?:SAYS?|SAID|SINGS?|SANG|GOES|WENT)|(?:SONG|LYRICS?|LINE|CHORUS|MEME|SIGN|SHIRT|TITLE) (?:SAYS?|SAID|SINGS?|GOES?|WENT|READS?|IS|ARE))[,:]? "?$/;

/**
 * Whether one sentence of a normalized message is a plain statement.
 *
 * @param {string} sentence - Trimmed, normalized sentence
 * @returns {boolean}
 */
function isPlainStatement(sentence) {
  if (!sentence || NOT_PLAIN.some((pattern) => pattern.test(sentence))) return false;
  return CRISIS_PATTERNS.some((pattern) => {
    for (const match of sentence.matchAll(pattern)) {
      // The words just before the match
      const before = sentence.slice(Math.max(0, match.index - 40), match.index);
      if (!NEGATED.test(before) && !QUOTED.test(before)) return true;
    }
    return false;
  });
}

/**
 * Whether a message is a plain first-person statement about suicide or
 * self-harm (see the module notes for what is left out on purpose). Works on
 * raw user text and on the chatbot's trimmed, uppercased input alike.
 *
 * @param {*} text - User message
 * @returns {boolean} True when the crisis message should be shown
 */
export function isCrisisMessage(text) {
  const normalized = normalizeForSafety(text);
  if (!normalized || (JOKE.test(normalized) && !NOT_A_JOKE.test(normalized))) return false;
  return normalized.split(/[.!?;]+/).some((sentence) => isPlainStatement(sentence.trim()));
}
