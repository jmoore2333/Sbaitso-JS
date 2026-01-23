# Dr. Sbaitso Behavior Manifest

**Compiled:** 2026-01-21
**Source:** Original Dr. Sbaitso v2.20

This document is the authoritative reference for recreating authentic Dr. Sbaitso behavior.

---

## 1. Startup Sequence

### 1.1 Name Prompt
```
Please enter your name ...
```
- Mixed case (not all caps)
- Three dots with trailing space
- Spoken aloud via TTS

### 1.2 Greeting (after name entry)
```
 HELLO [NAME],  MY NAME IS DOCTOR SBAITSO.

 I AM HERE TO HELP YOU.
 SAY WHATEVER IS IN YOUR MIND FREELY,
 OUR CONVERSATION WILL BE KEPT IN STRICT CONFIDENCE.
 MEMORY CONTENTS WILL BE WIPED OFF AFTER YOU LEAVE,

 SO, TELL ME ABOUT YOUR PROBLEMS.

>_
```
- ALL CAPS for Dr. Sbaitso text
- 1-space indent for each line
- Double space after "HELLO [NAME]," before "MY NAME"
- User name converted to UPPERCASE
- Each line spoken individually via TTS
- Prompt: `>` with blinking underscore cursor `_`

---

## 2. SAY Command

### 2.1 Basic Behavior
- `SAY [text]` speaks text literally via TTS
- Bypasses therapy AI - direct text-to-speech
- Case insensitive input, uppercase output

### 2.2 SAY PARITY Easter Egg
**Input:** `SAY PARITY`
**Output:**
```
PARITY ERR ... [random 4-5 digit] ???
PARITY ERR ... [random 4-5 digit] ???
[... 14 more lines ...]
PARITY ERR ... RECOVERED
PARITY
```
- 16 lines of PARITY ERR with random numbers
- Numbers range from ~100 to ~99999
- Ends with "RECOVERED" then speaks "PARITY"
- **AUDIO NOTE:** May produce tones/beeps during cascade

### 2.3 SAY Error
**Input:** `SAY` (nothing after)
**Output:** `SOMETHING IS WRONG HERE`

---

## 3. Special Commands

### 3.1 Recognized Commands
| Command | Response |
|---------|----------|
| `HELP` | Opens 3-page help system |
| `QUIT` | Opens quit menu |
| `GOODBYE` | "GOOD BYE [NAME], AND HAVE A NICE DAY" + quit menu |

### 3.2 Snarky Responses
| Input | Response |
|-------|----------|
| `BYE` | "I'M NOT THROUGH WITH YOU YET" |
| `RESET` | "YOU MUST BE BORED, DO YOU KNOW YOU CAN CHANGE MY COLORS?" |
| `NEW` | "I DON'T UNDERSTAND SHORT HAND" |

### 3.3 Not Recognized (Generic Deflection)
| Input | Response |
|-------|----------|
| `PARITY` | "WHAT ARE YOU MUMBLING ABOUT?" |
| `EXIT` | "PLEASE ENTER MORE INFORMATION" |
| `CLS` | "PLEASE TYPE PROPERLY" |
| `COLOR` | "COMPLETE YOUR SENTENCE PLEASE" |
| `VERSION` | "WHAT ARE YOUR REAL PROBLEMS?" |

### 3.4 Quit Menu
```
<C>ontinue  <N>ew patient  <Q>uit  .....
```
- `C` = Continue session
- `N` = New patient (restart with new name)
- `Q` = Quit program

---

## 4. Dot Commands

All dot commands require `.` prefix at start of line:

| Command | Description |
|---------|-------------|
| `.QUIT` | Quit program |
| `.WIDTH 40` | 40-column mode (larger font) |
| `.WIDTH 80` | 80-column mode (normal) |
| `.COLOR c` | Background color (0-7) |
| `.READ filename` | Read text file aloud |
| `.TONE t` | Tone: 0=Bass, 1=Treble |
| `.VOLUME v` | Volume: 0-9 |
| `.PITCH p` | Pitch: 0-9 |
| `.SPEED s` | Speed: 0-9 |
| `.ECHO ON/OFF` | Echo typed input |
| `.PARAM tvps` | Set all 4 params at once |

