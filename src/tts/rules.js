/**
 * Text-to-Phoneme Rules for Dr. Sbaitso TTS
 *
 * These rules convert English text to phoneme sequences using the
 * SmoothTalker phoneme codes extracted from SBTALKER.EXE.
 *
 * Rule format: [pattern, replacement]
 * Pattern syntax:
 *   - Letters in the pattern are matched literally
 *   - Uppercase in replacement = phoneme codes (AA, AE, etc.)
 *   - Lowercase in replacement = literal consonant sounds
 *   - Context markers:
 *     # = word boundary
 *     ^ = one or more consonants
 *     . = one or more vowels
 *     : = zero or more consonants
 *
 * Based on analysis of SBTALKER.EXE phoneme codes:
 * AA AH AX AY AE EH AW EY AO DH DX OY ZH UH OW IH IX IY UW TH TX SH KX PX ER NG UI CH JH
 *
 * @module tts/rules
 */

/**
 * SmoothTalker phoneme codes with IPA equivalents
 * Extracted from SBTALKER.EXE at offset 0xCC34
 */
export const PHONEME_CODES = {
  // Vowels
  AA: { ipa: 'ɑ', example: 'father' },
  AE: { ipa: 'æ', example: 'cat' },
  AH: { ipa: 'ʌ', example: 'but' },
  AO: { ipa: 'ɔ', example: 'caught' },
  AW: { ipa: 'aʊ', example: 'how' },
  AX: { ipa: 'ə', example: 'about' },  // schwa
  AY: { ipa: 'aɪ', example: 'bite' },
  EH: { ipa: 'ɛ', example: 'bed' },
  ER: { ipa: 'ɝ', example: 'her' },
  EY: { ipa: 'eɪ', example: 'say' },
  IH: { ipa: 'ɪ', example: 'bit' },
  IX: { ipa: 'ɨ', example: 'roses' },  // reduced
  IY: { ipa: 'i', example: 'beat' },
  OW: { ipa: 'oʊ', example: 'go' },
  OY: { ipa: 'ɔɪ', example: 'boy' },
  UH: { ipa: 'ʊ', example: 'book' },
  UW: { ipa: 'u', example: 'boot' },
  UI: { ipa: 'u', example: 'suit' },  // variant

  // Consonants
  CH: { ipa: 'tʃ', example: 'cheese' },
  DH: { ipa: 'ð', example: 'this' },
  DX: { ipa: 'ɾ', example: 'ladder' },  // flap
  JH: { ipa: 'dʒ', example: 'judge' },
  KX: { ipa: 'k', example: 'kit' },  // variant
  NG: { ipa: 'ŋ', example: 'sing' },
  PX: { ipa: 'p', example: 'pit' },  // variant
  SH: { ipa: 'ʃ', example: 'she' },
  TH: { ipa: 'θ', example: 'think' },
  TX: { ipa: 'ɾ', example: 'butter' },  // flap
  ZH: { ipa: 'ʒ', example: 'measure' },
};

/**
 * Exception dictionary - words with irregular pronunciations
 * Extracted from SBTALKER.EXE
 */
export const EXCEPTIONS = {
  // Numbers (cardinal)
  '0': 'zIHrOW',
  '1': 'wAHn',
  '2': 'tUW',
  '3': 'THrIY',
  '4': 'fAOr',
  '5': 'fAYv',
  '6': 'sIHks',
  '7': 'sEHvIXn',
  '8': 'EYt',
  '9': 'nAAyn',
  '10': 'tEHn',
  '11': 'IXlEHvIXn',
  '12': 'twEHlv',
  '13': 'THERtIYn',
  '14': 'fAOrtIYn',
  '15': 'fIHftIYn',
  '16': 'sIHkstIYn',
  '17': 'sEHvIXntIYn',
  '18': 'EYtIYn',
  '19': 'nAAyntIYn',
  '20': 'twEHntIY',
  '30': 'THERtIY',
  '40': 'fAOrtIY',
  '50': 'fIHftIY',
  '60': 'sIHkstIY',
  '70': 'sEHvIXntIY',
  '80': 'EYtIY',
  '90': 'nAAyntIY',
  '100': 'wAHn hAHndrIXd',
  '1000': 'wAHn THAWzAXnd',

  // Months
  'january': 'jAEnyUHEHrIY',
  'february': 'fEHbyUHEHrIY',
  'march': 'mAArCH',
  'april': 'EYprAXl',
  'may': 'mEY',
  'june': 'jUWn',
  'july': 'jAXlAY',
  'august': 'AOgAXst',
  'september': 'sIXptEHmbER',
  'october': 'AAktOWbER',
  'november': 'nOWvEHmbER',
  'december': 'dIXsEHmbER',

  // Common words with irregular pronunciations
  'the': 'DHAX',
  'a': 'AX',
  'an': 'AEn',
  'and': 'AEnd',
  'or': 'AOr',
  'of': 'AXv',
  'to': 'tUW',
  'in': 'IHn',
  'is': 'IHz',
  'it': 'IHt',
  'you': 'yUW',
  'i': 'AY',
  'am': 'AEm',
  'are': 'AAr',
  'was': 'wAHz',
  'were': 'wER',
  'be': 'bIY',
  'been': 'bIHn',
  'have': 'hAEv',
  'has': 'hAEz',
  'had': 'hAEd',
  'do': 'dUW',
  'does': 'dAHz',
  'did': 'dIHd',
  'will': 'wIHl',
  'would': 'wUHd',
  'could': 'kUHd',
  'should': 'SHUHd',
  'what': 'wAHt',
  'where': 'wEHr',
  'when': 'wEHn',
  'why': 'wAY',
  'how': 'hAW',
  'who': 'hUW',
  'which': 'wIHCH',
  'this': 'DHIHs',
  'that': 'DHAEt',
  'these': 'DHIYz',
  'those': 'DHOWz',
  'there': 'DHEHr',
  'here': 'hIYr',
  'not': 'nAAt',
  'no': 'nOW',
  'yes': 'yEHs',
  'one': 'wAHn',
  'two': 'tUW',
  'three': 'THrIY',
  'four': 'fAOr',
  'five': 'fAYv',
  'hello': 'hEHlOW',
  'doctor': 'dAAktER',
  'sbaitso': 'sbAYtsOW',

  // Misc words from SBTALKER.EXE
  'dollar': 'dAAlER',
  'dollars': 'dAAlERz',
  'cent': 'sEHnt',
  'cents': 'sEHnts',
  'point': 'pOYnt',
  'percent': 'pERsEHnt',
};

