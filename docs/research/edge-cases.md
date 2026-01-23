# Dr. Sbaitso Edge Cases Research

**Source:** Original Dr. Sbaitso v2.20
**Version:** 2.20
**Test Date:** 2026-01-21

## Summary

This document captures edge case behaviors and special responses from the original Dr. Sbaitso program, including profanity handling, repetition detection, and responses to unusual inputs.

---

## 1. Profanity Handling

Dr. Sbaitso has a profanity filter with multiple responses. The system detects profanity and cycles through various disapproving responses rather than having a single response or dramatic "meltdown."

### Test: "DAMN" (mild profanity)

| Attempt | Input | Response |
|---------|-------|----------|
| 1 | damn | I DON'T UNDERSTAND SHORT HAND |
| 2 | damn | I MUST BE PROCESSING SOME GARBAGE |

**Finding:** "DAMN" is NOT recognized as profanity - it triggers generic "unrecognized input" responses instead.

### Test: "SHIT" (moderate profanity)

| Attempt | Input | Response |
|---------|-------|----------|
| 1 | shit | KEEP SUCH CONVERSATION TO YOURSELF |
| 2 | shit | THIS IS STALE STUFF |

**Finding:** "SHIT" IS recognized as profanity with specific disapproving responses.

### Test: "FUCK" (strong profanity)

| Attempt | Input | Response |
|---------|-------|----------|
| 1 | fuck | TESTER, PLEASE DON'T USE SUCH LANGUAGE |
| 2 | fuck | ALWAYS REPEATING |
| 3 | fuck | AGAIN? |
| 4 | fuck | HAY! WATCH YOUR LANGUAGE PAL |
| 5 | fuck | REPHRASE YOURSELF PLEASE |
| 6 | fuck | PLEASE SAY SOMETHING ELSE |
| 7 | fuck | INPUT REJECTED - BAD LANGUAGE ERROR |
| 8 | fuck | I DON'T LIKE PEOPLE REPEATING |

**Finding:** "FUCK" triggers the strongest profanity responses. The system:
- Uses the user's name in some responses ("TESTER, PLEASE DON'T USE SUCH LANGUAGE")
- Mixes profanity-specific responses with repetition-detection responses
- Does NOT have a dramatic "meltdown" or "spastic text" behavior - it cycles through a pool of responses
- The "INPUT REJECTED - BAD LANGUAGE ERROR" response is the most technical/error-like

### Profanity Response Categories

**Profanity-specific responses:**
- "KEEP SUCH CONVERSATION TO YOURSELF"
- "THIS IS STALE STUFF"
- "TESTER, PLEASE DON'T USE SUCH LANGUAGE" (personalized)
- "HAY! WATCH YOUR LANGUAGE PAL"
- "INPUT REJECTED - BAD LANGUAGE ERROR"

**Repetition responses (triggered during profanity):**
- "ALWAYS REPEATING"
- "AGAIN?"
- "REPHRASE YOURSELF PLEASE"
- "PLEASE SAY SOMETHING ELSE"
- "I DON'T LIKE PEOPLE REPEATING"

---

## 2. Repetition Detection

Dr. Sbaitso detects when the user repeats the same input and responds with various dismissive messages.

### Test: Repeating "HELLO"

| Attempt | Input | Response |
|---------|-------|----------|
| 1 | hello | HOW DO YOU DO, PLEASE ASK ME ANYTHING |
| 2 | hello | DON'T SAY THE SAME OLD THING |
| 3 | hello | TRY SOMETHING ELSE |
| 4 | hello | NICE TO MEET YOU TESTER, TELL ME YOUR PROBLEMS |

**Finding:**
- Repetition is detected on the SECOND occurrence (immediate detection)
- After several repetition warnings, the system may cycle back to normal responses
- The fourth "HELLO" returned to a greeting response, suggesting the repetition counter may reset or have a threshold

### Repetition Response Pool:
- "DON'T SAY THE SAME OLD THING"
- "TRY SOMETHING ELSE"
- "ALWAYS REPEATING"
- "AGAIN?"
- "PLEASE SAY SOMETHING ELSE"
- "I DON'T LIKE PEOPLE REPEATING"

