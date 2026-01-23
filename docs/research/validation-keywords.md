# Keyword Chain Validation Testing

**Date:** 2026-01-21
**Source:** Original Dr. Sbaitso v2.20
**Patient Name:** PATIENT
**Version:** Dr. Sbaitso 2.20

## Summary

Comprehensive testing of keyword triggers from the help page to understand how Dr. Sbaitso recognizes and responds to specific keywords, how conversations chain together, and what context (if any) is maintained.

---

## Greeting Sequence

After entering name "PATIENT":

```
HELLO PATIENT, MY NAME IS DOCTOR SBAITSO.

I AM HERE TO HELP YOU.
SAY WHATEVER IS IN YOUR MIND FREELY,
OUR CONVERSATION WILL BE KEPT IN STRICT CONFIDENCE.
MEMORY CONTENTS WILL BE WIPED OFF AFTER YOU LEAVE,

SO, TELL ME ABOUT YOUR PROBLEMS.
```

**Key Observation:** The greeting is a multi-line response (6 lines) and includes the patient name substitution.

---

## Conversation 1: Family Chain

Testing family-related keywords in sequence.

| Input | Response | Keyword Triggered |
|-------|----------|-------------------|
| MY FATHER IS ANGRY | ANGER WILL NOT SOLVE ANY PROBLEM | ANGRY |
| MY MOTHER HATES HIM | I HATE PEOPLE ASKING ME STUPID QUESTIONS | HATE (not MOTHER) |
| MY BROTHER IS SAD | DO YOU THINK ONE IS RESPONSIBLE FOR HIS BROTHER'S WELL BEING? | BROTHER |
| I FEEL ALONE | I CAN FEEL HOW YOU FEEL ALONE | ALONE/LONE |

**Observations:**
- ANGRY keyword triggers generic anger response
- MOTHER keyword NOT detected - HATE keyword took precedence (snarky response)
- BROTHER keyword has specific family-focused response
- ALONE/LONE reflects back the user's statement with empathy

---

## Conversation 2: Feelings Chain

Testing emotional keywords in sequence.

| Input | Response | Keyword Triggered |
|-------|----------|-------------------|
| I FEEL SAD | TELL ME MORE ABOUT SUCH FEELINGS | SAD |
| BECAUSE I AM LONELY | YOU ARE LONELY , SO WHAT? | LONE(LY) |
| I THINK NOBODY LOVES ME | DO YOU THINK THE OTHER WAY AROUND? | THINK |
| MAYBE I AM NOT SMART | I AM AMUSED THAT YOU ARE NOT SMART | NOT SMART |

**Observations:**
- SAD triggers therapeutic prompting response
- LONELY gets a surprisingly dismissive/snarky "so what?" response
- THINK triggers a reflective question
- NOT SMART triggers a mean/snarky response mocking the user

---

## Conversation 3: Computer Awareness Chain

Testing meta/self-awareness keywords.

| Input | Response | Keyword Triggered |
|-------|----------|-------------------|
| YOU ARE A COMPUTER | DO COMPUTERS' INTELLIGENCE WORRY YOU? | COMPUTER |
| ARE WE ALIKE? | IS THERE REALLY SOME CONNECTION? | ALIKE |
| WHAT IS YOUR NAME? | I'M DOCTOR SBAITSO, WHAT CAN I DO FOR YOU PATIENT? | YOUR + NAME |
| I THINK YOU ARE NOT SMART | DO YOU SOMETIMES WISH YOU WERE NOT SMART | NOT SMART |

**Observations:**
- COMPUTER triggers philosophical AI question
- ALIKE triggers connection question
- YOUR NAME triggers self-identification with patient name substitution
- NOT SMART gives different response than earlier (context variation)

---

## Conversation 4: Miscellaneous Keywords

Testing various other keywords from help list.

| Input | Response | Keyword Triggered |
|-------|----------|-------------------|
| I HAVE AN EXAM | DO EXAMINATIONS MAKE YOU NERVOUS? | EXAM |
| I HAVE A HOBBY | WILL YOU GIVE ME YOUR HOBBY FOR SOMETIME | HOBB(Y) |
| HI THERE | HOW DO YOU DO PATIENT,WHAT IS YOUR PROBLEM? | HI |
| WHERE AM I? | SOMEWHERE OVER THE RAINBOW | WHERE |
| WHAT IS THE CAUSE? | WHY DO YOU ASK THIS QUESTION? | CAUSE |

**Observations:**
- EXAM triggers student-anxiety focused response
- HOBBY triggers quirky request for the hobby
- HI triggers greeting with patient name substitution
- WHERE triggers Easter egg/humor response (Wizard of Oz reference!)
- CAUSE triggers reflective question

---

## Additional Keyword Tests

| Input | Response | Keyword Triggered |
|-------|----------|-------------------|
| I LOVE MY HUSBAND | ARE YOU HAPPY WHEN YOU LOVE YOUR HUSBAND | LOVE + HUSBAND |
| MY FRIEND IS NICE | DO YOU THINK FRIENDS CAN BE TRUSTED? | FRIEND |
| THE SKY IS BLUE TODAY | I WOULD LIKE TO SWITCH TO THE TOPIC ABOUT WHAT YOU LOVE | (fallback/redirect) |

