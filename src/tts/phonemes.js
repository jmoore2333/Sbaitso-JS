/**
 * Phoneme Definitions for Dr. Sbaitso TTS
 *
 * Contains formant synthesis parameters for each phoneme code
 * extracted from SBTALKER.EXE. Parameters based on standard
 * American English formant values adjusted for the characteristic
 * SmoothTalker/Dr. Sbaitso voice quality.
 *
 * @module tts/phonemes
 */

/**
 * Sample rate for audio generation
 * Matches vintage TTS quality while being Web Audio compatible
 */
export const SAMPLE_RATE = 22050;

/**
 * Frames per second for synthesis
 * Higher = smoother but more computation
 */
export const FRAMES_PER_SECOND = 88;

/**
 * Default pitch for male voice (Hz)
 */
export const DEFAULT_PITCH = 100;

/**
 * Phoneme type constants
 */
export const PhonemeType = {
  VOWEL: 'vowel',
  DIPHTHONG: 'diphthong',
  STOP: 'stop',
  FRICATIVE: 'fricative',
  AFFRICATE: 'affricate',
  NASAL: 'nasal',
  LIQUID: 'liquid',
  GLIDE: 'glide',
  GLOTTAL: 'glottal',
  PAUSE: 'pause',
};

/**
 * Phoneme definitions with formant synthesis parameters
 *
 * Each phoneme has:
 * - type: phoneme category
 * - f1, f2, f3: formant frequencies in Hz
 * - a1, a2, a3: formant amplitudes (0-15)
 * - duration: default duration in milliseconds
 * - voiced: whether the sound uses glottal pulses
 * - noise: noise type for fricatives ('high', 'mid', 'low', or null)
 *
 * For diphthongs, f1End/f2End specify the ending formant values
 */
