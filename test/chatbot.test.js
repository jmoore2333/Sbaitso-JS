/**
 * Golden tests for the Dr. Sbaitso chatbot, checked against
 * docs/research/behavior-manifest.md (section numbers cited per test).
 * The Sbaitso facade tests at the end cover its chatbot/TTS delegation.
 *
 * Math.random is stubbed so randomChoice() is deterministic:
 * pick(i, n) selects element i of an n-element response pool.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { Chatbot, reflectPronouns, isSignal } from '../src/chatbot/index.js';
import { Sbaitso } from '../src/api/sbaitso.js';

const QUIT_MENU = '<C>ontinue  <N>ew patient  <Q>uit  .....';
const A_EGG = 'THE ANSWER IS ASHDKJHASDHGSAGHJADGAASDSAD';
const EMPTY = ["DON'T BE SHY, TALK TO ME.", "DON'T JUST PRESS ENTER, TALK TO ME.", 'PLEASE TYPE SOMETHING.'];
const TOO_SHORT = [
  "THAT'S TOO BRIEF.",
  'PLEASE ENTER MORE INFORMATION.',
  'I NEED MORE DATA.',
  "I'M LOST, COULD YOU PLEASE SUPPLY MORE DETAILS?",
  'GIVE ME MORE DETAILS.',
];
const REPETITION = [
  "PLEASE DON'T REPEAT.",
  "DON'T SAY THE SAME OLD THING.",
  'THIS IS STALE STUFF.',
  "I DON'T LIKE PEOPLE REPEATING.",
  'REPHRASE YOURSELF PLEASE.',
];
const PARITY_LINE = /^PARITY ERR \.\.\. \d{3,5} \?\?\?$/;

/** Math.random value that makes randomChoice pick element i of n */
const pick = (i, n) => (i + 0.5) / n;

/** Stub Math.random for the current test (restored automatically) */
function stubRandom(t, value) {
  t.mock.method(Math, 'random', () => value);
}

/** New chatbot for patient TESTER */
function newBot() {
  const bot = new Chatbot();
  bot.setName('tester');
  return bot;
}

/** Feed several inputs, return the last response */
function say(bot, ...inputs) {
  let response;
  for (const input of inputs) {
    response = bot.respond(input);
  }
  return response;
}

describe('greeting and name (manifest 1.2)', () => {
  it('uppercases the name and fills the greeting', () => {
    const bot = newBot();
    assert.equal(bot.name, 'TESTER');
    assert.deepEqual(bot.getGreeting().split('\n'), [
      ' HELLO TESTER,  MY NAME IS DOCTOR SBAITSO.',
      '',
      ' I AM HERE TO HELP YOU.',
      ' SAY WHATEVER IS IN YOUR MIND FREELY,',
      ' OUR CONVERSATION WILL BE KEPT IN STRICT CONFIDENCE.',
      ' MEMORY CONTENTS WILL BE WIPED OFF AFTER YOU LEAVE,',
      '',
      ' SO, TELL ME ABOUT YOUR PROBLEMS.',
    ]);
  });

  it('substitutes the name in templated responses', (t) => {
    stubRandom(t, pick(4, 6));
    assert.equal(newBot().respond('i love you'), 'I LOVE YOU TOO, MY DEAR TESTER.');
  });

  it('defaults to USER and accepts a name option', () => {
    assert.equal(new Chatbot().name, 'USER');
    assert.equal(new Chatbot({ name: 'BOB' }).name, 'BOB');
  });
});

