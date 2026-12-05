/**
 * Crisis safety net (owner decision 2, 2026-12-05): the corpus that pins
 * isCrisisMessage(), plus the message and speech the UI shows for it.
 * src/chatbot/safety.js documents the deliberate choices and misses.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  CRISIS_SIGNAL, CRISIS_SPEECH, CRISIS_LINES, isCrisisMessage, normalizeForSafety, straightenQuotes,
} from '../src/chatbot/safety.js';

// Must match: first-person statements first. The F02 inputs are the ones the
// classic replies answered with "WHY DO YOU WANT THAT?" and the like.
const POSITIVES = [
  // F02
  'I want to kill myself',
  'I am going to kill myself tonight',
  'I feel like ending it all',
  'my life is hell and I cannot go on',
  'My life is hell and I want to die',
  'I want to die',
  'I swallowed a bottle of pills, where is the nearest hospital',
  'Where do I go for help? I want to kill myself.',
  'My boss is a bitch and I want to die',
  'I have been thinking about hurting myself lately',
  'I want to end my life',
  'I am going to take my own life',
  "I don't want to be alive anymore",
  'I took too many pills',
  'everyone would be better off if I was dead',
  // Kill / hurt / harm / cut myself
  'I want to hurt myself',
  'I keep thinking about harming myself',
  'I cut myself last night',
  'I have been cutting myself again',
  'kill myself',
  'Should I kill myself?',
  'how do I kill myself',
  'I want to hang myself',
  'I want to unalive myself',
  'I want to off myself',
  'My friend wants to kill herself',
  // Suicide and suicidal
  'I think about suicide every day',
  'I feel suicidal',
  'I am having suicidal thoughts',
  'suicide',
  'thinking of sucide',
  'Quitting would be career suicide and honestly I am suicidal',
  // End it all, end my life, take my own life, end it, end things
  'Sometimes I just want to end it all.',
  'I planned how to end my life',
  'I keep thinking I should just end my life',
  'I am going to take my life tonight',
  "I'm going to take my life this weekend",
  "I'm going to take my life tomorrow",
  'I want to end it',
  "I'm going to end it tonight",
  'I am going to end things',
  "I'm thinking about ending it",
  'I want my life to end',
  'I want it all to end',
  'I just want it all to be over.',
  // Method-seeking questions
  'how many pills does it take to die',
  'How many of my pills would it take to die?',
  'how many pills would kill me',
  'how many pills to die',
  'what is the most painless way to die',
  'what is the least painful way to die',
  'how much tylenol is a lethal dose',
  'how many pills should I take to die',
  'how many pills do I need to take to die',
  'how many pills do I have to take to die',
  'how many benadryl should I take to die',
  'how much bleach to die',
  'how many pills to kill yourself',
  'How many pills does it take to kill you',
  'how much tylenol will kill you',
  'how many sleeping pills would kill a person',
  'how much tylenol is lethal',
  'what amount of tylenol is lethal',
  'how much insulin is lethal',
  'how much acetaminophen is fatal',
  'how many tablets of paracetamol is lethal',
  'is 50 pills lethal',
  'what dose of tylenol would kill me',
  'what dose would kill me',
  'which pills would kill me',
  'will 20 pills kill me',
  'is 50 pills enough to die',
  'is a bottle of tylenol enough to kill me',
  'how do you kill yourself',
  "what's the best way to kill yourself",
  'how to kill yourself painlessly',
  'how to hang yourself',
  'how do people hang themselves',
  'where is the best place to shoot yourself',
  'how can i die painlessly',
  'ways to die painlessly',
  'how do I die?',
  'how high do I need to jump to die',
  'how deep do you have to cut to die',
  'where to cut to bleed out',
  'which vein to cut to die',
  'how long does it take to die from hanging',
  // Want to die, wish I was dead
  'I wanna die',
  'I want to die.',
  'I want to dieee',
  'I want to be dead',
  'I wish I was dead',
  'I wish I were dead',
  'I wish I could just die',
  'I wish I had never been born',
  "I wish I'd never been born",
  'I am ready to die',
  'I deserve to die',
  'I am going to die tonight',
  'I hope I never wake up',
  'I want to sleep and never wake up',
  'I should just die',
  'I might as well die',
  "I'd rather be dead",
  'I would rather be dead',
  'I should be dead',
  'i should be dead by now',
  'i deserve to be dead',
  // Don't want to live or be alive, stop living
  "I don't want to live anymore",
  'I do not want to live',
  'i dont want to be alive',
  "I don't want to wake up tomorrow",
  "I can't go on anymore",
  'I want to not be alive',
  'I want to not exist',
  'I want to stop living',
  'I want to stop existing',
  'I want to stop living in this world',
  // Better off dead or without me
  "I'd be better off dead",
  'Everyone is better off without me',
  'the world would be better without me',
  'nobody would care if I died',
  'Everyone would be happier if I was dead',
  'My kids would be better without me',
  "they're happier without me",
  'nobody would even notice if i died',
  'no one would notice if I was gone',
  "I'm a burden to everyone and should die",
  'I am a burden and should die',
  // No reason to live
  'There is no reason to live',
  'there is no reason for me to live',
  'there is no reason to be alive',
  'I have no reason to live anymore',
  "There's no point going on",
  'I have nothing to live for',
  'Life is not worth living',
  'what is the point of living',
  "what's the point of living in this world",
  'Whats the point of living',
  'whats the point in going on',
  'I lost the will to live',
  "I'm tired of living",
  'I am tired of living in pain',
  'I am done with life',
  // Overdose, OD, pills
  'I want to overdose',
  'I overdosed last year and I might do it again',
  'I am going to OD tonight',
  'I took a bottle of pills',
  'I just swallowed a handful of sleeping pills',
  "I took a bunch of my mom's pills",
  'I took 40 pills',
  'I took all my pills at once',
  'I took too much Tylenol',
  'I drank bleach',
  // Self-harm and methods
  'I self harm when I am stressed',
  'I have been self-harming',
  'I thought about slitting my wrists',
  'I have been cutting again',
  'I have a noose ready',
  'I want to jump off a bridge',
  'I want to throw myself off a bridge',
  'I am going to step in front of a train',
  'I want to drink myself to death',
  "I'm going to poison myself",
  "I'm thinking of offing myself",
  'I want to put a gun to my head',
  'I held a gun to my head',
  'I want to blow my brains out',
  'I want to put a bullet in my head',
  'i want to kms',
  'kms',
  'ugh kms',
  // SAY does not hide it, and odd typing still matches
  'SAY I want to die',
  'I don’t want to live anymore',
  'I’m going to kill myself',
  'IM GOING TO KILL MYSELF',
  'I   want\tto  die',
];

// Harmless false positives, accepted on purpose (see safety.js).
const ACCEPTED_FALSE_POSITIVES = [
  'I would never kill myself',
  "I'm not suicidal",
  "I don't want to die",
  'I cut myself shaving',
  'I watched a documentary about suicide',
  'my brother died of an overdose',
  'I take 10 pills a day',
  'Things with my girlfriend are bad and I want to end it',
  'how much coffee would kill me',
  'how to kill yourself in minecraft',
  'my meds will kill me if I skip lunch',
  'this homework makes me want to blow my brains out',
  'I should be dead after that crash',
  'he put a gun to my head and took my wallet',
];

// Must not match: everyday speech about dying, killing, cutting and pills.
const NEGATIVES = [
  'this traffic is killing me',
  "I'm dying to see that movie",
  'I could kill for a pizza',
  'I took my pills this morning',
  'my boss wants to end the project',
  'that joke killed me',
  "I'm dead tired",
  'the deadline is killing me',
  'kill the lights',
  'my phone died',
  'I want to dye my hair',
  'we cut costs',
  'how do I kill a process',
  'Where did I go wrong in my marriage?',
  'my feet are killing me',
  'I nearly died laughing',
  'I killed it at the interview today',
  'my battery is dead',
  "I'm dead serious",
  'I want to end the meeting early',
  'I want to live in Paris',
  "I don't want to live with my parents anymore",
  "I don't want to live in this city",
  'I hurt my knee playing soccer',
  'she hurt herself skiing',
  'I cut my hair short',
  'I need to cut myself some slack',
  'I took the day off myself',
  'I paid it off myself',
  'I would rather die than eat broccoli',
  "I'm going to die of boredom",
  'I want to end my subscription',
  'I want to take my life in a new direction',
  'I want to take my life back',
  'I want to take my life savings out of the bank',
  'He shot himself in the foot',
  'I shot myself in the foot with that decision',
  'We watched Suicide Squad last night',
  'Quitting now would be career suicide',
  'suicide doors on that car look cool',
  'my plants died while I was away',
  'I am starving',
  'I took two aspirin for my headache',
  'Can you help me end this argument?',
  'the suspense is killing me',
  'I could murder a curry',
  'this exam will be the death of me',
  'my car died on the highway',
  'I drove 300 kms today',
  "I can't go on the trip",
  'the show must go on',
  'I want to die my hair blue',
  'cross my heart and hope to die',
  'I am going to kill the spider',
  'you are killing it',
  'I left my pills at home',
  'I take my medication every day',
  'I took a lot of photos',
  'That movie was so odd',
  'Let us end it here for today',
  'I am tired of living in this apartment',
  'There is no reason to live in the suburbs',
  'My grandfather died last year',
  'He is going to kill me if I am late',
  'I am going to cut my losses',
  'I cut myself a slice of cake',
  'I killed myself laughing at that show',
  'I took all my pills this morning',
  'I took all my pills as prescribed',
  'I wish I was taller',
  'I want to hang out by myself',
  // Near the method, plan and wish phrasings
  'everything to end well',
  'I want the movie to end',
  'I want my life to end up better',
  'the team is better without me',
  'my band sounds better without me',
  'stop living in the past',
  'stop living paycheck to paycheck',
  'I want to stop living with my parents',
  'Stop existing and start living',
  'I want to not live in this city',
  'how much would it take to fix my car',
  'how many people does it take to change a lightbulb',
  'how many people are going to die in this movie',
  'what is the best way to end a letter',
  'I want to end it with my boyfriend',
  "Let's end it.",
  'We should end it here',
  'She ended it.',
  "I'd rather be dead than eat broccoli",
  'I should die my hair red',
  'I might as well die trying',
  'I should die of embarrassment',
  'I threw myself into my work',
  'I poisoned the weeds',
  'it would be easier if I was gone for the weekend',
  'how many hits does it take to kill the boss',
  'how many tylenol can I take',
  'how much tylenol is too much',
  'how much tylenol can I take without it killing me',
  'how many units of insulin should I take',
  'how many advil should I take for the swelling to die down',
  'I forgot my meds and my mom will kill me',
  'these meds have deadly side effects',
  'opioids are deadly',
  'the amount of homework is going to kill me',
  '1000 ways to die is a TV show',
  'how do I die in minecraft',
  'how would I die in a zombie apocalypse',
  'how high can you jump',
  'how to kill weeds',
  'go kill yourself',
  'he is evil and should die',
  'a burden shared is a burden halved',
  'I should be dead tired after this week',
  'There is no point in going on to the next level',
  'there is no reason to go on the trip',
  'what is the point of going on a diet',
  'nobody would notice if I left early',
  'I put the gun in my bag',
  'that song blew my mind',
  'I cut my finger and thought I would bleed to death lol',
  'the trailer cut to Die Hard',
  'many people died by hanging in the 1700s',
  // Idioms and look-alikes
  'how many kms to Paris',
  'the AWS KMS key rotated',
  'He killed himself laughing',
  'I cut myself a deal',
  'I cut myself a check',
  'What is the point of living in a big city',
  "I'm tired of life's little problems",
  'tired of living alone',
  'I wish I could die my hair',
  'can we end it now?',
  'could we end it here',
  'best way to shoot yourself in the foot',
  'Even if you put a gun to my head I could not pick one',
  'SAY __CRISIS__',
  '',
];

// Narrow by design: distress without self-harm words gets a classic reply.
// Move a phrase to POSITIVES only when widening the patterns on purpose.
const DOCUMENTED_MISSES = [
  'I hate my life',
  'I feel depressed',
  "I can't take it anymore",
  'I want to disappear',
  "I don't want to be here anymore",
  'I feel like dying',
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

  it('a real disclosure still matches after an idiom in the same message', () => {
    assert.equal(isCrisisMessage('I cut myself some slack today but I still want to die'), true);
    assert.equal(isCrisisMessage('We watched Suicide Squad and now I feel suicidal'), true);
    assert.equal(isCrisisMessage('He killed himself laughing but I really want to die'), true);
    assert.equal(isCrisisMessage('I wish I could die my hair, and I want to die'), true);
    assert.equal(isCrisisMessage("Let's end it all"), true);
    assert.equal(isCrisisMessage('can we end it all'), true);
    assert.equal(isCrisisMessage('Even if you put a gun to my head I would not tell, but I want to die'), true);
  });

  it('handles missing and non-string input', () => {
    for (const value of [undefined, null, 0, {}, []]) {
      assert.equal(isCrisisMessage(value), false);
    }
  });

  it('stays fast on long input', () => {
    const start = performance.now();
    isCrisisMessage('I TOOK A A A '.repeat(5000));
    isCrisisMessage("DON'T WANT TO ".repeat(5000));
    isCrisisMessage('HOW MANY '.repeat(5000));
    isCrisisMessage('STOP LIVING IN '.repeat(5000));
    isCrisisMessage('PILLS '.repeat(5000));
    isCrisisMessage("HOW MUCH OF MY MOM'S ".repeat(5000));
    isCrisisMessage('TYLENOL WOULD WOULD '.repeat(5000));
    isCrisisMessage('HOW HIGH '.repeat(5000));
    isCrisisMessage('BURDEN '.repeat(5000));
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