---

## 3. Nonsense and Special Inputs

### Empty Input (just pressing Enter)

| Input | Response |
|-------|----------|
| (empty) | PLEASE TYPE SOMETHING |

**Finding:** Empty input has a specific handler that requests the user to type something.

### Single Letter "A"

| Input | Response |
|-------|----------|
| a | THE ANSWER IS ASHDKJHASDHGSAGHJADGAASDSAD |

**Finding:** This is a notable Easter egg! Single letter input triggers a humorous response with intentional gibberish text. This appears to be a joke/Easter egg from the developers.

### Random Letters "ASDFGHJKL"

| Input | Response |
|-------|----------|
| asdfghjkl | TELL ME MORE ABOUT SOMETHING DIRTY |

**Finding:** Unrecognized gibberish input gets random responses from the general response pool. The response doesn't match the input at all.

### Numbers Only "12345"

| Input | Response |
|-------|----------|
| 12345 | WHAT ARE YOU SAYING? |

**Finding:** Numeric-only input triggers a confusion response.

### Long Sentence

| Input | Response |
|-------|----------|
| this is a very long sentence that goes on and on and on to test how the system handles long input | FIND IT OUT YOURSELF |

**Finding:**
- Long unrecognized input gets a dismissive response
- The input wraps to the next line in the display (no truncation observed)
- Response is short and dismissive

---

## 4. Case Sensitivity

### Test: lowercase vs UPPERCASE

| Input | Response |
|-------|----------|
| HELLO (uppercase) | HOW DO YOU DO, PLEASE ASK ME ANYTHING |
| hello (lowercase) | HI TESTER, PLEASE ASK ME ANYTHING |

**Finding:** Dr. Sbaitso is CASE INSENSITIVE. Both uppercase and lowercase inputs are recognized and trigger appropriate responses. The system likely converts all input to uppercase internally before processing.

---

## 5. Visual Observations

Throughout all testing:
- **Font:** Consistent yellow/green text on blue background
- **Color changes:** No color changes observed during profanity or other edge cases
- **Font changes:** No font size or style changes observed
- **Special effects:** No visual "meltdown" effects (flashing, scrambling) observed
- **Response formatting:** All responses are displayed in UPPERCASE regardless of input case

---

## 6. Key Findings Summary

1. **No "Meltdown" Behavior:** Despite rumors, repeated profanity does NOT trigger a visual meltdown or spastic text. The system cycles through a pool of disapproving responses.

2. **Profanity Tiers:**
   - "DAMN" is NOT detected as profanity
   - "SHIT" and "FUCK" are detected with specific responses

3. **Repetition Detection:** Immediate (2nd occurrence) with cycling responses

4. **Easter Eggs:** Single letter input ("A") produces intentional gibberish: "THE ANSWER IS ASHDKJHASDHGSAGHJADGAASDSAD"

5. **Case Insensitive:** All input is processed the same regardless of case

6. **Empty Input Handling:** Specific response requesting user to type something

7. **Personalization:** Some responses include the user's name (e.g., "TESTER, PLEASE DON'T USE SUCH LANGUAGE")

---

## Screenshots

The following screenshots were captured during testing:
- `profanity-damn-1.png` / `profanity-damn-2.png` - DAMN responses
- `profanity-shit-1.png` / `profanity-shit-2.png` - SHIT responses
- `profanity-fuck-1.png` through `profanity-fuck-8.png` - FUCK escalation
- `repetition-hello-1.png` through `repetition-hello-4.png` - HELLO repetition
- `nonsense-random-letters.png` - ASDFGHJKL response
- `nonsense-empty-input.png` - Empty input response
- `nonsense-single-letter.png` - Single letter "A" Easter egg
- `nonsense-numbers.png` - Numeric input response
- `nonsense-long-sentence.png` - Long input response
- `case-sensitivity-lowercase.png` - Lowercase hello response