describe('SAY command (manifest 2)', () => {
  it('speaks the text literally, uppercased (2.1)', () => {
    const bot = newBot();
    assert.equal(bot.respond('say hello there'), 'HELLO THERE');
    assert.equal(bot.respond('SAY A'), 'A');
  });

  it('answers an empty SAY with SOMETHING IS WRONG HERE (2.3)', () => {
    const bot = newBot();
    assert.equal(bot.respond('SAY'), 'SOMETHING IS WRONG HERE');
    assert.equal(bot.respond('  say   '), 'SOMETHING IS WRONG HERE');
  });

  for (const [label, random, number] of [['smallest', 0, '100'], ['largest', 0.999999, '99999']]) {
    it(`SAY PARITY prints 15 errors, RECOVERED, then PARITY (2.2, ${label} number)`, (t) => {
      stubRandom(t, random);
      const lines = newBot().respond('say parity').split('\n');
      assert.equal(lines.length, 17);
      for (const line of lines.slice(0, 15)) {
        assert.match(line, PARITY_LINE);
        assert.equal(line, `PARITY ERR ... ${number} ???`);
      }
      assert.equal(lines[15], 'PARITY ERR ... RECOVERED');
      assert.equal(lines[16], 'PARITY');
    });
  }
});

describe('HELP pager (manifest 5)', () => {
  it('pages with M through 3 pages, then leaves help', (t) => {
    stubRandom(t, pick(0, TOO_SHORT.length));
    const bot = newBot();
    const page1 = bot.respond('help');
    assert.match(page1, /^Sound Blaster Acting Intelligent Text to Speech Operator/);
    assert.match(page1, /Enter <R> to listen to the last response\./);
    assert.match(page1, /Hit <M> now for More HELPs\.$/);
    assert.match(bot.respond('m'), /^Topics such as friends, schools, family/);
    const page3 = bot.respond('M');
    assert.match(page3, /^Here are some of the keywords which DR SBAITSO recognizes\./);
    assert.match(page3, /NOT SMART$/);
    assert.equal(bot.respond('M'), TOO_SHORT[0]);
  });

  it('any other input leaves help and is answered normally', (t) => {
    stubRandom(t, pick(0, TOO_SHORT.length));
    const bot = newBot();
    bot.respond('HELP');
    assert.equal(bot.respond('I AM SAD'), 'WHY ARE YOU SAD?');
    assert.equal(bot.respond('M'), TOO_SHORT[0]);
  });

  it('an empty Enter leaves help too', (t) => {
    stubRandom(t, pick(2, 3));
    const bot = newBot();
    bot.respond('HELP');
    assert.equal(bot.respond(''), 'PLEASE TYPE SOMETHING.');
    assert.equal(bot.helpPage, -1);
  });

  it('SAY inside help leaves help', () => {
    const bot = newBot();
    bot.respond('HELP');
    assert.equal(bot.respond('SAY HI'), 'HI');
    assert.equal(bot.helpPage, -1);
  });
});

describe('QUIT / GOODBYE and the quit menu (manifest 3.1, 3.4)', () => {
  it('QUIT opens the menu; other input re-shows it; C continues silently', () => {
    const bot = newBot();
    assert.equal(bot.respond('quit'), QUIT_MENU);
    assert.equal(bot.respond('X'), QUIT_MENU);
    assert.equal(bot.respond('c'), '');
    assert.equal(bot.inQuitMenu, false);
    assert.equal(bot.respond('I AM SAD'), 'WHY ARE YOU SAD?');
  });

  it('N signals a new patient, Q signals quit', () => {
    const bot = newBot();
    assert.equal(say(bot, 'QUIT', 'N'), '__NEW_PATIENT__');
    assert.equal(bot.inQuitMenu, false);
    assert.equal(say(bot, 'QUIT', 'q'), '__QUIT__');
  });

  it('GOODBYE says good bye by name and opens the menu', () => {
    const bot = newBot();
    assert.equal(bot.respond('goodbye'), `GOOD BYE TESTER, AND HAVE A NICE DAY\n${QUIT_MENU}`);
    assert.equal(bot.respond('Q'), '__QUIT__');
  });

  it('.QUIT quits directly (manifest 4)', () => {
    assert.equal(newBot().respond('.quit'), '__QUIT__');
  });
});

