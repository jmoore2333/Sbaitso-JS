/**
 * Text-to-Phoneme Parser for Dr. Sbaitso TTS
 *
 * Converts English text into phoneme sequences using the
 * SmoothTalker phoneme notation extracted from SBTALKER.EXE.
 *
 * The parser works in two stages:
 * 1. Tokenize input text into words and punctuation
 * 2. Convert each word to phonemes using exception dictionary + rules
 *
 * @module tts/parser
 */

import { EXCEPTIONS, RULES, CHAR_FLAGS } from './rules.js';

/**
 * Parse text into phoneme sequence
 *
 * @param {string} text - Input text to convert
 * @returns {string[]} Array of phoneme tokens
 *
 * @example
 * parse('Hello world')
 * // Returns: ['h', 'EH', 'l', 'OW', ' ', 'w', 'ER', 'l', 'd']
 */
export function parse(text) {
  const tokens = tokenize(text);
  const phonemes = [];

  for (const token of tokens) {
    if (token.type === 'word') {
      const wordPhonemes = wordToPhonemes(token.value);
      phonemes.push(...wordPhonemes);
    } else if (token.type === 'space') {
      phonemes.push(' ');
    } else if (token.type === 'punctuation') {
      // Add pause markers for punctuation
      if (token.value === '.' || token.value === '!' || token.value === '?') {
        phonemes.push('|');  // Long pause
      } else if (token.value === ',' || token.value === ':' || token.value === ';') {
        phonemes.push(',');  // Short pause
      }
    }
  }

  return phonemes;
}

/**
 * Tokenize text into words, spaces, and punctuation
 *
 * @param {string} text - Input text
 * @returns {Array<{type: string, value: string}>} Array of tokens
 */
export function tokenize(text) {
  const tokens = [];
  let current = '';
  let currentType = null;

  for (const char of text) {
    const type = getCharType(char);

    if (type !== currentType && current) {
      tokens.push({ type: currentType, value: current });
      current = '';
    }

    current += char;
    currentType = type;
  }

  if (current) {
    tokens.push({ type: currentType, value: current });
  }

  return tokens;
}

/**
 * Get the type of a character
 *
 * @param {string} char - Single character
 * @returns {string} 'word', 'space', 'punctuation', or 'number'
 */
function getCharType(char) {
  if (/[a-zA-Z]/.test(char)) return 'word';
  if (/[0-9]/.test(char)) return 'number';
  if (/\s/.test(char)) return 'space';
  return 'punctuation';
}

/**
 * Convert a word to phoneme sequence
 *
 * First checks the exception dictionary, then applies rules.
 *
 * @param {string} word - Input word
 * @returns {string[]} Array of phoneme tokens
 */
export function wordToPhonemes(word) {
  const lowerWord = word.toLowerCase();

  // Check exception dictionary first
  if (EXCEPTIONS[lowerWord]) {
    return parsePhonemeNotation(EXCEPTIONS[lowerWord]);
  }

  // Apply rules letter by letter
  return applyRules(lowerWord);
}

/**
 * Parse a phoneme notation string into individual tokens
 *
 * Phoneme notation uses:
 * - Uppercase pairs for phoneme codes (AA, AE, etc.)
 * - Lowercase for literal consonants (b, d, k, etc.)
 * - Space for word boundaries
 *
 * @param {string} notation - Phoneme notation string
 * @returns {string[]} Array of phoneme tokens
 */
export function parsePhonemeNotation(notation) {
  const tokens = [];
  let i = 0;

  while (i < notation.length) {
    const char = notation[i];

    // Check for two-letter uppercase phoneme code
    if (i + 1 < notation.length) {
      const pair = notation.substring(i, i + 2);
      if (/^[A-Z]{2}$/.test(pair)) {
        tokens.push(pair);
        i += 2;
        continue;
      }
    }

    // Single character (lowercase consonant or space)
    if (char === ' ') {
      tokens.push(' ');
    } else if (/[a-z]/.test(char)) {
      tokens.push(char);
    }
    // Skip other characters (stress markers, etc.)

    i++;
  }

  return tokens;
}

/**
 * Apply pronunciation rules to a word
 *
 * @param {string} word - Lowercase word
 * @returns {string[]} Array of phoneme tokens
 */
function applyRules(word) {
  const phonemes = [];
  let i = 0;

  while (i < word.length) {
    const char = word[i].toUpperCase();
    const remaining = word.substring(i).toUpperCase();

    // Get rules for this letter
    const letterRules = RULES[char];

    if (letterRules) {
      let matched = false;

      // Try each rule in order
      for (const [pattern, replacement] of letterRules) {
        if (remaining.startsWith(pattern)) {
          // Rule matched - add the replacement phonemes
          const replacementPhonemes = parsePhonemeNotation(replacement);
          phonemes.push(...replacementPhonemes);
          i += pattern.length;
          matched = true;
          break;
        }
      }

      if (!matched) {
        // No rule matched - skip the character
        i++;
      }
    } else {
      // No rules for this character - skip it
      i++;
    }
  }

  return phonemes;
}

/**
 * Convert a number to phoneme sequence
 *
 * @param {string|number} num - Number to convert
 * @returns {string[]} Array of phoneme tokens
 */
export function numberToPhonemes(num) {
  const str = String(num);

  // Check if it's in the exception dictionary
  if (EXCEPTIONS[str]) {
    return parsePhonemeNotation(EXCEPTIONS[str]);
  }

  // Otherwise, spell out digit by digit
  const phonemes = [];
  for (const digit of str) {
    if (EXCEPTIONS[digit]) {
      phonemes.push(...parsePhonemeNotation(EXCEPTIONS[digit]));
      phonemes.push(' ');
    }
  }

  return phonemes;
}

/**
 * Format phoneme sequence for display
 *
 * @param {string[]} phonemes - Array of phoneme tokens
 * @returns {string} Formatted string
 */
export function formatPhonemes(phonemes) {
  return phonemes.join('');
}

export default { parse, tokenize, wordToPhonemes, parsePhonemeNotation, numberToPhonemes, formatPhonemes };