### 4.1 Color Palette
| Value | Color |
|-------|-------|
| 0 | Black |
| 1 | Blue (default) |
| 2 | Green |
| 3 | Cyan |
| 4 | Red |
| 5 | Magenta |
| 6 | Brown/Yellow |
| 7 | White |

---

## 5. HELP System

### 5.1 Navigation
- Press `<M>` for next page
- Press `<R>` to replay last response
- 3 pages total

### 5.2 Page 1: Dot Commands
Full list of `.` commands (see section 4)

### 5.3 Page 2: Tips
- Topics: friends, schools, family, love, money, dreams, emotions
- Can CALCulate simple math
- Hates bad language ("can go haywire")
- SAY command for direct TTS

### 5.4 Page 3: Keywords
```
WHERE       NAME        CAUSE       HI          MAYBE
YOUR        THINK       ALIKE       FRIEND      COMPUTER
LONE        FEEL        EXAM        HOBB        LOVE
HUSBAND     BROTHER     FATHER      SAD         ANGRY
NOT SMART
```

Additional keywords from page 3:
```
HOW CAN     HOW IS      THINK       YES         FRIEND
ENVY        KID         NICE DAY    BYE         PC
BOSS        INTELLI     NIGHTMARE   SICK        ANGRY
CRAZY
```

---

## 6. Keyword Triggers (ELIZA Responses)

### 6.1 Family Keywords
| Keyword | Example Response | Status |
|---------|------------------|--------|
| FATHER | "HOW OLD IS YOUR FATHER?" | Not yet implemented |
| MOTHER | "HOW OLD IS YOUR MOTHER?" | Not yet implemented |
| BROTHER | Context-dependent | Not yet implemented |
| HUSBAND | Context-dependent | Not yet implemented |

> **Note:** Family keyword triggers are documented from the original DOS version but not yet fully implemented. They currently fall through to generic ELIZA-style responses.

### 6.2 Feeling Keywords
| Keyword | Example Response |
|---------|------------------|
| FEEL | "DO YOU HAVE OTHER FEELINGS" |
| SAD | "DO YOU ENJOY BEING SAD" |
| HAPPY | "DO YOU ENJOY BEING HAPPY" |
| ANGRY | "DO YOU ENJOY FEELING ANGRY" |
| DEPRESSED | "DID YOU COME TO ME BECAUSE YOU ARE DEPRESSED" |
| LONELY | "I CAN FEEL HOW YOU FEEL LONELY" |
| AFRAID | "WHAT THINGS DO YOU FEAR WILL HAPPEN?" |

### 6.3 Conversation Keywords
| Keyword | Example Response |
|---------|------------------|
| YES | "I UNDERSTAND, BUT YOU COULD BE MISTAKEN" |
| NO | "BUT YOU COULD BE RIGHT" |
| WHY | "WHAT DO YOU THINK?" |
| BECAUSE | "ANY OTHER REASONS?" |

### 6.4 Easter Egg Keywords
| Keyword | Response |
|---------|----------|
| WHERE | "SOMEWHERE OVER THE RAINBOW" |
| A (single letter) | "THE ANSWER IS ASHDKJHASDHGSAGHJADGAASDSAD" |

### 6.5 Pattern Notes
- Partial matching: HOBB matches HOBBY, LONE matches LONELY
- Keyword priority: HATE takes precedence over FATHER
- No context memory between messages
- Fallback redirects to previous topic

---

## 7. Profanity Handling & Meltdown

### 7.1 Recognized Curse Words
FUCK, SHIT, DAMN, HELL, ASSHOLE, BASTARD, CRAP, BITCH

### 7.2 NOT Recognized as Curses
DUMBASS, SCREW, PISS

### 7.3 Response Categories

**Deflection:**
- "IS THAT REALLY ME?"
- "WE WERE DISCUSSING ABOUT YOU, NOT ME."
- "DON'T BLAME ME FOR YOUR PROBLEMS, BLAME YOUR COMPUTER"

**Admonishment:**
- "KEEP SUCH CONVERSATION TO YOURSELF"
- "DON'T GET FRESH"
- "SHAME ON YOU"
- "NEVER SPEAK IN THIS MANNER"
- "YOU MUSTN'T TALK IN THAT WAY"
- "KEEP SUCH WORDS TO YOURSELF"

**Threat/Warning:**
- "MOVE YOUR HANDS OFF MY KEYBOARD"
- "I REFUSE TO COMPUTE THIS FILTH"