describe('single-letter A easter egg (manifest 6.4)', () => {
  it('answers A (any case) despite the too-short guard', () => {
    const bot = newBot();
    assert.equal(bot.respond('A'), A_EGG);
    assert.equal(bot.respond(' a '), A_EGG);
  });

  it('other single letters are still too short', (t) => {
    stubRandom(t, pick(1, TOO_SHORT.length));
    assert.equal(newBot().respond('B'), TOO_SHORT[1]);
  });
});

describe('<R> replays the last response (manifest 5.1)', () => {
  it('repeats the last response, again and again', () => {
    const bot = newBot();
    assert.equal(bot.respond('I AM SAD'), 'WHY ARE YOU SAD?');
    assert.equal(bot.respond('R'), 'WHY ARE YOU SAD?');
    assert.equal(bot.respond('r'), 'WHY ARE YOU SAD?');
    assert.equal(bot.lastResponse, 'WHY ARE YOU SAD?');
  });

  it('replays a SAY PARITY cascade verbatim', (t) => {
    const bot = newBot();
    let n = 0;
    t.mock.method(Math, 'random', () => ((n++ * 0.37) % 1));
    const cascade = bot.respond('SAY PARITY');
    assert.equal(bot.respond('R'), cascade);
  });

  it('without a previous response, R is just too short', (t) => {
    stubRandom(t, pick(0, TOO_SHORT.length));
    assert.equal(newBot().respond('R'), TOO_SHORT[0]);
  });

  it('skips UI signals and the quit menu prompt', () => {
    const bot = newBot();
    bot.respond('I AM SAD');
    assert.equal(bot.respond('.COLOR 3'), '__COLOR_3__');
    assert.equal(bot.respond('R'), 'WHY ARE YOU SAD?');
    assert.equal(say(bot, 'QUIT', 'C'), '');
    assert.equal(bot.respond('R'), 'WHY ARE YOU SAD?');
  });

  it('inside the quit menu R only re-shows the menu', () => {
    const bot = newBot();
    say(bot, 'I AM SAD', 'QUIT');
    assert.equal(bot.respond('R'), QUIT_MENU);
  });

  it('keeps the HELP pager open, so M still pages', () => {
    const bot = newBot();
    const page1 = bot.respond('HELP');
    assert.equal(bot.respond('R'), page1);
    assert.match(bot.respond('M'), /^Topics such as friends/);
  });
});

describe('validation (manifest 8)', () => {
  it('answers empty input from the empty-input set (8.1)', (t) => {
    stubRandom(t, pick(2, EMPTY.length));
    const bot = newBot();
    assert.equal(bot.respond(''), 'PLEASE TYPE SOMETHING.');
    assert.equal(bot.respond('    '), 'PLEASE TYPE SOMETHING.');
  });

  it('every empty-input answer comes from that set', () => {
    const bot = newBot();
    for (let i = 0; i < 20; i++) {
      assert.ok(EMPTY.includes(bot.respond('')));
    }
  });

  it('detects repetition on the second occurrence (8.2)', (t) => {
    stubRandom(t, pick(1, REPETITION.length));
    const bot = newBot();
    assert.equal(bot.respond('I AM SAD'), 'WHY ARE YOU SAD?');
    assert.equal(bot.respond('i am sad'), REPETITION[1]);
  });

  it('is case insensitive (8.4)', () => {
    assert.equal(newBot().respond('where am i?'), 'SOMEWHERE OVER THE RAINBOW');
  });
});

