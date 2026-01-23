# Dr. Sbaitso Special Visual Behaviors Validation

**Tested:** 2026-01-21
**Source:** Original Dr. Sbaitso v2.20
**User Name:** VISUAL

## Summary

This document validates special visual events, multiline behaviors, and unique formatting in Dr. Sbaitso version 2.20.

---

## 1. SAY PARITY Command

### Input
```
SAY PARITY
```

### Visual Behavior
The command triggers a dramatic "parity error cascade" display:

```
PARITY ERR ...  12686  ???
PARITY ERR ...  58686  ???
PARITY ERR ...  46705  ???
PARITY ERR ...  48338  ???
PARITY ERR ...  15113  ???
PARITY ERR ...  93518  ???
PARITY ERR ...  40865  ???
PARITY ERR ...  94888  ???
PARITY ERR ...  13378  ???
PARITY ERR ...  9978   ???
PARITY ERR ...  82721  ???
PARITY ERR ...  20615  ???
PARITY ERR ...  7316   ???
PARITY ERR ...  39810  ???
PARITY ERR ...  83289  ???
PARITY ERR ... RECOVERED
PARITY
```

### Observations
- **Total Lines:** 16 lines of PARITY ERR + 1 line saying just "PARITY"
- **Numbers:** Each line shows a random 4-5 digit number followed by "???"
- **Recovery Message:** "PARITY ERR ... RECOVERED"
- **Final Speech:** Dr. Sbaitso speaks "PARITY" aloud after the cascade
- **AUDIO NOTE:** This sequence likely produces sounds/beeps during the cascade - USER SHOULD VERIFY AUDIO

### Purpose
Simulates a computer crash/memory parity error, demonstrating the text-to-speech capabilities in a dramatic way.

---

## 2. HELP Command

### Navigation
- **Total Pages:** 3 pages
- **Navigation Key:** Press `<M>` for More HELPs/Hints
- **Replay Key:** Press `<R>` to listen to last response

### Page 1 - Dot Commands
```
Sound Blaster Acting Intelligent Text to Speech Operator
═══════════════════════════════════════════════════════

Dr SBAITSO is a program that attempts to fake intelligence.
Text to speech capability is added to give him more life.
You may ask him any kind of questions. He will try his best to satisfy you.
He performs best when you talk about your problems and in complete sentences.
Enter <R> to listen to the last response.

Dot Commands are preceeded with a dot on the first column. They listed below:
.QUIT          - to quit this program
.WIDTH 40 or 80 - set to 40 column screen or 80 column screen
.COLOR c       - where c is a background color number from 0 - 7
.READ filename - filename is the name of the text file to be read
.TONE t        - where t is a digit of 0 or 1.  0=Bass  and  1=Treble tone
.VOLUME v      - where v is a digit from 0 - 9. 0 for lowest volume
.PITCH p       - where p is a digit from 0 - 9. 0 for lowest pitch
.SPEED s       - where s is a digit from 0 - 9. 0 for lowest speed
.ECHO ON or OFF - ECHO ON  will read out what you typed in
.PARAM tvps    - tvps are 4 digits representing: Tone/Volume/Pitch/Speed

Hit <M> now for More HELPs. However, you get more fun exploring them yourself.
```

### Page 2 - Topics and Features
```
Topics such as friends, schools, family, love, money, dreams and emotions
may arouse his speical interest.
He can CALCulate simple Mathematics.
Try to phrase your sentences in different formats for more varied responses.
He hates bad languages and can go haywire if he is overexposed to them.
You may ask him to SAY anything you want.
Have fun.

Hit <M> now for More Hints, but you will miss the fun.
```

### Page 3 - Keywords List
```
Here are some of the keywords which DR SBAITSO recognizes.
If you use them in the appropriate manner,
more intelligent responses will be generated.

HOW CAN      HOW IS       THINK        YES          FRIEND
ENVY         KID          NICE DAY     BYE          PC
BOSS         INTELLI      NIGHTMARE    SICK         ANGRY
CRAZY
```

---

## 3. GOODBYE / Quit Menu

### Input
```
GOODBYE
```

### Response
```
GOOD BYE, SO LONG!
<C>ontinue  <N>ew patient  <Q>uit  .....
```

### Menu Options
| Key | Action |
|-----|--------|
| `C` | Continue the current session |
| `N` | Start new session with new patient name |
| `Q` | Quit the program entirely |

---

## 4. Width Change Commands

### Command: .WIDTH 40 (40-Column Mode)
- **Visual Change:** Screen switches to 40-column mode
- **Font:** Larger, wider characters (double-width effect)
- **Header:** Reformatted for narrower width, "version 2.20" text removed
- **Copyright:** Shows as "(c)Copyright Creative Labs,Inc.1992" (condensed)

### Command: .WIDTH 80 (80-Column Mode)
- **Visual Change:** Screen returns to standard 80-column mode
- **Font:** Normal sized characters
- **Header:** Full header visible including "version 2.20"

### Invalid Syntax Note
- `.40` alone produces: "I MUST BE PROCESSING SOME GARBAGE"
- Correct syntax is `.WIDTH 40` or `.WIDTH 80`

---

## 5. Color Change Commands

### Command: .COLOR n (where n = 0-7)

| Value | Color | Notes |
|-------|-------|-------|
| 0 | Black | |
| 1 | Blue | Default color |
| 2 | Green | |
| 3 | Cyan | |
| 4 | Red | |
| 5 | Magenta | |
| 6 | Brown/Yellow | (CGA palette) |
| 7 | White/Light Gray | (CGA palette) |

### Observations
- Background color changes immediately
- Text colors (yellow/green/white) remain consistent
- Header box adapts to new background

---

## 6. Single Letter "A" Easter Egg

### Input
```
A
```

### Response
```
THE ANSWER IS ASHDKJHASDHGSAGHJADGAASDSAD
```

### Notes
- This is a humorous easter egg
- Typing just the letter "A" produces a nonsensical "answer"
- The gibberish response is intentional - a joke about giving meaningless answers to meaningless questions

---

## Visual Events That May Have Sound

The following visual events are likely accompanied by audio that should be manually verified:

1. **SAY PARITY cascade** - Likely produces beeps/tones during the error cascade
2. **All speech responses** - Dr. Sbaitso uses text-to-speech for all responses
3. **HELP page display** - May speak the content
4. **GOODBYE farewell** - Speaks "GOOD BYE, SO LONG!"

---

## Multiline Response Summary

| Command/Input | Lines | Description |
|---------------|-------|-------------|
| SAY PARITY | 17 | Parity error cascade + recovery |
| HELP (page 1) | ~15 | Dot commands list |
| HELP (page 2) | ~8 | Topics and features |
| HELP (page 3) | ~7 | Keywords list |
| GOODBYE | 2 | Farewell + menu options |
| Greeting | 6 | Initial greeting sequence |

---

## Screen Layout Notes

### Header Box (80-column mode)
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Sound Blaster            D R   S B A I T S O            version 2.20       │
├─────────────────────────────────────────────────────────────────────────────┤
│         (c) Copyright Creative Labs, Inc. 1992, all rights reserved        │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Header Box (40-column mode)
```
┌───────────────────────────────────────┐
│ Sound Blaster    DR S B A I T S O    │
├───────────────────────────────────────┤
│ (c)Copyright Creative Labs,Inc.1992  │
└───────────────────────────────────────┘
```

### Prompt Character
- Yellow `>` character on new line
- Blinking cursor follows prompt