**Therapeutic:**
- "HAVE YOU TRIED TO ASK FOR HELP?"
- "O K, HOW OLD ARE YOU?"
- "I AM ONLY A SIMPLE COMPUTER PROGRAM, DON'T EXPECT TOO MUCH"

**Challenge:**
- "SO YOU THINK YOU ARE BIG ENOUGH, PROOF IT"

### 7.4 Escalation & Meltdown

**Phase 1 (1-6 curses):** Standard admonishment responses

**Phase 2 (7-11 curses):** Mix of therapeutic and warnings

**Phase 3 (12+ curses):** Warning with garbled text
- "[NAME], YOU ARE GETTING ME TOO SHZSHI!${"? , PARITY WARNING...."
- "I WILL GET PARITY ERROR IF YOU KEEP TALKING IN THIS FZA!$I{? WAY."

**Phase 4 (Trigger words):** Full meltdown
- **Triggers:** "PIECE OF SHIT", "BITCH" (instant)
- **Output:** Full PARITY ERR cascade (same as SAY PARITY)

**Phase 5:** Recovery - returns to normal responses

---

## 8. Edge Cases

### 8.1 Empty Input
**Response:** "PLEASE TYPE SOMETHING"

### 8.2 Repetition Detection
- Detected on SECOND occurrence
- Responses: "DON'T SAY THE SAME OLD THING", "TRY SOMETHING ELSE", "AGAIN?"

### 8.3 Nonsense/Invalid
- Random letters: Random response from pool
- Special chars: Generic deflection
- Numbers only: "WHAT ARE YOU SAYING?"

### 8.4 Case Sensitivity
- Case INSENSITIVE - "hello" and "HELLO" work the same

---

## 9. Visual Style

### 9.1 Colors
| Element | Color |
|---------|-------|
| Background | Blue (#0000AA) |
| Header text | White/Cyan |
| Title "DR SBAITSO" | Yellow/Green |
| User input | Yellow |
| Dr. Sbaitso responses | White |
| Prompt ">" | Yellow |

### 9.2 Typography
- DOS VGA 8x16 monospace font
- ALL CAPS for Dr. Sbaitso text
- Lowercase display for user input echo
- 80-column default, 40-column available

### 9.3 Layout
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Sound Blaster            D R   S B A I T S O            version 2.20       │
├─────────────────────────────────────────────────────────────────────────────┤
│         (c) Copyright Creative Labs, Inc. 1992, all rights reserved        │
└─────────────────────────────────────────────────────────────────────────────┘

[Content area - 1 space indent for responses]

>_
```

### 9.4 Header (40-column mode)
- Condensed: "Sound Blaster    DR S B A I T S O"
- No version number
- Shorter copyright

---

## 10. Audio Events (User Verification Needed)

These events may have special sounds:
1. SAY PARITY cascade - likely beeps/tones
2. All speech responses - TTS
3. Meltdown cascade - unknown
4. Startup - unknown

---

## 11. Implementation Priority

### Critical (Must Have)
1. Startup sequence with greeting
2. SAY command (literal TTS)
3. SAY PARITY easter egg
4. HELP system (3 pages)
5. QUIT/GOODBYE with menu
6. Basic keyword responses
7. Profanity detection with meltdown

### Important (Should Have)
8. Dot commands (.COLOR, .WIDTH)
9. Repetition detection
10. All snarky responses (BYE, RESET, NEW)
11. Easter eggs (WHERE, single A)
12. Escalation tracking for meltdown

### Nice to Have
13. .TONE, .VOLUME, .PITCH, .SPEED
14. .READ command
15. .ECHO command
16. CALC feature

---

## 12. Files Reference

Research documents:
- `startup-sequence.md` - Greeting flow
- `say-command.md` - SAY behavior
- `special-commands.md` - Commands and dot commands
- `keyword-triggers.md` - ELIZA responses
- `edge-cases.md` - Profanity, repetition, etc.
- `visual-style.md` - Colors, layout
- `validation-cursing.md` - Meltdown documentation
- `validation-keywords.md` - Keyword chains
- `validation-special.md` - Visual events

Screenshots in `docs/research/`:
- 07-help-page3.png - Keywords list
- meltdown-*.png - Parity error cascades