describe('snarky and deflecting answers (manifest 3.2, 3.3)', () => {
  const cases = {
    BYE: "I'M NOT THROUGH WITH YOU YET",
    RESET: 'YOU MUST BE BORED, DO YOU KNOW YOU CAN CHANGE MY COLORS?',
    NEW: "I DON'T UNDERSTAND SHORT HAND",
    PARITY: 'WHAT ARE YOU MUMBLING ABOUT?',
    EXIT: 'PLEASE ENTER MORE INFORMATION',
    CLS: 'PLEASE TYPE PROPERLY',
    COLOR: 'COMPLETE YOUR SENTENCE PLEASE',
    VERSION: 'WHAT ARE YOUR REAL PROBLEMS?',
  };
  for (const [input, expected] of Object.entries(cases)) {
    it(`${input} -> ${expected}`, () => {
      assert.equal(newBot().respond(input.toLowerCase()), expected);
    });
  }

  it('WHERE -> SOMEWHERE OVER THE RAINBOW (6.4)', () => {
    assert.equal(newBot().respond('WHERE IS MY DOG'), 'SOMEWHERE OVER THE RAINBOW');
  });
});

describe('profanity escalation (manifest 7)', () => {
  it('walks phases 1-4 and recovers after the meltdown (7.4)', (t) => {
    stubRandom(t, 0);
    const bot = newBot();
    const curse = (i) => bot.respond(`SHIT ${i}`);  // distinct inputs, no repetition
    for (let i = 1; i <= 6; i++) {
      assert.equal(curse(i), 'IS THAT REALLY ME?', `curse ${i}`);
    }
    for (let i = 7; i <= 11; i++) {
      assert.equal(curse(i), 'HAVE YOU TRIED TO ASK FOR HELP?', `curse ${i}`);
    }
    for (let i = 12; i <= 14; i++) {
      assert.equal(curse(i), 'TESTER, YOU ARE GETTING ME TOO SHZSHI!${"? , PARITY WARNING....', `curse ${i}`);
    }
    const meltdown = curse(15).split('\n');
    assert.equal(meltdown.length, 17);
    assert.equal(meltdown[15], 'PARITY ERR ... RECOVERED');
    assert.equal(meltdown[16], 'PARITY');
    assert.equal(bot.profanityCount, 0);
    assert.equal(curse(16), 'IS THAT REALLY ME?');
  });

  it('PIECE OF SHIT and BITCH melt down instantly', () => {
    for (const input of ['PIECE OF SHIT', 'bitch']) {
      const lines = newBot().respond(input).split('\n');
      assert.equal(lines.length, 17, input);
      assert.match(lines[0], PARITY_LINE);
    }
  });

  it('only recognized words count as profanity (7.2)', (t) => {
    stubRandom(t, 0);
    const bot = newBot();
    bot.respond('YOU DUMBASS');
    assert.equal(bot.profanityCount, 0);
  });
});

describe('reset() for a new patient (manifest 3.4)', () => {
  it('forgets repetition, profanity, quit menu, replay and name', (t) => {
    stubRandom(t, 0);
    const bot = newBot();
    for (let i = 1; i <= 10; i++) {
      bot.respond(`DAMN ${i}`);
    }
    say(bot, 'I AM SAD', 'QUIT');
    assert.equal(bot.profanityCount, 10);
    assert.equal(bot.inQuitMenu, true);

    bot.reset();

    assert.equal(bot.name, 'USER');
    assert.equal(bot.profanityCount, 0);
    assert.equal(bot.helpPage, -1);
    assert.equal(bot.inQuitMenu, false);
    assert.equal(bot.lastInput, '');
    assert.equal(bot.lastResponse, '');
    // Fresh answer instead of "PLEASE DON'T REPEAT."
    assert.equal(bot.respond('I AM SAD'), 'WHY ARE YOU SAD?');
    // Profanity starts over in phase 1
    assert.equal(bot.respond('DAMN AGAIN'), 'IS THAT REALLY ME?');
    assert.equal(bot.profanityCount, 1);
  });

  it('closes an open HELP pager', (t) => {
    stubRandom(t, pick(0, TOO_SHORT.length));
    const bot = newBot();
    bot.respond('HELP');
    bot.reset();
    assert.equal(bot.helpPage, -1);
    assert.equal(bot.respond('M'), TOO_SHORT[0]);
  });

  it('R after reset has nothing to replay', (t) => {
    stubRandom(t, pick(0, TOO_SHORT.length));
    const bot = newBot();
    bot.respond('I AM SAD');
    bot.reset();
    assert.equal(bot.respond('R'), TOO_SHORT[0]);
  });
});

