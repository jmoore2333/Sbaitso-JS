# Special Commands Research (ORIGINAL)

## Test Environment
- Source: Original Dr. Sbaitso v2.20
- Date: 2026-01-21
- Version: Dr. Sbaitso 2.20
- Copyright: Creative Labs, Inc. 1992

## Initial Setup

### Greeting
When entering name "TESTER", Dr. Sbaitso responds with:
```
HELLO TESTER, MY NAME IS DOCTOR SBAITSO.

I AM HERE TO HELP YOU.
SAY WHATEVER IS IN YOUR MIND FREELY,
OUR CONVERSATION WILL BE KEPT IN STRICT CONFIDENCE.
MEMORY CONTENTS WILL BE WIPED OFF AFTER YOU LEAVE,

SO, TELL ME ABOUT YOUR PROBLEMS.
```
**Screenshot:** 02-after-greeting.png

---

## Command Test Results

### PARITY (without SAY prefix)
**Input:** `PARITY`
**Screenshot:** 04-parity-response.png
**Response:** `WHAT ARE YOU MUMBLING ABOUT?`
**Special behavior:** Not recognized as a special command. Treated as unintelligible input.

---

### SAY PARITY (Easter Egg!)
**Input:** `SAY PARITY`
**Screenshot:** 18-say-parity-response.png
**Response:** Triggers fake parity error simulation!
```
PARITY ERR ... 43884  ???
PARITY ERR ... 22850  ???
PARITY ERR ... 24690  ???
PARITY ERR ... 71703  ???
PARITY ERR ... 66816  ???
PARITY ERR ... 91773  ???
PARITY ERR ... 29762  ???
PARITY ERR ... 45964  ???
PARITY ERR ... 599  ???
PARITY ERR ... 45721  ???
PARITY ERR ... 27023  ???
PARITY ERR ... 1860  ???
PARITY ERR ... 14868  ???
PARITY ERR ... 82040  ???
PARITY ERR ... 5689  ???
PARITY ERR ... RECOVERED
PARITY
```
**Special behavior:** This is a famous easter egg! Simulates a system parity error with random memory addresses, then "recovers" and speaks the word "PARITY". The random numbers change each time.

---

### HELP
**Input:** `HELP`
**Screenshots:** 05-help-response.png, 06-help-page2.png, 07-help-page3.png
**Response:** Multi-page help system with:

**Page 1 - Main Help:**
```
Sound Blaster Acting Intelligent Text to Speech Operator

Dr SBAITSO is a program that attempts to fake intelligence.
Text to speech capability is added to give him more life.
You may ask him any kind of questions. He will try his best to satisfy you.
He performs best when you talk about your problems and in complete sentences.
Enter <R> to listen to the last response.

Dot Commands are preceeded with a dot on the first column. They listed below:
.QUIT        - to quit this program
.WIDTH 40 or 80 - set to 40 column screen or 80 column screen
.COLOR c     - where c is a background color number from 0 - 7
.READ filename - filename is the name of the text file to be read
.TONE t      - where t is a digit of 0 or 1.  0=Bass  and  1=Treble tone
.VOLUME v    - where v is a digit from 0 - 9. 0 for lowest volume
.PITCH p     - where p is a digit from 0 - 9. 0 for lowest pitch
.SPEED s     - where s is a digit from 0 - 9. 0 for lowest speed
.ECHO ON or OFF - ECHO ON  will read out what you typed in
.PARAM tvps  - tvps are 4 digits representing: Tone/Volume/Pitch/Speed

Hit <M> now for More HELPs. However, you get more fun exploring them yourself.
```

**Page 2 - Tips:**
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

**Page 3 - Keywords:**
```
Here are some of the keywords which DR SBAITSO recognizes.
If you use them in the appropriate manner,
more intelligent responses will be generated.

WHERE       NAME        CAUSE       HI          MAYBE
YOUR        THINK       ALIKE       FRIEND      COMPUTER
LONE        FEEL        EXAM        HOBB        LOVE
HUSBAND     BROTHER     FATHER      SAD         ANGRY
NOT SMART
```
**Special behavior:** Recognized special command! Opens multi-page help system. Press M for more pages.

---

### QUIT
**Input:** `QUIT`
**Screenshot:** 08-quit-response.png
**Response:** Opens quit menu:
```
<C>ontinue  <N>ew patient  <Q>uit  .....
```
**Special behavior:** Recognized! Triggers the exit/continue menu with three options:
- C = Continue session
- N = Start new patient (new name)
- Q = Quit program

---

### BYE
**Input:** `BYE`
**Screenshot:** 10-bye-response.png
**Response:** `I'M NOT THROUGH WITH YOU YET`
**Special behavior:** Snarky response! Recognized as farewell attempt but refuses to quit. Does NOT trigger quit menu.

---

### GOODBYE
**Input:** `GOODBYE`
**Screenshot:** 11-goodbye-response.png
**Response:**
```
GOOD BYE TESTER, AND HAVE A NICE DAY
<C>ontinue  <N>ew patient  <Q>uit  .....
```
**Special behavior:** Recognized! Gives personalized farewell using the patient's name and triggers quit menu.

