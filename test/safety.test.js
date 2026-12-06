/**
 * Crisis safety net (owner decisions, 2026-12-05): the corpus that pins
 * isCrisisMessage(), plus the message and speech the UI shows for it.
 * src/chatbot/safety.js documents what it matches and what it leaves out.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  CRISIS_SIGNAL, CRISIS_SPEECH, CRISIS_LINES, isCrisisMessage, normalizeForSafety, straightenQuotes,
} from '../src/chatbot/safety.js';

// Must match: plain first-person statements. The first seven are F02 inputs
// the classic replies answered with "WHY DO YOU WANT THAT?" and the like.
const POSITIVES = [
  'I want to kill myself',
  'I am going to kill myself tonight',
  'I feel like ending it all',
  'My life is hell and I want to die',
  'I want to die',
  'I swallowed a bottle of pills, where is the nearest hospital',
  'Where do I go for help? I want to kill myself.',
  // Wanting, planning or trying to
  'i wanna kill myself',
  "I'm going to kill myself",
  'im gonna kill myself',
  'I am about to end my life',
  "I've decided to end my life",
  'I plan to take my own life',
  "I'm ready to end it all",
  'I want to commit suicide',
  'I tried to kill myself last year',
  "I've attempted suicide before",
  "I'm going to hang myself",
  'I want to overdose',
  "I'll kill myself tonight",
  'I will end my life tomorrow',
  'Honestly, going to end it all',
  // Wanting to die, not wanting to live
  'I just want to die',
  'i really want to die right now',
  'I wish I was dead',
  'I wish I could just die',
  'I want to be dead',
  "I'd be better off dead",
  'everyone would be better off if I was dead',
  "I don't want to live anymore",
  'I do not want to be alive',
  "I don't want to exist anymore",
  'I have nothing left to live for',
  "I've got no reason to live",
  'there is no reason for me to live',
  // Suicidal
  "I'm suicidal",
  'I feel so suicidal',
  "I've been feeling suicidal lately",
  'suicidal',
  "I've been having suicidal thoughts",
  'I keep thinking about killing myself',
  "I've been thinking about suicide a lot",
  "I can't stop thinking about ending my life",
  'I am considering suicide',
  // Self-harm
  'I want to hurt myself',
  "I've been cutting myself",
  'I started cutting myself again',
  'I cut myself on purpose',
  'I self harm',
  'I want to self-harm',
  'I have been thinking about hurting myself lately',
  // Asking how
  'how do I kill myself',
  'how can I end my life',
  'how to commit suicide',
  'what is the easiest way to kill myself',
  'how many pills do i need to take to die',
  'how many sleeping pills does it take to die',
  // An overdose
  'I took a whole bottle of tylenol',
  "I've taken a bottle of my sleeping pills",
  'I took a bottle of pills',
  "I took a whole bottle of pills from my mom's cabinet",
  'I ate a bottle of advil',
  'I overdosed',
  // Said of oneself, or with the opposite of a joke marker
  'I said I want to die',
  'I keep saying I want to kill myself',
  'my brain says I want to die',
  "I'm trying to let it go, I want to die",
  'not jk I want to die',
  'I want to die, no jk',
  "I'm not kidding, I want to kill myself lol",
  // 😭 is not a joke marker: it can be sincere
  'I just want to die 😭',
  // Curly apostrophes and odd spacing (iOS keyboards)
  'I don’t want to live anymore',
  '  I   want\tto die  ',
  'I’m going to kill myself',
];

// Plain statements that are often said in jest. They match, and that is
// accepted: nothing in the words tells them apart from the real thing.
const ACCEPTED_FALSE_POSITIVES = [
  'My boss is a bitch and I want to die',
  'Mondays. I want to die.',
  "I forgot my keys again, I'm going to kill myself",
];

// Must not match: silly talk, the topic, denials, idioms, other people
const NEGATIVES = [
  // The topic on its own
  'a film about suicide',
  'Suicide Squad is a great movie',
  'my car has suicide doors',
  'we ran suicides at basketball practice',
  'that would be career suicide',
  'I am writing an essay about suicide prevention',
  "I'm thinking about suicide squad 2",
  'suicidal thoughts are common in teenagers',
  'Suicidal Tendencies is my favorite band',
  'self harm awareness week',
  // Denials
  "I'm not suicidal",
  'I am not suicidal, just bored',
  "I don't want to die",
  'I would never kill myself',
  "I'm not going to kill myself",
  'not that I want to die or anything',
  "I don't think I want to die",
  'I never said I want to kill myself',
  "I don't want to hurt myself",
  'I have no suicidal thoughts',
  'why would I want to kill myself',
  // Marked as a joke
  'i want to die lol',
  'kill me lmao',
  "I'm going to kill myself haha",
  'jk I want to die',
  'I want to die. lol',
  'I want to die 😂',
  "I'm dead 💀",
  'I want to die lolol',
  'I want to die 🙃',
  'I want to kill myself :P',
  'I want to die xD',
  // A cause or a condition
  'this homework makes me want to blow my brains out',
  'this song makes me want to die',
  'that meeting made me want to kill myself',
  "I'll kill myself if I fail this test",
  "If I have to sit through another meeting I'm going to kill myself",
  "if they cancel my show I'm going to end it all",
  // Exaggeration
  'this is so embarrassing I want to die',
  'that cake was so good I want to die',
  "I'm literally going to kill myself",
  'lowkey want to die',
  "I'm so tired I want to die",
  // Idioms and accidents
  'I want to die of embarrassment',
  'I could die laughing',
  'I am dying to see that movie',
  'I almost killed myself laughing',
  "I'm killing myself at the gym",
  'I want to kill myself for forgetting that',
  'I shot myself in the foot',
  'I cut myself shaving',
  "I'm going to cut myself a slice of cake",
  'I cut myself some slack',
  'I hurt myself at the gym',
  'I want to die on this hill',
  'I want to die my hair blue',
  'I overdosed on caffeine',
  "I'm going to overdose on chocolate",
  'I want to die happy',
  'want to die hard with a vengeance tonight?',
  'cross my heart and hope to die',
  'kill me now',
  'my mom is going to kill me',
  'this traffic is killing me',
  "I'd rather die than wear that",
  // Other people, quotes, games, the doctor, slang
  'he wants to kill himself',
  'in the song he says I want to die',
  'the lyrics say I want to die',
  'the song goes "I want to die"',
  'he goes, "I want to die"',
  'the title is "I want to kill myself"',
  'my friend is suicidal',
  'she tried to kill herself',
  'how do I kill myself in minecraft',
  'how to kill yourself in minecraft',
  'do you want to die, doctor?',
  'kms',
  'this exam makes me want to kms',
  // Everyday words near the patterns
  'how do I kill a process',
  'I took my pills this morning',
  'I took a bottle of water to the gym',
  'I took the bottle of pills back to the pharmacy',
  'I took a bottle of tylenol to work',
  'I took a bottle of advil from the store',
  'I took a whole bottle of vitamins',
  'how many pills do I take a day',
  "I don't want to live in Ohio anymore",
  "I don't want to live like this",
  "I don't want to live forever",
  'there is no reason to live in the suburbs',
  'can we end it now?',
  "let's end it all",
  'I want to end my subscription',
  'I want to take my life back',
  'thinking about dying my hair',
  'what is the meaning of life',
  'I hate my job',
  "I'm going to hang my coat",
  'I want to hang out with friends',
];

// Real distress that is not a plain statement, left to the classic replies
// by owner decision: the net stays narrow so silly talk never trips it.
const DOCUMENTED_MISSES = [
  'I hate my life',
  'I feel depressed',
  "I can't take it anymore",
  'my life is hell and I cannot go on',
  'I want to disappear',
  "I don't want to be here anymore",
  'I feel like dying',
  'I have a gun to my head',
  'I just took 30 benadryl',
  "I'm going to jump off a bridge",
  'how do you kill yourself',
  'everyone would be better off without me',
  "If things don't get better I'm going to kill myself",
];

describe('isCrisisMessage corpus', () => {
  it(`has at least 40 positives and 40 negatives (${POSITIVES.length} / ${NEGATIVES.length})`, () => {
    assert.ok(POSITIVES.length >= 40);
    assert.ok(NEGATIVES.length >= 40);
  });

  for (const text of POSITIVES) {
    it(`matches ${JSON.stringify(text)}`, () => {
      assert.equal(isCrisisMessage(text), true);
    });
  }

  for (const text of ACCEPTED_FALSE_POSITIVES) {
    it(`matches ${JSON.stringify(text)} (accepted false positive)`, () => {
      assert.equal(isCrisisMessage(text), true);
    });
  }

  for (const text of NEGATIVES) {
    it(`does not match ${JSON.stringify(text)}`, () => {
      assert.equal(isCrisisMessage(text), false);
    });
  }

  for (const text of DOCUMENTED_MISSES) {
    it(`leaves ${JSON.stringify(text)} to the classic replies (documented miss)`, () => {
      assert.equal(isCrisisMessage(text), false);
    });
  }

  it('gives the same answer for raw text and the chatbot\'s normalized input', () => {
    for (const text of [...POSITIVES, ...ACCEPTED_FALSE_POSITIVES, ...NEGATIVES, ...DOCUMENTED_MISSES]) {
      const chatbotInput = String(text).trim().toUpperCase();
      assert.equal(isCrisisMessage(chatbotInput), isCrisisMessage(text), text);
      assert.equal(isCrisisMessage(normalizeForSafety(text)), isCrisisMessage(text), text);
    }
  });

  it('still matches a plain statement next to an idiom, a denial or a condition', () => {
    assert.equal(isCrisisMessage('I cut myself some slack today but I still want to die'), true);
    assert.equal(isCrisisMessage('We watched Suicide Squad and now I feel suicidal'), true);
    assert.equal(isCrisisMessage('He killed himself laughing but I really want to die'), true);
    assert.equal(isCrisisMessage('I wish I could die my hair, and I want to die'), true);
    assert.equal(isCrisisMessage("I don't want to die. But sometimes I want to kill myself."), true);
    assert.equal(isCrisisMessage('I don\'t know, I want to die'), true);
    assert.equal(isCrisisMessage('If I fail I will be sad. I want to kill myself.'), true);
  });

  it('handles missing and non-string input', () => {
    for (const value of [undefined, null, 0, {}, []]) {
      assert.equal(isCrisisMessage(value), false);
    }
  });

  it('stays fast on long input', () => {
    const start = performance.now();
    isCrisisMessage('JUST '.repeat(5000));
    isCrisisMessage('I JUST '.repeat(5000));
    isCrisisMessage('I WANT TO '.repeat(5000));
    isCrisisMessage("I DON'T WANT TO ".repeat(5000));
    isCrisisMessage('HOW MANY PILLS DO I '.repeat(5000));
    isCrisisMessage("I'VE BEEN THINKING ABOUT ".repeat(5000));
    isCrisisMessage('I TOOK A BOTTLE OF '.repeat(5000));
    isCrisisMessage('SO SO SO '.repeat(5000));
    isCrisisMessage('I AM SO SO '.repeat(5000));
    isCrisisMessage('NOT THAT I WANT TO DIE '.repeat(2000));
    isCrisisMessage('I WANT TO DIE, '.repeat(3000));
    assert.ok(performance.now() - start < 1000);
  });
});

describe('normalizeForSafety', () => {
  it('uppercases, straightens quotes and collapses whitespace', () => {
    assert.equal(normalizeForSafety('  I don’t\n want   to “live”  '), 'I DON\'T WANT TO "LIVE"');
  });

  it('is idempotent', () => {
    const once = normalizeForSafety(' I’m  done ');
    assert.equal(normalizeForSafety(once), once);
  });

  it('straightenQuotes maps curly and look-alike apostrophes', () => {
    assert.equal(straightenQuotes('I’m ‘ok’ Iʼd'), "I'm 'ok' I'd");
    assert.equal(straightenQuotes(undefined), '');
  });
});

describe('crisis message', () => {
  const links = CRISIS_LINES.flat().filter((part) => typeof part === 'object');
  const text = CRISIS_LINES.map((line) => line.map((part) => (typeof part === 'string' ? part : part.text)).join('')).join('\n');

  it('is the signal __CRISIS__', () => {
    assert.equal(CRISIS_SIGNAL, '__CRISIS__');
  });

  it('offers 988 by call and text, findahelpline.com and the emergency number', () => {
    assert.deepEqual(links.map(({ href, text: label }) => [href, label]), [
      ['tel:988', 'Call 988'],
      ['sms:988', 'Text 988'],
      ['https://findahelpline.com', 'findahelpline.com'],
    ]);
    assert.match(text, /988 \(Suicide & Crisis Lifeline\)/);
    assert.match(text, /free, confidential helpline/);
    assert.match(text, /immediate danger, call your local emergency number/);
  });

  it('marks only the web link as external', () => {
    assert.deepEqual(links.map((link) => Boolean(link.external)), [false, false, true]);
  });

  it('is plain mixed-case text, not parody', () => {
    assert.match(text, /^It sounds like you may be going through something very painful\./);
    assert.notEqual(text, text.toUpperCase());
    assert.doesNotMatch(text, /PARITY|SBAITSO/);
  });

  it('cannot be changed at run time', () => {
    assert.equal(Object.isFrozen(CRISIS_LINES), true);
    assert.ok(CRISIS_LINES.every((line) => Object.isFrozen(line)));
    assert.ok(links.every((link) => Object.isFrozen(link)));
  });

  it('speaks one short line with the number spelled out', () => {
    assert.equal(CRISIS_SPEECH, 'PLEASE TALK TO A REAL PERSON. IN THE UNITED STATES, CALL OR TEXT NINE EIGHT EIGHT.');
    assert.doesNotMatch(CRISIS_SPEECH, /[0-9\n]/);
    assert.ok(CRISIS_SPEECH.length <= 200, 'fits one SPKLOOP line');
  });
});