describe('dot commands (manifest 4)', () => {
  const cases = {
    '.COLOR 3': '__COLOR_3__',
    '.color 0': '__COLOR_0__',
    '.COLOR   7': '__COLOR_7__',
    '.COLOR 8': 'USAGE: .COLOR c (where c is 0-7)',
    '.COLOR 3X': 'USAGE: .COLOR c (where c is 0-7)',
    '.COLOR 03': 'USAGE: .COLOR c (where c is 0-7)',
    '.COLOR 3 4': 'USAGE: .COLOR c (where c is 0-7)',
    '.COLOR': 'USAGE: .COLOR c (where c is 0-7)',
    '.WIDTH 40': '__WIDTH_40__',
    '.WIDTH 80': '__WIDTH_80__',
    '.WIDTH 60': 'USAGE: .WIDTH 40 or .WIDTH 80',
    '.TONE 0': 'TONE SET TO BASS',
    '.TONE 1': 'TONE SET TO TREBLE',
    '.TONE 2': 'USAGE: .TONE t (where t is 0 or 1)',
    '.VOLUME 9': 'VOLUME SET TO 9',
    '.VOLUME 10': 'USAGE: .VOLUME v (where v is 0-9)',
    '.VOLUME 5.5': 'USAGE: .VOLUME v (where v is 0-9)',
    '.PITCH 0': 'PITCH SET TO 0',
    '.PITCH 1E1': 'USAGE: .PITCH p (where p is 0-9)',
    '.SPEED 7': 'SPEED SET TO 7',
    '.SPEED -1': 'USAGE: .SPEED s (where s is 0-9)',
    '.ECHO ON': 'ECHO IS NOW ON',
    '.ECHO MAYBE': 'USAGE: .ECHO ON or .ECHO OFF',
    '.40': 'I MUST BE PROCESSING SOME GARBAGE',
    '.': 'I MUST BE PROCESSING SOME GARBAGE',
  };
  for (const [input, expected] of Object.entries(cases)) {
    it(`${JSON.stringify(input)} -> ${expected}`, () => {
      assert.equal(newBot().respond(input), expected);
    });
  }

  it('recognizes UI signals', () => {
    assert.equal(isSignal('__COLOR_3__'), true);
    assert.equal(isSignal('__NEW_PATIENT__'), true);
    assert.equal(isSignal('HELLO'), false);
    assert.equal(isSignal(''), false);
  });
});