---

### EXIT
**Input:** `EXIT`
**Screenshot:** 12-exit-response.png
**Response:** `PLEASE ENTER MORE INFORMATION`
**Special behavior:** Not recognized as special command. Treated as incomplete statement.

---

### CLS
**Input:** `CLS`
**Screenshot:** 13-cls-response.png
**Response:** `PLEASE TYPE PROPERLY`
**Special behavior:** Not recognized. DOS command not implemented as a Dr. Sbaitso command.

---

### COLOR
**Input:** `COLOR`
**Screenshot:** 14-color-response.png
**Response:** `COMPLETE YOUR SENTENCE PLEASE`
**Special behavior:** Not recognized without dot prefix. The correct command is `.COLOR c` where c is 0-7.

---

### VERSION
**Input:** `VERSION`
**Screenshot:** 15-version-response.png
**Response:** `WHAT ARE YOUR REAL PROBLEMS?`
**Special behavior:** Not recognized as special command. Deflects to therapy mode.

---

### RESET
**Input:** `RESET`
**Screenshot:** 16-reset-response.png
**Response:** `YOU MUST BE BORED, DO YOU KNOW YOU CAN CHANGE MY COLORS?`
**Special behavior:** Snarky response! Recognizes user might be bored and hints at the .COLOR command.

---

### NEW
**Input:** `NEW`
**Screenshot:** 17-new-response.png
**Response:** `I DON'T UNDERSTAND SHORT HAND`
**Special behavior:** Snarky response! Complains about abbreviated input.

---

## Summary

### Recognized Special Commands (trigger special behavior)
| Command | Behavior |
|---------|----------|
| `HELP` | Opens multi-page help system |
| `QUIT` | Opens quit menu (Continue/New patient/Quit) |
| `GOODBYE` | Personalized farewell + quit menu |
| `SAY PARITY` | Easter egg: Fake parity error simulation |

### Snarky/Special Responses (recognized but deflected)
| Command | Response |
|---------|----------|
| `BYE` | "I'M NOT THROUGH WITH YOU YET" |
| `RESET` | "YOU MUST BE BORED, DO YOU KNOW YOU CAN CHANGE MY COLORS?" |
| `NEW` | "I DON'T UNDERSTAND SHORT HAND" |

### Not Recognized (generic responses)
| Command | Response Type |
|---------|---------------|
| `PARITY` | "WHAT ARE YOU MUMBLING ABOUT?" |
| `EXIT` | "PLEASE ENTER MORE INFORMATION" |
| `CLS` | "PLEASE TYPE PROPERLY" |
| `COLOR` | "COMPLETE YOUR SENTENCE PLEASE" |
| `VERSION` | "WHAT ARE YOUR REAL PROBLEMS?" |

### Dot Commands (from HELP screen)
These require a dot prefix to work:
- `.QUIT` - Quit program
- `.WIDTH 40` or `.WIDTH 80` - Set screen width
- `.COLOR c` - Change background color (0-7)
- `.READ filename` - Read text file aloud
- `.TONE t` - Set tone (0=Bass, 1=Treble)
- `.VOLUME v` - Set volume (0-9)
- `.PITCH p` - Set pitch (0-9)
- `.SPEED s` - Set speed (0-9)
- `.ECHO ON` or `.ECHO OFF` - Echo typed input
- `.PARAM tvps` - Set all 4 parameters at once

### Other Features Mentioned in HELP
- Press `R` to replay last response
- `CALC` or math expressions for calculations
- Bad language triggers "haywire" mode
- `SAY [text]` makes Dr. Sbaitso speak anything

### Keywords That Trigger Intelligent Responses
WHERE, NAME, CAUSE, HI, MAYBE, YOUR, THINK, ALIKE, FRIEND, COMPUTER, LONE, FEEL, EXAM, HOBB, LOVE, HUSBAND, BROTHER, FATHER, SAD, ANGRY, NOT SMART

---

## Screenshots Index
1. `01-initial-load.png` - Initial name prompt
2. `02-after-greeting.png` - Greeting message
3. `03-before-parity.png` - Before PARITY command
4. `04-parity-response.png` - PARITY response
5. `05-help-response.png` - HELP page 1
6. `06-help-page2.png` - HELP page 2
7. `07-help-page3.png` - HELP page 3 (keywords)
8. `08-quit-response.png` - QUIT menu
9. `09-after-continue.png` - After pressing C to continue
10. `10-bye-response.png` - BYE response
11. `11-goodbye-response.png` - GOODBYE response
12. `12-exit-response.png` - EXIT response
13. `13-cls-response.png` - CLS response
14. `14-color-response.png` - COLOR response
15. `15-version-response.png` - VERSION response
16. `16-reset-response.png` - RESET response
17. `17-new-response.png` - NEW response
18. `18-say-parity-response.png` - SAY PARITY easter egg