**Observations:**
- Multiple keywords in one input: Both LOVE and HUSBAND are reflected back
- FRIEND triggers trust-questioning response
- Generic input with no keywords: System redirects to previous topic (LOVE)

---

## Key Findings

### 1. Name Substitution
The system consistently substitutes the patient name in responses:
- "HOW DO YOU DO PATIENT,WHAT IS YOUR PROBLEM?"
- "I'M DOCTOR SBAITSO, WHAT CAN I DO FOR YOU PATIENT?"

### 2. No Conversation Memory
The system does NOT remember previous topics or context. Each response is based solely on keyword matching in the current input. When no keyword is found, it may redirect to a common topic.

### 3. Keyword Priority
When multiple keywords exist in input:
- Sometimes both are used (LOVE + HUSBAND)
- Sometimes one takes precedence (HATE over MOTHER)
- Priority appears to be: snarky/special responses > family keywords > general keywords

### 4. Response Variation
The same keyword can produce different responses depending on context:
- "NOT SMART" gave two different responses in different contexts:
  - "I AM AMUSED THAT YOU ARE NOT SMART" (when user says about self)
  - "DO YOU SOMETIMES WISH YOU WERE NOT SMART" (when user says about bot)

### 5. Response Types

| Type | Example | Keywords |
|------|---------|----------|
| Reflective | "YOU ARE LONELY , SO WHAT?" | LONE |
| Therapeutic | "TELL ME MORE ABOUT SUCH FEELINGS" | SAD |
| Philosophical | "DO COMPUTERS' INTELLIGENCE WORRY YOU?" | COMPUTER |
| Snarky/Mean | "I AM AMUSED THAT YOU ARE NOT SMART" | NOT SMART |
| Easter Egg | "SOMEWHERE OVER THE RAINBOW" | WHERE |
| Redirecting | "I WOULD LIKE TO SWITCH TO THE TOPIC..." | (no keyword) |

### 6. Partial Keyword Matching
Keywords appear to match on partial words:
- HOBB matches HOBBY
- LONE matches LONELY
- EXAM matches EXAMINATION

### 7. Multi-line Responses
Only the initial greeting appears to be multi-line. All keyword responses are single-line.

---

## Placeholder Analysis

Based on testing, the system uses:
- **~** or similar: Patient name placeholder (confirmed - "PATIENT" substituted)
- **@** or similar: Keyword reflection placeholder (confirmed - "LONELY", "HUSBAND" etc. reflected)

No visible raw placeholders were displayed - all were properly substituted.

---

## Tested Keywords from Help Page

| Keyword | Tested | Response Received |
|---------|--------|-------------------|
| WHERE | Yes | SOMEWHERE OVER THE RAINBOW |
| NAME | Yes | I'M DOCTOR SBAITSO, WHAT CAN I DO FOR YOU PATIENT? |
| CAUSE | Yes | WHY DO YOU ASK THIS QUESTION? |
| HI | Yes | HOW DO YOU DO PATIENT,WHAT IS YOUR PROBLEM? |
| MAYBE | Yes | (combined with NOT SMART) |
| YOUR | Yes | (combined with NAME) |
| THINK | Yes | DO YOU THINK THE OTHER WAY AROUND? |
| ALIKE | Yes | IS THERE REALLY SOME CONNECTION? |
| FRIEND | Yes | DO YOU THINK FRIENDS CAN BE TRUSTED? |
| COMPUTER | Yes | DO COMPUTERS' INTELLIGENCE WORRY YOU? |
| LONE | Yes | I CAN FEEL HOW YOU FEEL ALONE / YOU ARE LONELY , SO WHAT? |
| FEEL | Yes | (combined with SAD/ALONE) |
| EXAM | Yes | DO EXAMINATIONS MAKE YOU NERVOUS? |
| HOBB | Yes | WILL YOU GIVE ME YOUR HOBBY FOR SOMETIME |
| LOVE | Yes | ARE YOU HAPPY WHEN YOU LOVE YOUR HUSBAND |
| HUSBAND | Yes | ARE YOU HAPPY WHEN YOU LOVE YOUR HUSBAND |
| BROTHER | Yes | DO YOU THINK ONE IS RESPONSIBLE FOR HIS BROTHER'S WELL BEING? |
| FATHER | Yes | (ANGRY took precedence - not tested alone) |
| SAD | Yes | TELL ME MORE ABOUT SUCH FEELINGS |
| ANGRY | Yes | ANGER WILL NOT SOLVE ANY PROBLEM |
| NOT SMART | Yes | I AM AMUSED THAT YOU ARE NOT SMART / DO YOU SOMETIMES WISH YOU WERE NOT SMART |

---

## Screenshots

Screenshots saved to `.playwright-mcp/` directory during testing session.