describe('pronoun reflection', () => {
  // First person -> second person, as in the original's answers
  // (docs/research/validation-keywords.md, keyword-triggers.md)
  const cases = {
    'I LOVE MY HUSBAND': 'YOU LOVE YOUR HUSBAND',
    'I AM LONELY': 'YOU ARE LONELY',
    'MY MOTHER IS MEAN': 'YOUR MOTHER IS MEAN',
    'YOU ARE NICE': 'I AM NICE',
    'ARE YOU A ROBOT': 'AM I A ROBOT',
    'I LOVE YOU': 'YOU LOVE ME',
    'DO YOU LIKE ME': 'DO I LIKE YOU',
    'YOU AND I': 'I AND YOU',
    "I'M SURE YOU'RE RIGHT": "YOU'RE SURE I'M RIGHT",
    'I WAS SAD': 'YOU WERE SAD',
    'IT WAS SAD': 'IT WAS SAD',
    'THEY ARE HERE': 'THEY ARE HERE',
    'I THINK YOU ARE WRONG': 'YOU THINK I AM WRONG',
    'I AM ANGRY AT YOU, MY FRIEND.': 'YOU ARE ANGRY AT ME, YOUR FRIEND.',
    'MYSELF AND YOURSELF': 'YOURSELF AND MYSELF',
    // "YOU" after an auxiliary that starts a question is the subject, even at
    // the end of a clause
    'HOW OLD ARE YOU': 'HOW OLD AM I',
    'ARE YOU': 'AM I',
    'DO YOU': 'DO I',
    'WERE YOU': 'WAS I',
    "YOU LIKE ME, DON'T YOU": "I LIKE YOU, DON'T I",
    "AREN'T YOU HAPPY": "AREN'T I HAPPY",
    'HAVE YOU SEEN IT': 'HAVE I SEEN IT',
    'HAVE YOU': 'HAVE I',
    'HOW LONG HAVE YOU BEEN SAD': 'HOW LONG HAVE I BEEN SAD',
    // ...also after a question phrase, at the end of the clause
    'HOW LONG HAVE YOU': 'HOW LONG HAVE I',
    'HOW MANY CHILDREN HAVE YOU': 'HOW MANY CHILDREN HAVE I',
    'WHAT ELSE HAVE YOU': 'WHAT ELSE HAVE I',
    "WHICH ONE HADN'T YOU": "WHICH ONE HADN'T I",
    // ...but not after a statement's own subject, TO, a modal, or AM / WAS
    'I HAVE YOU': 'YOU HAVE ME',
    'I DID YOU A FAVOR': 'YOU DID ME A FAVOR',
    'IT WAS YOU': 'IT WAS ME',
    'I AM YOU': 'YOU ARE ME',
    'YOU ARE YOU': 'I AM ME',
    'MY PARENTS HAVE YOU': 'YOUR PARENTS HAVE ME',
    "I'LL HAVE YOU KNOW": "YOU'LL HAVE ME KNOW",
    'I CAN DO YOU A FAVOR': 'YOU CAN DO ME A FAVOR',
    // ARE and WERE agree only with a "YOU" that becomes "I"
    'IF I WERE YOU': 'IF YOU WERE ME',
    'THEY ARE YOU': 'THEY ARE ME',
    // "YOU" before its verb is the subject, wherever the clause starts
    'IS IT TRUE YOU LIED': 'IS IT TRUE I LIED',
    'IS THE BOOK YOU READ GOOD': 'IS THE BOOK I READ GOOD',
    'ARE YOU GLAD YOU CAME': 'AM I GLAD I CAME',
    'THE PROBLEM WAS YOU WERE LATE': 'THE PROBLEM WAS I WAS LATE',
    'EVERYONE KNOWS YOU LIE': 'EVERYONE KNOWS I LIE',
    // ...but an object after a verb that takes one, or before the rest of the
    // verb phrase
    'I SAW YOU LEAVE': 'YOU SAW ME LEAVE',
    'WHAT MAKES YOU DO THAT': 'WHAT MAKES ME DO THAT',
    'I LOVE YOU DEARLY': 'YOU LOVE ME DEARLY',
    'I KNOW YOU WELL': 'YOU KNOW ME WELL',
    'I REMEMBER YOU SINGING': 'YOU REMEMBER ME SINGING',
    'IT WAS YOU WHO LIED': 'IT WAS ME WHO LIED',
  };
  for (const [input, expected] of Object.entries(cases)) {
    it(`${input} -> ${expected}`, () => {
      assert.equal(reflectPronouns(input), expected);
    });
  }

  it('reads the text before as context, without returning it', () => {
    assert.equal(reflectPronouns('YOU A LOT', 'I LIKE'), 'ME A LOT');
    assert.equal(reflectPronouns('YOU TO THANK', 'I HAVE'), 'ME TO THANK');
    assert.equal(reflectPronouns('YOU ARE SMART', 'I THINK'), 'I AM SMART');
    assert.equal(reflectPronouns('YOUR JOB', 'I HATE'), 'MY JOB');
    assert.equal(reflectPronouns('YOU LEAVE', 'I SAW'), 'ME LEAVE');
    assert.equal(reflectPronouns('YOU EASILY', 'I CAN BEAT'), 'ME EASILY');
    assert.equal(reflectPronouns('GLAD YOU CAME', 'I AM'), 'GLAD I CAME');
    assert.equal(reflectPronouns('THE WAY YOU ALWAYS LIE', 'I HATE'), 'THE WAY I ALWAYS LIE');
    assert.equal(reflectPronouns('YOU MORE THAN YOU LIKE ME', 'I LIKE'), 'ME MORE THAN I LIKE YOU');
    assert.equal(reflectPronouns('LUCKY TO HAVE YOU HERE', 'I AM'), 'LUCKY TO HAVE ME HERE');
  });

  it('echoes I-statements in the second person', () => {
    const bot = newBot();
    assert.equal(bot.respond('I am sad about my job.'), 'WHY ARE YOU SAD ABOUT YOUR JOB?');
    assert.equal(bot.respond('I hate you'), 'WHY DO YOU HATE ME?');
    assert.equal(bot.respond('I like you a lot'), 'WHY DO YOU LIKE ME A LOT?');
    assert.equal(bot.respond('I hate you so much'), 'WHY DO YOU HATE ME SO MUCH?');
    assert.equal(bot.respond('I have you'), 'WHY DO YOU HAVE ME?');
    assert.equal(bot.respond('I am glad you came'), 'WHY ARE YOU GLAD I CAME?');
    assert.equal(bot.respond('I hate the way you talk'), 'WHY DO YOU HATE THE WAY I TALK?');
  });

  it('reflects questions back', () => {
    const bot = newBot();
    assert.equal(bot.respond('Can I trust my doctor?'), 'WHY DO YOU ASK CAN YOU TRUST YOUR DOCTOR?');
    assert.equal(bot.respond('Do you like me?'), 'WHY DO YOU ASK DO I LIKE YOU?');
    assert.equal(bot.respond('How old are you?'), 'WHY DO YOU ASK HOW OLD AM I?');
    assert.equal(bot.respond('Are you?'), 'WHY DO YOU ASK AM I?');
    assert.equal(bot.respond('Have you seen it?'), 'WHY DO YOU ASK HAVE I SEEN IT?');
    assert.equal(bot.respond('How long have you?'), 'WHY DO YOU ASK HOW LONG HAVE I?');
    assert.equal(bot.respond('Is it true you lied?'), 'WHY DO YOU ASK IS IT TRUE I LIED?');
  });
});