export const PHONEMES = {
  // === VOWELS ===

  // IY as in "beat"
  IY: {
    type: PhonemeType.VOWEL,
    f1: 270, f2: 2290, f3: 3010,
    a1: 15, a2: 12, a3: 8,
    duration: 80,
    voiced: true,
  },

  // IH as in "bit"
  IH: {
    type: PhonemeType.VOWEL,
    f1: 390, f2: 1990, f3: 2550,
    a1: 14, a2: 11, a3: 7,
    duration: 60,
    voiced: true,
  },

  // IX - reduced vowel as in "roses"
  IX: {
    type: PhonemeType.VOWEL,
    f1: 390, f2: 1800, f3: 2500,
    a1: 10, a2: 8, a3: 5,
    duration: 40,
    voiced: true,
  },

  // EH as in "bed"
  EH: {
    type: PhonemeType.VOWEL,
    f1: 530, f2: 1840, f3: 2480,
    a1: 15, a2: 12, a3: 8,
    duration: 70,
    voiced: true,
  },

  // AE as in "cat"
  AE: {
    type: PhonemeType.VOWEL,
    f1: 660, f2: 1720, f3: 2410,
    a1: 15, a2: 12, a3: 8,
    duration: 80,
    voiced: true,
  },

  // AA as in "father"
  AA: {
    type: PhonemeType.VOWEL,
    f1: 730, f2: 1090, f3: 2440,
    a1: 15, a2: 10, a3: 6,
    duration: 90,
    voiced: true,
  },

  // AH as in "but"
  AH: {
    type: PhonemeType.VOWEL,
    f1: 640, f2: 1190, f3: 2390,
    a1: 14, a2: 10, a3: 6,
    duration: 60,
    voiced: true,
  },

  // AO as in "caught"
  AO: {
    type: PhonemeType.VOWEL,
    f1: 570, f2: 840, f3: 2410,
    a1: 15, a2: 9, a3: 5,
    duration: 80,
    voiced: true,
  },

  // AX - schwa as in "about"
  AX: {
    type: PhonemeType.VOWEL,
    f1: 490, f2: 1350, f3: 1690,
    a1: 10, a2: 8, a3: 5,
    duration: 40,
    voiced: true,
  },

  // UH as in "book"
  UH: {
    type: PhonemeType.VOWEL,
    f1: 440, f2: 1020, f3: 2240,
    a1: 14, a2: 9, a3: 5,
    duration: 60,
    voiced: true,
  },

  // UW as in "boot"
  UW: {
    type: PhonemeType.VOWEL,
    f1: 300, f2: 870, f3: 2240,
    a1: 15, a2: 9, a3: 5,
    duration: 90,
    voiced: true,
  },

  // UI - variant of UW
  UI: {
    type: PhonemeType.VOWEL,
    f1: 300, f2: 870, f3: 2240,
    a1: 15, a2: 9, a3: 5,
    duration: 80,
    voiced: true,
  },

  // ER as in "her"
  ER: {
    type: PhonemeType.VOWEL,
    f1: 490, f2: 1350, f3: 1690,
    a1: 14, a2: 10, a3: 8,
    duration: 100,
    voiced: true,
  },

  // === DIPHTHONGS ===

  // EY as in "say"
  EY: {
    type: PhonemeType.DIPHTHONG,
    f1: 530, f2: 1840, f3: 2480,
    f1End: 270, f2End: 2290, f3End: 3010,
    a1: 15, a2: 12, a3: 8,
    duration: 120,
    voiced: true,
  },

  // AY as in "bite"
  AY: {
    type: PhonemeType.DIPHTHONG,
    f1: 730, f2: 1090, f3: 2440,
    f1End: 270, f2End: 2290, f3End: 3010,
    a1: 15, a2: 11, a3: 7,
    duration: 140,
    voiced: true,
  },

  // OY as in "boy"
  OY: {
    type: PhonemeType.DIPHTHONG,
    f1: 570, f2: 840, f3: 2410,
    f1End: 270, f2End: 2290, f3End: 3010,
    a1: 15, a2: 10, a3: 6,
    duration: 140,
    voiced: true,
  },

  // AW as in "how"
  AW: {
    type: PhonemeType.DIPHTHONG,
    f1: 730, f2: 1090, f3: 2440,
    f1End: 300, f2End: 870, f3End: 2240,
    a1: 15, a2: 10, a3: 6,
    duration: 140,
    voiced: true,
  },

  // OW as in "go"
  OW: {
    type: PhonemeType.DIPHTHONG,
    f1: 570, f2: 840, f3: 2410,
    f1End: 300, f2End: 870, f3End: 2240,
    a1: 15, a2: 10, a3: 6,
    duration: 120,
    voiced: true,
  },

  // === STOPS ===

  // Voiceless stops (p, t, k)
  PX: {
    type: PhonemeType.STOP,
    f1: 400, f2: 1100, f3: 2150,
    a1: 0, a2: 0, a3: 0,
    duration: 90,
    voiced: false,
    burstDuration: 10,
  },

  TX: {
    type: PhonemeType.STOP,
    f1: 400, f2: 1600, f3: 2600,
    a1: 0, a2: 0, a3: 0,
    duration: 80,
    voiced: false,
    burstDuration: 15,
  },

  KX: {
    type: PhonemeType.STOP,
    f1: 400, f2: 2300, f3: 3000,
    a1: 0, a2: 0, a3: 0,
    duration: 90,
    voiced: false,
    burstDuration: 20,
  },

  // DX - flap as in "butter"
  DX: {
    type: PhonemeType.STOP,
    f1: 400, f2: 1600, f3: 2600,
    a1: 8, a2: 6, a3: 4,
    duration: 30,
    voiced: true,
    burstDuration: 5,
  },

  // === FRICATIVES ===

  // TH as in "think" (voiceless dental)
  TH: {
    type: PhonemeType.FRICATIVE,
    f1: 0, f2: 0, f3: 0,
    a1: 0, a2: 0, a3: 0,
    duration: 90,
    voiced: false,
    noise: 'mid',
    noiseAmp: 8,
  },

  // DH as in "this" (voiced dental)
  DH: {
    type: PhonemeType.FRICATIVE,
    f1: 400, f2: 1600, f3: 2600,
    a1: 6, a2: 5, a3: 4,
    duration: 60,
    voiced: true,
    noise: 'mid',
    noiseAmp: 5,
  },

  // SH as in "she"
  SH: {
    type: PhonemeType.FRICATIVE,
    f1: 0, f2: 0, f3: 0,
    a1: 0, a2: 0, a3: 0,
    duration: 100,
    voiced: false,
    noise: 'high',
    noiseAmp: 12,
    noiseFreq: 4000,
  },

  // ZH as in "measure"
  ZH: {
    type: PhonemeType.FRICATIVE,
    f1: 300, f2: 1900, f3: 2600,
    a1: 5, a2: 4, a3: 3,
    duration: 80,
    voiced: true,
    noise: 'high',
    noiseAmp: 8,
    noiseFreq: 3500,
  },

  // === AFFRICATES ===

  // CH as in "cheese"
  CH: {
    type: PhonemeType.AFFRICATE,
    f1: 0, f2: 0, f3: 0,
    a1: 0, a2: 0, a3: 0,
    duration: 120,
    voiced: false,
    noise: 'high',
    noiseAmp: 12,
    burstDuration: 20,
  },

  // JH as in "judge"
  JH: {
    type: PhonemeType.AFFRICATE,
    f1: 300, f2: 1900, f3: 2600,
    a1: 5, a2: 4, a3: 3,
    duration: 100,
    voiced: true,
    noise: 'high',
    noiseAmp: 8,
    burstDuration: 15,
  },

  // === NASALS ===

  // NG as in "sing"
  NG: {
    type: PhonemeType.NASAL,
    f1: 480, f2: 2520, f3: 3100,
    a1: 12, a2: 3, a3: 2,
    duration: 70,
    voiced: true,
    nasal: true,
  },

  // === PAUSES ===

  // Short pause (comma)
  ',': {
    type: PhonemeType.PAUSE,
    duration: 150,
    voiced: false,
  },

  // Long pause (period)
  '|': {
    type: PhonemeType.PAUSE,
    duration: 300,
    voiced: false,
  },

  // Word boundary
  ' ': {
    type: PhonemeType.PAUSE,
    duration: 50,
    voiced: false,
  },
};

