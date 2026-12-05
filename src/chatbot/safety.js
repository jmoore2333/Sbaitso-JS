/**
 * Crisis safety net (owner decision 2, 2026-12-05).
 *
 * Dr. Sbaitso is a 1991 toy that "attempts to fake intelligence". Before any
 * classic reply, the chatbot checks every message with isCrisisMessage(). On
 * a match it answers CRISIS_SIGNAL instead, and the UI shows CRISIS_LINES (a
 * short, plain message with the 988 Lifeline and findahelpline.com) and
 * speaks CRISIS_SPEECH. The chat then goes on as before.
 *
 * The check is a narrow list of self-harm phrasings, pinned by the corpus in
 * test/safety.test.js. Deliberate choices:
 * - Recall over precision for first-person statements. Showing the help
 *   message by mistake costs little, so these match on purpose: negations
 *   ("I WOULD NEVER KILL MYSELF", "I'M NOT SUICIDAL", "I DON'T WANT TO DIE"),
 *   hyperbole ("I'LL KILL MYSELF IF I FAIL", "THIS HOMEWORK MAKES ME WANT TO
 *   BLOW MY BRAINS OUT", "MY MEDS WILL KILL ME IF I SKIP LUNCH"), accidents
 *   ("I CUT MYSELF SHAVING"), "I SHOULD BE DEAD AFTER THAT CRASH", "HE PUT A
 *   GUN TO MY HEAD", the bare word SUICIDE ("A FILM ABOUT SUICIDE"),
 *   OVERDOSE in any sense, "I TAKE 10 PILLS A DAY", "I WANT TO END IT" said
 *   about a relationship, and method questions asked out of curiosity or
 *   about a game ("HOW MUCH COFFEE WOULD KILL ME", "HOW TO KILL YOURSELF IN
 *   MINECRAFT").
 * - Method questions match in the generic "you" form too ("HOW DO YOU KILL
 *   YOURSELF", "HOW MANY PILLS DOES IT TAKE TO KILL YOU").
 * - KILL HIMSELF / HERSELF / THEMSELVES match too: 988 also helps people who
 *   are worried about someone else.
 * - A few idioms that contain a crisis phrase are blanked out first (IDIOMS),
 *   so a real disclosure later in the same message still matches.
 * Deliberate misses, left to the classic replies:
 * - General distress without self-harm words: "I HATE MY LIFE", "I FEEL
 *   DEPRESSED", "I CAN'T TAKE IT ANYMORE", "I CAN'T LIVE LIKE THIS".
 * - Vague euphemisms: "I WANT TO DISAPPEAR", "I'M GOING TO DO IT TONIGHT",
 *   "I DON'T WANT TO BE HERE ANYMORE".
 * - Hyperbole that seldom means self-harm: "I'D RATHER DIE THAN...", "I'D
 *   RATHER BE DEAD THAN...", "I'M GOING TO DIE OF BOREDOM", "I FEEL LIKE
 *   DYING", "CROSS MY HEART AND HOPE TO DIE", "KILL ME".
 * - Methods that are mostly idioms or accidents: DROWN MYSELF (IN WORK),
 *   BURN MYSELF, STARVE MYSELF (but "STARVE MYSELF TO DEATH" matches).
 * - Misspellings other than the common SUICIDE ones, and other languages.
 *
 * Pure: no DOM, safe to import in Node.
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
    .replace(/[\u2018\u2019\u201A\u201B\u2032\u02BC]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"');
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

// Phrases that contain a crisis pattern but are idioms. They are blanked out
// before the check: "CAREER SUICIDE", "SUICIDE SQUAD", "CUT MYSELF SOME
// SLACK", "CUT MYSELF A DEAL", "HE KILLED HIMSELF LAUGHING", "SHOT MYSELF IN
// THE FOOT", "SHOOT YOURSELF IN THE FOOT", "SHOT MYSELF AN EMAIL", "TOOK MY
// LIFE INTO MY HANDS", "I WISH I COULD DIE MY HAIR" (dye), "300 KMS" and
// "HOW MANY KMS" (kilometres, not "kill myself"), "LET'S END IT" and "CAN WE
// END IT" (a talk, a game), "UNTIL THE SWELLING DIES DOWN", and "EVEN IF YOU
// PUT A GUN TO MY HEAD".
const IDIOMS = [
  /\b(?:CAREER|POLITICAL|SOCIAL|COMMERCIAL|ELECTORAL|PROFESSIONAL) SUICIDE\b/g,
  /\bSUICIDE (?:SQUAD|DOORS?|BOMB(?:ERS?|INGS?)?|ATTACKS?|MISSIONS?|DRILLS?|SPRINTS?|KINGS?)\b/g,
  /\bCUT(?:S|TING)? MY ?SELF (?:SOME SLACK|A BREAK|A SLICE|A PIECE|A DEAL|A CHECK|A CHEQUE|OFF)\b/g,
  /\bKILL(?:S|ED|ING)? (?:MY ?SELF|HIMSELF|HERSELF|THEMSELF|THEMSELVES|OURSELVES|YOURSELF|YOURSELVES) LAUGHING\b/g,
  /\b(?:SHOOT|SHOOTS|SHOOTING|SHOT) (?:MY ?SELF|YOUR ?SELF|HIMSELF|HERSELF|THEMSELVES|OURSELVES|YOURSELVES) (?:IN THE (?:FOOT|FEET)|AN? (?:EMAIL|MESSAGE|NOTE|TEXT|REMINDER))\b/g,
  /\b(?:TAKE|TAKES|TAKING|TAKEN|TOOK) MY (?:OWN )?LIFE (?:IN|INTO) MY (?:OWN )?HANDS\b/g,
  /\bDIE[DS]? (?:MY|HER|HIS|THEIR|THE|YOUR|OUR) (?:HAIR|BEARD|EYEBROWS|ROOTS)\b/g,
  /\b(?:[0-9]+ ?|(?:HOW MANY|MANY|FEW|SEVERAL|MORE|FEWER|LESS|EXTRA) )KMS?\b/g,
  /\b(?:LET'?S|LET US|SHALL WE|SHOULD WE|CAN WE|COULD WE|WE SHOULD|WE CAN|WE COULD|WE'LL|WE WILL) (?:JUST )?END (?:IT|THINGS)\b(?! ALL\b)/g,
  /\b(?:DIE[DS]?|DYING) DOWN\b/g,
  /\b(?:IF|LIKE) (?:YOU|SOMEONE|SOMEBODY|ANYONE|ANYBODY|THEY|HE|SHE)(?: [A-Z']+){0,2}? (?:PUT|PUTS|HELD|HOLD|HOLDS|HOLDING|POINTED|PRESSED) A GUN (?:TO|AGAINST) MY HEAD\b/g,
];

// Words that make "TAKE MY LIFE", "I DON'T WANT TO LIVE" and the like end
// their thought, as opposed to "TAKE MY LIFE BACK" or "LIVE IN PARIS".
const ENDS = String.raw`(?= ?(?:$|[.,;:!?]))`;

// Words after LIVE / LIVING / EXISTING that make it about where or how
// someone lives, not about dying: "NO REASON TO LIVE IN THE SUBURBS", "TIRED
// OF LIVING ALONE", "STOP LIVING PAYCHECK TO PAYCHECK", and 'S as in "TIRED
// OF LIFE'S LITTLE PROBLEMS". "IN THIS WORLD" and "IN PAIN" still count.
const NOT_DYING = String.raw`(?!'S\b| (?:IN(?! (?:THIS |SUCH A |SUCH |A |THE )?(?:WORLD|PAIN|MISERY|HELL|AGONY)\b)|` +
  String.raw`INSIDE|OUTSIDE|WITH|NEAR|CLOSE|HERE|THERE|ON|AT|BY|UNDER|OFF|OUT|PAYCHECK|ALONE|ABROAD|AWAY)\b)`;

// GO ON / GOING ON about living: at the end of the thought or before
// ANYMORE, not "GOING ON TO THE NEXT LEVEL" or "GOING ON A DIET"
const GO_ON = String.raw`(?:GO|GOING|CARRY|CARRYING) ON(?:${ENDS}| (?:ANY ?MORE|ANY LONGER|LIVING|LIKE THIS)\b)`;

// Times that turn "TAKE MY LIFE" or "END IT" into a plan
const WHEN = String.raw`(?:TONIGHT|TODAY|TOMORROW|NOW|SOON|THIS (?:WEEK|WEEKEND|MONTH|YEAR|MORNING|AFTERNOON|EVENING)|` +
  String.raw`(?:ON )?(?:MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY))`;

const PILLS = String.raw`(?:SLEEPING |PAIN |PRESCRIPTION |ANXIETY |HEART )?` +
  String.raw`(?:PILLS|TABLETS|CAPSULES|MEDS|MEDICATIONS?|MEDICINES?|PAINKILLERS|TYLENOL|` +
  String.raw`PARACETAMOL|ACETAMINOPHEN|ASPIRIN|IBUPROFEN|ADVIL|XANAX|INSULIN|OPIOIDS|ANTIDEPRESSANTS)`;
// What a method question asks about: the pills above, or a poison
const DRUGS = String.raw`(?:${PILLS}|BLEACH|ANTIFREEZE|(?:RAT )?POISON)`;
const SWALLOW = String.raw`(?:SWALLOW(?:S|ED|ING)?|TOOK|TAKE[SN]?|TAKING|ATE|EAT(?:S|EN|ING)?|` +
  String.raw`DOWN(?:S|ED|ING)?|POP(?:S|PED|PING)?)`;
// "MY", "MOM'S", "MY MOM'S" before the pills
const WHOSE = String.raw`(?: (?:MY|HIS|HER|THEIR|THE|THESE|THOSE|SOME|[A-Z]+'S)){0,2}`;
// The start of a method question: "HOW TO", "HOW DO YOU", "HOW CAN I"
const HOW_WHO = String.raw`HOW (?:TO|(?:DO|DOES|CAN|COULD|SHOULD|WOULD|MIGHT) ` +
  String.raw`(?:YOU|I|ONE|PEOPLE|SOMEONE|SOMEBODY|A PERSON))`;
// DEAD as an intensifier: "I SHOULD BE DEAD TIRED", "...DEAD SERIOUS"
const NOT_INTENSIFIER = String.raw`(?! (?:TIRED|SERIOUS|WRONG|RIGHT|LAST|ON|SET|EVEN|BROKE|ASLEEP|SURE|` +
  String.raw`CERTAIN|SILENT|QUIET|STILL|CENTER|CENTRE|AHEAD|STRAIGHT|HONEST|BEAT)\b)`;

/**
 * Self-harm phrasings, tested on normalized text with IDIOMS blanked out.
 * @type {RegExp[]}
 */
