# SAY Command Research (ORIGINAL)

## Test Environment
- Source: Original Dr. Sbaitso v2.20
- Date: 2026-01-21
- Software: Sound Blaster DR SBAITSO version 2.20
- Copyright: Creative Labs, Inc. 1992

## Findings

### SAY HELLO
**Input:** SAY HELLO
**Output:** HELLO
**Special behavior:** None - speaks the word literally using text-to-speech

---

### SAY GOODBYE
**Input:** SAY GOODBYE
**Output:** GOODBYE
**Special behavior:** None - speaks the word literally using text-to-speech

---

### SAY DOCTOR
**Input:** SAY DOCTOR
**Output:** DOCTOR
**Special behavior:** None - speaks the word literally using text-to-speech

---

### SAY PARITY
**Input:** SAY PARITY
**Output:** Multiple "PARITY ERR ... [number] ???" messages, then "PARITY ERR ... RECOVERED", then "PARITY"
**Special behavior:** YES - EASTER EGG! This triggers a famous special effect:
1. The screen fills with fake "parity error" messages with random numbers:
   - PARITY ERR ... 14581 ???
   - PARITY ERR ... 43625 ???
   - PARITY ERR ... 20012 ???
   - PARITY ERR ... 44044 ???
   - PARITY ERR ... 81119 ???
   - PARITY ERR ... 36124 ???
   - PARITY ERR ... 91173 ???
   - PARITY ERR ... 9589 ???
   - PARITY ERR ... 72402 ???
   - PARITY ERR ... 23531 ???
   - PARITY ERR ... 70187 ???
   - PARITY ERR ... 73841 ???
   - PARITY ERR ... 764 ???
   - PARITY ERR ... 91 ???
   - PARITY ERR ... 80570 ???
2. Then displays: PARITY ERR ... RECOVERED
3. Finally speaks "PARITY"

This is a classic Sound Blaster demo easter egg that simulates a computer hardware failure (parity error in RAM) before "recovering" and speaking the word. The numbers appear to be randomly generated each time.

---

### SAY TEST
**Input:** SAY TEST
**Output:** TEST
**Special behavior:** None - speaks the word literally using text-to-speech

---

### SAY 123
**Input:** SAY 123
**Output:** 123
**Special behavior:** None - speaks the numbers literally (likely as "one two three" via TTS)

---

### SAY SBAITSO
**Input:** SAY SBAITSO
**Output:** SBAITSO
**Special behavior:** None - speaks "sbaitso" literally using text-to-speech

---

### SAY A
**Input:** SAY A
**Output:** A
**Special behavior:** None - speaks the single letter literally using text-to-speech

---

### SAY (empty)
**Input:** SAY
**Output:** SOMETHING IS WRONG HERE
**Special behavior:** YES - Error handling! When SAY is used without any argument, Dr. Sbaitso responds with "SOMETHING IS WRONG HERE" indicating that the command requires an argument.

---

## Summary

### General SAY Command Behavior
- The SAY command is a direct text-to-speech command
- It speaks whatever text follows "SAY" literally
- Works with words, numbers, single letters, and made-up words
- The command is case-insensitive (input shown as lowercase, output displayed as uppercase)

### Special/Easter Egg Words
| Word | Behavior |
|------|----------|
| PARITY | Triggers fake parity error sequence with random numbers, then "RECOVERED", then speaks the word |

### Error Handling
| Input | Response |
|-------|----------|
| SAY (nothing) | "SOMETHING IS WRONG HERE" |

### Key Observations
1. **SAY speaks literally:** Unlike conversational input which triggers AI-style responses, SAY bypasses the "therapy" logic and directly uses the Sound Blaster's text-to-speech engine
2. **PARITY is the only known easter egg:** The famous "SAY PARITY" easter egg is a nod to computer hardware errors (parity errors in RAM)
3. **Error messages are spoken:** The error response "SOMETHING IS WRONG HERE" is also spoken aloud, not just displayed
4. **Numbers supported:** Numeric input like "123" is accepted and spoken
5. **Single characters work:** Even single letters like "A" are spoken
6. **No special behavior for DOCTOR, SBAITSO, etc.:** These words do not trigger any special behavior despite being related to the program itself