/**
 * Consonant phonemes (lowercase letters)
 * These are simplified consonants that blend with adjacent vowels
 */
export const CONSONANTS = {
  // Stops
  'p': { ...PHONEMES.PX, duration: 80 },
  'b': { ...PHONEMES.PX, voiced: true, a1: 6, a2: 5, a3: 4, duration: 60 },
  't': { ...PHONEMES.TX, duration: 70 },
  'd': { ...PHONEMES.TX, voiced: true, a1: 6, a2: 5, a3: 4, duration: 50 },
  'k': { ...PHONEMES.KX, duration: 80 },
  'g': { ...PHONEMES.KX, voiced: true, a1: 6, a2: 5, a3: 4, duration: 60 },

  // Fricatives
  'f': {
    type: PhonemeType.FRICATIVE,
    f1: 0, f2: 0, f3: 0, a1: 0, a2: 0, a3: 0,
    duration: 80, voiced: false, noise: 'high', noiseAmp: 10, noiseFreq: 5000,
  },
  'v': {
    type: PhonemeType.FRICATIVE,
    f1: 300, f2: 1100, f3: 2200, a1: 5, a2: 4, a3: 3,
    duration: 60, voiced: true, noise: 'high', noiseAmp: 6, noiseFreq: 4500,
  },
  's': {
    type: PhonemeType.FRICATIVE,
    f1: 0, f2: 0, f3: 0, a1: 0, a2: 0, a3: 0,
    duration: 100, voiced: false, noise: 'high', noiseAmp: 14, noiseFreq: 6000,
  },
  'z': {
    type: PhonemeType.FRICATIVE,
    f1: 300, f2: 1800, f3: 2500, a1: 5, a2: 4, a3: 3,
    duration: 70, voiced: true, noise: 'high', noiseAmp: 8, noiseFreq: 5500,
  },
  'h': {
    type: PhonemeType.GLOTTAL,
    f1: 500, f2: 1500, f3: 2500, a1: 3, a2: 3, a3: 3,
    duration: 50, voiced: false, noise: 'low', noiseAmp: 6,
  },

  // Nasals
  'm': {
    type: PhonemeType.NASAL,
    f1: 480, f2: 1270, f3: 2130, a1: 12, a2: 4, a3: 3,
    duration: 70, voiced: true, nasal: true,
  },
  'n': {
    type: PhonemeType.NASAL,
    f1: 480, f2: 1340, f3: 2470, a1: 12, a2: 4, a3: 3,
    duration: 70, voiced: true, nasal: true,
  },

  // Liquids
  'l': {
    type: PhonemeType.LIQUID,
    f1: 310, f2: 1050, f3: 2880, a1: 12, a2: 8, a3: 5,
    duration: 60, voiced: true,
  },
  'r': {
    type: PhonemeType.LIQUID,
    f1: 310, f2: 1060, f3: 1380, a1: 11, a2: 8, a3: 7,
    duration: 60, voiced: true,
  },

  // Glides
  'w': {
    type: PhonemeType.GLIDE,
    f1: 300, f2: 610, f3: 2200, a1: 13, a2: 9, a3: 5,
    duration: 50, voiced: true,
  },
  'y': {
    type: PhonemeType.GLIDE,
    f1: 270, f2: 2290, f3: 3010, a1: 13, a2: 10, a3: 6,
    duration: 50, voiced: true,
  },
  'j': {
    type: PhonemeType.GLIDE,
    f1: 270, f2: 2290, f3: 3010, a1: 13, a2: 10, a3: 6,
    duration: 50, voiced: true,
  },
};

/**
 * Get phoneme parameters by code
 *
 * @param {string} code - Phoneme code (AA, AE, etc.) or consonant letter
 * @returns {Object|null} Phoneme parameters or null if not found
 */
export function getPhoneme(code) {
  // Check uppercase phoneme codes first
  if (PHONEMES[code]) {
    return { code, ...PHONEMES[code] };
  }

  // Check lowercase consonants
  const lower = code.toLowerCase();
  if (CONSONANTS[lower]) {
    return { code: lower, ...CONSONANTS[lower] };
  }

  return null;
}

/**
 * Check if a code is a valid phoneme
 *
 * @param {string} code - Code to check
 * @returns {boolean} True if valid phoneme
 */
export function isPhoneme(code) {
  return PHONEMES[code] !== undefined || CONSONANTS[code.toLowerCase()] !== undefined;
}

export default { PHONEMES, CONSONANTS, getPhoneme, isPhoneme, SAMPLE_RATE, FRAMES_PER_SECOND, DEFAULT_PITCH, PhonemeType };