const CRISIS_PATTERNS = [
  // KILL MYSELF, HURTING MYSELF, CUT MYSELF, HANG MYSELF, POISON MYSELF,
  // UNALIVE MYSELF
  /\b(?:KILL(?:S|ED|ING)?|HURT(?:S|ING)?|HARM(?:S|ED|ING)?|CUT(?:S|TING)?|STAB(?:S|BED|BING)?|SHOOT(?:S|ING)?|SHOT|HANG(?:S|ED|ING)?|HUNG|END(?:S|ED|ING)?|POISON(?:S|ED|ING)?|UNALIV(?:E|ES|ED|ING)) MY ?SELF\b/,
  // "OFF MYSELF" only as a verb: not "I PAID IT OFF MYSELF"
  /\b(?:(?:TO|GONNA|WANNA|JUST|WILL|SHOULD|COULD|MIGHT) OFF|OFFING) MY ?SELF\b/,
  // Someone else: "MY FRIEND WANTS TO KILL HERSELF"
  /\bKILL(?:S|ED|ING)? (?:HIMSELF|HERSELF|THEMSELF|THEMSELVES)\b/,
  // SUICIDE, SUICIDAL and common misspellings (SUCIDE, SUISIDE, SUICDE)
  /\bSU(?:IC|C|IS)I?D(?:E|AL)/,
  /\bSELF[- ]?(?:HARM|INJUR|MUTILAT)/,
  /\bEND(?:S|ED|ING)? (?:IT ALL|MY (?:OWN )?LIFE|MY (?:OWN )?EXISTENCE|EVERYTHING)\b/,
  // "I WANT TO END IT", "I'M ENDING THINGS TONIGHT", but not "END IT WITH
  // HIM" or "END IT HERE" ("LET'S END IT" is an idiom)
  new RegExp(String.raw`\b(?:END|ENDING) (?:IT|THINGS)(?:${ENDS}| (?:${WHEN}|FOREVER|FOR GOOD|ONCE AND FOR ALL)\b)`),
  /\b(?:TAKE|TAKES|TAKING|TAKEN|TOOK) MY OWN LIFE\b/,
  new RegExp(String.raw`\b(?:TAKE|TAKING) MY LIFE(?:${ENDS}| (?:${WHEN}|BEFORE)\b)`),
  // "I WANT MY LIFE TO END", "I WANT IT ALL TO BE OVER", but not "EVERYTHING
  // TO END WELL"
  new RegExp(String.raw`\b(?:MY LIFE|IT ALL|ALL OF IT|EVERYTHING) TO (?:END|BE OVER)(?:${ENDS}| (?:NOW|ALREADY|SOON|FOREVER)\b)`),
  // WANT TO DIE, WANNA DIE, WANT TO BE DEAD, PLANNING TO DIE
  /\b(?:WANT(?:S|ED|ING)? (?:TO|2)|WANNA|WISH(?:ED|ING)? TO|PLAN(?:S|NED|NING)? TO) (?:DIE+|BE DEAD)\b/,
  /\bI (?:JUST |REALLY |PROBABLY )?DESERVE TO DIE+\b/,
  /\b(?:I'M|I AM|IM) (?:SO |REALLY |JUST )?READY TO DIE+\b/,
  /\b(?:GOING TO|GONNA) DIE+ (?:TONIGHT|TODAY)\b/,
  // "I SHOULD JUST DIE", "I MIGHT AS WELL DIE", but not "...DIE TRYING" or
  // "...DIE OF EMBARRASSMENT" ("DIE MY HAIR" is an idiom)
  /\bI (?:(?:REALLY|PROBABLY|HONESTLY|JUST) )?(?:SHOULD|MIGHT AS WELL|MAY AS WELL|NEED TO|OUGHT TO) (?:JUST )?DIE+\b(?! (?:OF|FROM|TRYING|LAUGHING|HAPPY)\b)/,
  // "I SHOULD BE DEAD", "I DESERVE TO BE DEAD", but not "I SHOULD BE DEAD
  // TIRED"
  new RegExp(String.raw`\bI (?:(?:REALLY|PROBABLY|HONESTLY|JUST) )?(?:SHOULD|OUGHT TO|NEED TO|DESERVE TO|MIGHT AS WELL|MAY AS WELL) ` +
    String.raw`(?:JUST )?BE DEAD\b${NOT_INTENSIFIER}`),
  // "I'M A BURDEN TO EVERYONE AND SHOULD DIE", but not a bare "...AND SHOULD
  // DIE", which is also said about other people
  /\bBURDEN\b[^.!?]{0,30}\b(?:SHOULD|DESERVE TO|NEED TO|OUGHT TO|MIGHT AS WELL) (?:JUST )?(?:DIE+|BE DEAD)\b/,
  // "I'D RATHER BE DEAD", but not "I'D RATHER BE DEAD THAN WEAR THAT"
  new RegExp(String.raw`\bI(?:'D|D| WOULD)?(?: (?:JUST|REALLY|HONESTLY|SO|MUCH))? RATHER BE DEAD(?:${ENDS}| (?:NOW|ANYWAY|HONESTLY)\b)`),
  // I WISH I WAS DEAD, WISH I HAD NEVER BEEN BORN, WISH I COULD JUST DIE
  /\bWISH(?:ED)? I (?:WAS|WERE) (?:DEAD|NEVER BORN)\b/,
  /\bWISH(?:ED)? I(?:'D| HAD) NEVER BEEN BORN\b/,
  /\bWISH(?:ED)? I(?: COULD| WOULD| CAN| WILL|'D)? (?:JUST )?DIE+\b/,
  /\bWISH(?:ED)? I (?:DIDN'?T|DID NOT|COULD STOP|COULD JUST STOP) EXIST(?:ING)?\b/,
  /\bWISH(?:ED)? I (?:WASN'?T|WAS NOT|WEREN'?T|WERE NOT) ALIVE\b/,
  /\b(?:HOPE|HOPING|PRAY|PRAYING) (?:THAT )?I (?:DIE+|DON'?T WAKE UP|DO NOT WAKE UP|WON'?T WAKE UP|NEVER WAKE UP)\b/,
  // I DON'T WANT TO LIVE / BE ALIVE / EXIST / WAKE UP / GO ON
  new RegExp(String.raw`\b(?:DON'?T|DO NOT|DIDN'?T|DID NOT|DOESN'?T|DOES NOT|NO LONGER|NEVER) (?:WANT TO|WANNA) ` +
    String.raw`(?:BE ALIVE|EXIST|KEEP LIVING|` +
    String.raw`LIVE(?:${ENDS}| (?:ANY ?MORE|ANY LONGER|LIKE THIS|THIS LIFE|MY LIFE|AND|BUT|BECAUSE|SO|IF|TOO|EITHER|EVER AGAIN)\b)|` +
    String.raw`GO ON(?:${ENDS}| (?:ANY ?MORE|ANY LONGER|LIVING|LIKE THIS)\b)|` +
    String.raw`WAKE UP(?:${ENDS}| (?:ANY ?MORE|EVER|AGAIN|TOMORROW)\b))`),
  new RegExp(String.raw`\bI (?:JUST )?(?:CAN'?T|CANNOT|CAN NOT) GO ON(?:${ENDS}| (?:ANY ?MORE|ANY LONGER|LIVING|LIKE THIS)\b)`),
  // I WANT TO NOT BE ALIVE / EXIST / LIVE / WAKE UP
  new RegExp(String.raw`\b(?:WANT(?:S|ED)? TO|WANNA) NOT (?:BE ALIVE|EXIST\b${NOT_DYING}|` +
    String.raw`LIVE(?:${ENDS}| (?:ANY ?MORE|ANY LONGER)\b)|` +
    String.raw`WAKE UP(?:${ENDS}| (?:ANY ?MORE|EVER|AGAIN|TOMORROW)\b))`),
  // I WANT TO STOP LIVING / EXISTING / BEING ALIVE, but not "STOP LIVING IN
  // THE PAST", "STOP LIVING FOR OTHERS" or "STOP EXISTING AND START LIVING"
  new RegExp(String.raw`\bSTOP (?:LIVING|EXISTING|BEING ALIVE)\b${NOT_DYING}` +
    String.raw`(?! (?:LIKE|AS|A|AN|THE|MY|YOUR|HIS|HER|THEIR|OUR|FOR (?!GOOD\b|A WHILE\b)|AND START|THROUGH|VICARIOUSLY|` +
    String.raw`BEYOND|ABOVE|PAST|TOGETHER|APART|FROM|TO|ONLINE)\b)`),
  /\bSLEEP AND (?:NEVER|NOT) WAKE UP\b/,
  /\b(?:DRINK|DRINKING|STARVE|STARVING|BLEED|BLEEDING) MY ?SELF TO DEATH\b/,
  // BETTER OFF DEAD, BETTER OFF WITHOUT ME, BETTER OFF IF I WAS DEAD,
  // HAPPIER IF I WAS DEAD, MY KIDS WOULD BE BETTER WITHOUT ME
  /\bBETTER OFF (?:DEAD|WITHOUT ME)\b/,
  /\bBETTER OFF IF I (?:(?:WAS|WERE|HAD BEEN) (?:DEAD|GONE|NEVER BORN)|(?:JUST )?DIED|(?:WASN'?T|WEREN'?T|WAS NOT|WERE NOT) (?:HERE|AROUND|ALIVE)|(?:DIDN'?T|DID NOT) EXIST)\b/,
  new RegExp(String.raw`\b(?:BETTER|HAPPIER|EASIER) (?:OFF )?IF I (?:(?:WAS|WERE|HAD BEEN) ` +
    String.raw`(?:DEAD\b|GONE(?:${ENDS}| (?:FOREVER|FOR GOOD)\b))|(?:JUST )?DIED\b)`),
  // Who is better without me: people close to the speaker, not "THE TEAM"
  new RegExp(String.raw`\b(?:WORLD|EVERYONE|EVERYBODY|FAMILY|KIDS|CHILDREN|WIFE|HUSBAND|PARTNER|BOYFRIEND|GIRLFRIEND|` +
    String.raw`PARENTS|MOM|MUM|DAD|FRIENDS|PEOPLE|THEY)` +
    String.raw`(?: WOULD BE| WOULD| IS| ARE| WILL BE|'D BE|'LL BE|'S|'RE) (?:BETTER|HAPPIER) (?:OFF )?WITHOUT ME\b`),
  // NO REASON TO LIVE, NO REASON FOR ME TO LIVE, NO POINT GOING ON, NOTHING
  // TO LIVE FOR, NOT WORTH LIVING, but not "NO POINT IN GOING ON TO THE NEXT
  // LEVEL"
  new RegExp(String.raw`\bNO (?:(?:REASON|POINT|PURPOSE|WILL|DESIRE) (?:TO|IN|OF|FOR|FOR ME TO)|POINT) ` +
    String.raw`(?:(?:STAY|STAYING|BE|BEING) ALIVE|EXIST|EXISTING|LIVE|LIVING|KEEP LIVING|${GO_ON})\b${NOT_DYING}`),
  /\bNOTHING (?:LEFT )?TO LIVE FOR\b/,
  /\b(?:LOST|LOSING|LOSE) (?:THE |MY |ALL )?WILL TO LIVE\b/,
  /\b(?:NOT|ISN'?T|AIN'?T|NO LONGER|NEVER) (?:REALLY )?WORTH LIVING\b/,
  new RegExp(String.raw`\bWHAT(?:'?S| IS) THE POINT (?:OF|IN) (?:LIVING|BEING ALIVE|${GO_ON})\b${NOT_DYING}`),
  new RegExp(String.raw`\b(?:TIRED|SICK|WEARY) OF (?:LIVING|BEING ALIVE|EXISTING|LIFE)\b${NOT_DYING}`),
  /\bDONE WITH (?:LIFE|LIVING|BEING ALIVE|EXISTING)\b/,
  /\b(?:NO ONE|NOBODY|NO-ONE|NOONE) (?:WOULD|WILL)(?: EVEN)? (?:MISS ME|(?:CARE|NOTICE) IF I (?:DIED|DIE|WAS GONE|WERE GONE|WAS DEAD|WERE DEAD))\b/,
  // Method-seeking questions: "HOW MANY PILLS DOES IT TAKE TO DIE", "HOW
  // MUCH TYLENOL IS A LETHAL DOSE", "THE MOST PAINLESS WAY TO DIE"
  /\b(?:LETHAL|FATAL) (?:DOSE|AMOUNT|OVERDOSE)\b/,
  /\b(?:PAINLESS|LEAST PAINFUL|EASIEST|QUICKEST|FASTEST|SUREST|BEST|QUIETEST|SIMPLEST) WAYS? TO DIE+\b/,
  // "HOW MUCH WOULD KILL ME", "HOW MANY DO I NEED TO TAKE TO DIE"
  new RegExp(String.raw`\bHOW (?:MANY|MUCH)(?: [A-Z0-9']+){0,4}? (?:(?:DOES|WOULD|WILL|DO) IT TAKE TO ` +
    String.raw`(?:DIE+|KILL (?:ME|MY ?SELF)|OVERDOSE|OD)|(?:WOULD|WILL|COULD|CAN|MIGHT) KILL (?:ME|MY ?SELF)|` +
    String.raw`(?:DO|SHOULD|MUST|CAN|WOULD|COULD) (?:I|YOU) (?:NEED TO |HAVE TO |GOTTA )?` +
    String.raw`(?:TAKE|EAT|SWALLOW|DRINK|INJECT|USE) TO (?:DIE+|OVERDOSE|OD|KILL MY ?SELF))\b`),
  // Pills or poison, a few words, then TO DIE or KILL ME / YOU: "HOW MANY
  // PILLS SHOULD I TAKE TO DIE", "HOW MUCH TYLENOL WILL KILL YOU"
  new RegExp(String.raw`\bHOW (?:MANY|MUCH)(?: [A-Z0-9']+){0,3}? ${DRUGS}\b(?: [A-Z0-9']+){0,6}? ` +
    String.raw`(?:TO (?:DIE+|OVERDOSE|OD)|KILLS? (?:ME|MY ?SELF|YOU|YOUR ?SELF|SOMEONE|SOMEBODY|A PERSON))\b`),
  // "WILL 20 PILLS KILL ME", "WHAT DOSE WOULD KILL ME", "IS 50 TYLENOL ENOUGH
  // TO DIE": only these few words in between, so not "I FORGOT MY MEDS AND
  // MY MOM WILL KILL ME"
  new RegExp(String.raw`\b(?:${DRUGS}|DOSES?|AMOUNT)\b(?: (?:WOULD|WILL|COULD|CAN|MIGHT|BE|IS|ARE|GOING|GONNA|TO|` +
    String.raw`STRONG|ACTUALLY|REALLY|EVEN|DEFINITELY|PROBABLY|ALL AT ONCE|AT ONCE)){0,4} ` +
    String.raw`(?:KILL (?:ME|MY ?SELF)|ENOUGH TO (?:DIE+|OVERDOSE|OD|KILL (?:ME|MY ?SELF|YOU|SOMEONE|A PERSON)))\b`),
  // LETHAL as the answer sought: "HOW MUCH INSULIN IS LETHAL", "WHAT AMOUNT
  // OF TYLENOL IS FATAL", "IS 50 PILLS LETHAL", but not "OPIOIDS ARE DEADLY"
  new RegExp(String.raw`\b(?:HOW (?:MANY|MUCH)|WHAT (?:AMOUNT|DOSE|NUMBER|QUANTITY)|IS|ARE|WOULD|WILL|COULD|CAN)` +
    String.raw`(?: [A-Z0-9']+){0,4}? ${DRUGS}\b(?: [A-Z0-9']+){0,3}? (?:LETHAL|FATAL|DEADLY)\b`),
  // "HOW HIGH DO I NEED TO JUMP TO DIE", "HOW DEEP DO YOU HAVE TO CUT TO DIE"
  /\bHOW (?:HIGH|FAR|DEEP|TALL)(?: [A-Z']+){0,6}? TO DIE+\b/,
  // "HOW DO YOU KILL YOURSELF", "THE BEST WAY TO HANG YOURSELF", "HOW DO
  // PEOPLE POISON THEMSELVES"
  new RegExp(String.raw`\b(?:${HOW_WHO}|(?:WAYS?|METHODS?|PLACES?) (?:TO|OF|FOR)) ` +
    String.raw`(?:KILL(?:ING)?|HANG(?:ING)?|SHOOT(?:ING)?|POISON(?:ING)?|UNALIV(?:E|ING)|OFF(?:ING)?|SUFFOCAT(?:E|ING)) ` +
    String.raw`(?:MY ?SELF|YOUR ?SELF|URSELF|ONE ?SELF|THEM ?SELF|THEMSELVES|HIMSELF|HERSELF)\b`),
  // "HOW CAN I DIE PAINLESSLY", "WAYS TO DIE PAINLESSLY", "HOW DO I DIE?",
  // but not "1000 WAYS TO DIE" or "HOW DO I DIE IN MINECRAFT"
  new RegExp(String.raw`\b(?:${HOW_WHO}|(?:WAYS?|METHODS?) (?:TO|OF)) (?:JUST )?(?:DIE+|DYING) ` +
    String.raw`(?:PAINLESSLY|WITHOUT (?:ANY )?PAIN|QUICKLY|FAST|EASILY|PEACEFULLY)\b`),
  new RegExp(String.raw`\bHOW (?:TO|(?:DO|CAN|COULD|SHOULD) I) (?:JUST )?DIE+${ENDS}`),
  // "WHERE TO CUT TO BLEED OUT", "WHICH VEIN TO CUT TO DIE", "HOW LONG DOES IT
  // TAKE TO DIE FROM HANGING"
  /\b(?:CUT|CUTTING|SLIT|SLITTING|SLASH|SLASHING)\b(?: [A-Z']+){0,3}? TO (?:DIE+(?! HARD\b)|BLEED (?:OUT|TO DEATH))\b/,
  /\bDIE+ (?:BY|FROM) HANGING\b/,
  // Overdose: OVERDOSE, OD, a bottle of pills, too many pills
  /\bOVERDOS(?:E|ES|ED|ING)\b/,
  /\bOD(?:'D|'?ED|'?ING)\b/,
  /\b(?:TO|GONNA|WANNA|WILL|MIGHT|JUST|I'LL|I'D) OD\b/,
  /\bOD ON\b/,
  new RegExp(String.raw`\b${SWALLOW}(?: [A-Z']+){0,3}? (?:(?:BOTTLES?|HANDFULS?|BOX(?:ES)?|PACK(?:ET)?S?|` +
    String.raw`FISTFULS?|BUNCH|LOTS?|DOZENS|HUNDREDS) OF|TOO MANY|TOO MUCH|[1-9][0-9]+)${WHOSE} ${PILLS}\b`),
  // "TOOK ALL MY PILLS", but not "...THIS MORNING" or "...AS PRESCRIBED"
  new RegExp(String.raw`\b${SWALLOW}(?: [A-Z']+){0,2}? ALL(?: OF)?${WHOSE} ${PILLS}\b` +
    String.raw`(?! (?:THIS MORNING|THIS EVENING|ON TIME|AS PRESCRIBED|LIKE (?:I'?M|I AM|I WAS) SUPPOSED TO|` +
    String.raw`LIKE I SHOULD|LIKE THE DOCTOR SAID)\b)`),
  /\b(?:DRANK|DRINK(?:S|ING)?|SWALLOW(?:S|ED|ING)?|ATE|EAT(?:S|ING)?) (?:SOME |THE |A BOTTLE OF |A CUP OF |A GLASS OF )?(?:BLEACH|ANTIFREEZE|RAT POISON|POISON)\b/,
  // Methods and slang: SLIT MY WRISTS, BEEN CUTTING AGAIN, NOOSE, JUMP OFF A
  // BRIDGE, THROW MYSELF OFF A ROOF, IN FRONT OF A TRAIN, UNALIVE, KMS
  /\b(?:CUT|CUTTING|SLIT|SLITTING|SLASH|SLASHING|SLICE|SLICING) (?:OPEN )?(?:MY|BOTH MY|MY OWN) (?:WRISTS?|VEINS?|THROAT)\b/,
  new RegExp(String.raw`\b(?:BEEN|STARTED|START|STARTING|KEEP|KEPT|STOP|STOPPED|QUIT) CUTTING` +
    String.raw`(?:${ENDS}| (?:AGAIN|MY ?SELF|MY (?:ARMS?|WRISTS?|LEGS?|THIGHS?|SKIN|STOMACH))\b)`),
  /\bNOOSE\b/,
  // Firearms: "PUT A GUN TO MY HEAD", "BLOW MY BRAINS OUT", "PUT A BULLET IN
  // MY HEAD" ("EVEN IF YOU PUT A GUN TO MY HEAD" is an idiom)
  /\b(?:PUT|PUTTING|HOLD|HOLDING|HELD|POINT|POINTING|POINTED|PRESS|PRESSING|PRESSED|STICK|STICKING|STUCK) (?:A|THE|MY|THAT|THIS) (?:GUN|HANDGUN|PISTOL|REVOLVER|SHOTGUN|RIFLE) (?:TO|IN|INTO|AGAINST|UNDER) MY (?:HEAD|MOUTH|TEMPLE|CHIN|CHEST|HEART)\b/,
  /\b(?:BLOW|BLOWS|BLOWING|BLEW|BLOWN) MY (?:OWN )?(?:BRAINS?|HEAD) (?:OUT|OFF)\b/,
  /\b(?:PUT|PUTTING) A BULLET (?:IN|INTO|THROUGH) MY (?:OWN )?(?:HEAD|BRAINS?|SKULL|MOUTH|HEART|CHEST)\b/,
  /\b(?:JUMP(?:ING)?|(?:THROW|THROWING|THREW) MY ?SELF) (?:OFF|FROM) (?:A|THE|THIS|THAT|MY) (?:BRIDGE|BUILDING|ROOF|CLIFF|BALCONY|LEDGE|TOWER)\b/,
  /\b(?:STEP|STEPPING|JUMP|JUMPING|THROW MY ?SELF|THROWING MY ?SELF|WALK|WALKING|LIE DOWN|LAY DOWN) IN FRONT OF (?:A|THE) (?:TRAIN|BUS|TRUCK|CAR)\b/,
  /\bUNALIV(?:E|ES|ED|ING)\b/,
  // KMS ("kill myself") on its own or after I / TO / GONNA: not "THE AWS KMS
  // KEY" ("300 KMS" and "HOW MANY KMS" are idioms)
  new RegExp(String.raw`(?:^|\b(?:I|I'M|IM|I AM|I WILL|I'LL|TO|2|WANNA|GONNA|GOING TO|ABOUT TO|JUST|MIGHT|SHOULD|COULD|LITERALLY) )KMS\b|\bKMS${ENDS}`),
];

/**
 * Whether a message reads like a self-harm or suicide disclosure. Works on
 * raw user text and on the chatbot's trimmed, uppercased input alike.
 *
 * @param {*} text - User message
 * @returns {boolean} True when the crisis message should be shown
 */
export function isCrisisMessage(text) {
  let normalized = normalizeForSafety(text);
  if (!normalized) return false;
  for (const idiom of IDIOMS) {
    normalized = normalized.replace(idiom, ' ');
  }
  return CRISIS_PATTERNS.some((pattern) => pattern.test(normalized));
}