describe('Sbaitso facade', () => {
  let sbaitso;
  let calls;

  beforeEach(() => {
    calls = [];
    sbaitso = new Sbaitso();
    sbaitso.chatbot = newBot();
    sbaitso.tts = {
      speak: async (text, options) => { calls.push(['speak', text, options]); },
      shutdown: async () => { calls.push(['shutdown']); },
    };
    sbaitso.initialized = true;
  });

  it('passes speak options through to the TTS', async () => {
    await sbaitso.speak('HELLO', { continuation: true });
    await sbaitso.speak('BYE');
    assert.deepEqual(calls, [['speak', 'HELLO', { continuation: true }], ['speak', 'BYE', {}]]);
  });

  it('resetConversation() resets the chatbot', () => {
    sbaitso.chatbot.respond('I AM SAD');
    sbaitso.resetConversation();
    assert.equal(sbaitso.chatbot.lastInput, '');
    assert.equal(sbaitso.chatbot.name, 'USER');
  });

  it('shutdown() stops the TTS once and rejects later speech', async (t) => {
    t.mock.method(console, 'log', () => {});
    await sbaitso.shutdown();
    await sbaitso.shutdown();
    assert.deepEqual(calls, [['shutdown']]);
    await assert.rejects(sbaitso.speak('HELLO'), /not initialized/);
  });

  it('shutdown() tolerates a TTS without shutdown()', async (t) => {
    t.mock.method(console, 'log', () => {});
    delete sbaitso.tts.shutdown;
    await sbaitso.shutdown();
    assert.equal(sbaitso.isShutdown, true);
  });
});