/**
 * Pronunciation rules for English text
 * Format: [pattern, phoneme_output]
 *
 * Patterns are applied in order; first match wins.
 * Rules are grouped by starting letter for efficiency.
 */
export const RULES = {
  // Vowel A rules
  'A': [
    ['AI', 'EY'],        // rain, pain
    ['AY', 'EY'],        // day, say
    ['AU', 'AO'],        // caught, taught
    ['AW', 'AO'],        // law, saw
    ['ARE', 'EHr'],      // care, bare
    ['A', 'AE'],         // default: cat, bat
  ],

  // Vowel E rules
  'E': [
    ['EE', 'IY'],        // see, tree
    ['EA', 'IY'],        // eat, beat
    ['EI', 'IY'],        // receive
    ['EW', 'yUW'],       // new, few
    ['ERE', 'IYr'],      // here, mere
    ['ER', 'ER'],        // her, fern
    ['E', 'EH'],         // default: bed, red
  ],

  // Vowel I rules
  'I': [
    ['IGH', 'AY'],       // high, light
    ['IE', 'IY'],        // field, piece
    ['IR', 'ER'],        // bird, first
    ['I', 'IH'],         // default: bit, sit
  ],

  // Vowel O rules
  'O': [
    ['OO', 'UW'],        // moon, soon
    ['OU', 'AW'],        // out, about
    ['OW', 'OW'],        // know, show
    ['OI', 'OY'],        // oil, coin
    ['OY', 'OY'],        // boy, toy
    ['OR', 'AOr'],       // for, more
    ['O', 'AA'],         // default: hot, not
  ],

  // Vowel U rules
  'U': [
    ['UR', 'ER'],        // burn, turn
    ['U', 'AH'],         // default: but, cup
  ],

  // Consonant rules
  'B': [['B', 'b']],
  'C': [
    ['CH', 'CH'],        // chair, cheese
    ['CI', 'sIH'],       // city
    ['CE', 'sEH'],       // cent
    ['CK', 'k'],         // back, pick
    ['C', 'k'],          // default: cat, cup
  ],
  'D': [['D', 'd']],
  'F': [['F', 'f']],
  'G': [
    ['GH', ''],          // silent in through, though
    ['G', 'g'],          // default: go, get
  ],
  'H': [['H', 'h']],
  'J': [['J', 'JH']],
  'K': [
    ['KN', 'n'],         // know, knee
    ['K', 'k'],          // default: key, kit
  ],
  'L': [['L', 'l']],
  'M': [['M', 'm']],
  'N': [
    ['NG', 'NG'],        // sing, ring
    ['N', 'n'],          // default: no, not
  ],
  'P': [
    ['PH', 'f'],         // phone, photo
    ['P', 'p'],          // default: pen, pot
  ],
  'Q': [['QU', 'kw']],   // queen, quick
  'R': [['R', 'r']],
  'S': [
    ['SH', 'SH'],        // she, ship
    ['SS', 's'],         // miss, pass
    ['S', 's'],          // default: sun, set
  ],
  'T': [
    ['TH', 'TH'],        // think, three
    ['TION', 'SHAXn'],   // nation, station
    ['T', 't'],          // default: top, ten
  ],
  'V': [['V', 'v']],
  'W': [
    ['WH', 'w'],         // what, where
    ['WR', 'r'],         // write, wrong
    ['W', 'w'],          // default: we, will
  ],
  'X': [['X', 'ks']],    // box, fox
  'Y': [
    ['Y', 'y'],          // yes, you (consonant)
  ],
  'Z': [['Z', 'z']],
};

/**
 * Character flags for rule matching
 */
export const CHAR_FLAGS = {
  VOWEL: 'AEIOU',
  CONSONANT: 'BCDFGHJKLMNPQRSTVWXYZ',
  VOICED: 'BDGJLMNRVWZ',
  SIBILANT: 'SZXJCH',
};

export default { PHONEME_CODES, EXCEPTIONS, RULES, CHAR_FLAGS };
