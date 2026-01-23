# Dr. Sbaitso - Agent Handover Document

**Date:** 2026-01-23
**Status:** Phase 3.4 COMPLETE - Comprehensive README & Documentation

---

## Current Status Summary

**JS-DOS TTS:** Working - authentic SBTALKER voice via hidden DOSBox
**Chatbot:** Enhanced with original v2.20 behaviors
**UI:** Polished with loading screen, embedded font, color/width modes, inline input
**Documentation:** Comprehensive README with reverse engineering details
**Deployment:** Cloudflare Workers (see wrangler.toml.example)

---

## NEXT PHASE: Public Repository Without Copyrighted Binaries

### The Challenge
The current repository contains Creative Labs copyrighted binaries (SBTALKER.EXE, BLASTER.DRV) that cannot be distributed publicly. Need to create a version that:
1. Removes all Creative Labs binaries
2. Provides instructions for users to supply their own copies
3. Documents how to build the jsdos bundle

### Files That CANNOT Be Distributed
Located in `public/dos/sbaitso.jsdos` (ZIP archive):
- `SBTALKER.EXE` - Creative Labs text-to-speech engine (copyrighted)
- `BLASTER.DRV` - Sound Blaster driver (copyrighted)

### Files That CAN Be Distributed
Custom utilities created for this project:
- `SPKLOOP.COM` - Custom keyboard-to-speech bridge (807 bytes)
- `BRIDGE.COM` - Initial INT 80h bridge attempt
- `SCAN.COM` - Keyboard scancode debugger
- `SPY.COM` - Memory/interrupt spy utility
- `RUNSPEAK.BAT` - Batch launcher

### How to Build the jsdos Bundle
The jsdos bundle is a ZIP file with .jsdos extension containing:
1. DOS files (user-supplied Creative Labs files)
2. Custom bridge utilities (we can distribute)
3. Configuration for JS-DOS

Users will need to:
1. Obtain original Dr. Sbaitso / Sound Blaster installation files
2. Extract SBTALKER.EXE and BLASTER.DRV
3. Combine with our custom utilities
4. Create .jsdos bundle following our instructions

### Suggested Approach
1. Create a new branch or separate repo for public version
2. Create `docs/BUILD-JSDOS.md` with step-by-step instructions
3. Remove `public/dos/sbaitso.jsdos` from public version
4. Add placeholder or instructions at that path
5. Update README to explain the setup process

### Where to Find Creative Labs Files
- Original Sound Blaster Pro installation disks
- Dr. Sbaitso v2.20 distribution
- Archive.org (for preservation purposes)
- Abandonware sites (legal grey area)

---

## Phase 3.4 README & Documentation (2026-01-23)

### Comprehensive README Update
- Added full project overview with features
- Documented architecture with file tree
- Listed all commands (chat commands, dot commands, hidden features)
- Added development/deployment instructions
- Linked to research documentation

### Reverse Engineering Section
- Documented the SBTALKER bridge challenge
- Explained TSR program communication via INT 80h
- Listed all custom DOS utilities with descriptions
- Added JS-DOS integration flow diagram
- Included lessons learned from Ghidra/DEBUG analysis

### Files Modified
- `README.md` - Complete rewrite with reverse engineering section

---

## Phase 3.3 Polish & Bug Fixes (2026-01-23)

### Loading Screen Enhancements
- Changed animated text from "LOADING..." to "Reticulating splines..."
- Updated module loading text to "LOADING JS-DOS/SBTALKER MODULES"
- Added hidden DEBUG command - type "DEBUG" during loading to reveal DOSBox

### DEBUG Mode
- Typing "DEBUG" during loading screen reveals DOSBox window
- DOSBox appears in bottom-right corner (320x240) with yellow border
- Both canvases visible for troubleshooting

### Input Overflow Fix
- Added `max-width: calc(100% - 3ch)` to prevent text overflow
- Capped auto-resize at 70 characters for chat input
- Capped auto-resize at 30 characters for name input

### Scroll Fix
- Added `scrollToBottom()` helper function
- Response text now visible immediately (before speech starts)
- Screen scrolls after input is shown

### Files Modified
- `index.html` - Loading screen text, input max-width
- `src/main.js` - DEBUG mode detection, showDosboxWindow()
- `src/ui/index.js` - scrollToBottom(), input resize caps

---

## Phase 3.2 UI Flow & Message Formatting Fixes (2026-01-22)

### User Message Formatting
- User messages now show with yellow ">" prompt (e.g., ">THIS IS A TEST")
- User input stays yellow to distinguish from Dr. Sbaitso's white responses
- Added appendUserInput() function for colored user message display

### Input Flow Fix
- Input moved inside terminal element - flows inline with content
- No longer anchored at bottom of screen separately
- Input-container changed from `display: flex` to `display: inline`
- Chat input auto-resizes as user types (matches name input behavior)

### Additional Color Fix
- "1992" in copyright now GREEN (matches rest of copyright text)
- Previously was incorrectly yellow

### Files Modified
- `index.html` - Input structure, CSS for inline display, 1992 color fix
- `src/ui/index.js` - appendUserInput(), chat input auto-resize

---

## Phase 3.1 Visual Authenticity Fixes (2026-01-22)

### Color Corrections
- Title "D R   S B A I T S O" now YELLOW (#FFFF55) not green
- Copyright text "(c) Copyright Creative Labs, Inc." now GREEN (#55FF55)
- "all rights reserved" now WHITE (#FFFFFF)

### Title Spacing Fix
- Removed CSS letter-spacing, now uses actual whitespace
- Added `white-space: pre` to preserve multiple spaces
- Title now shows proper gap between "DR" and "SBAITSO"

### Input Positioning Fix
- Name input now auto-resizes as user types
- Cursor positioned directly after prompt text (not displaced)
- Mobile tap support added - tapping terminal focuses input
- Fixed double cursor issue - browser caret hidden, only custom underscore cursor shows

### Files Modified
- `index.html` - Color fixes, title spacing, CSS updates
- `src/ui/index.js` - Name input auto-resize, mobile tap handlers

---

## Phase 3 Features (2026-01-22)

### 1. Embedded DOS VGA Font
- Downloaded Perfect DOS VGA 437 Win font from GitHub
- Stored locally at `/public/fonts/PerfectDOSVGA437.ttf`
- No external CDN dependencies - font 404 error fixed

### 2. Loading Screen
- Animated loading screen during JS-DOS initialization
- Shows "D R S B A I T S O" title
- Progress bar animation with "LOADING..." dots
- Hides automatically when TTS is ready

### 3. .COLOR Command UI Handling
- `.COLOR 0-7` now changes background color
- Supports all 8 DOS CGA colors:
  - 0=Black, 1=Blue (default), 2=Green, 3=Cyan
  - 4=Red, 5=Magenta, 6=Brown, 7=Light Gray

### 4. .WIDTH Command UI Handling
- `.WIDTH 40` switches to 40-column mode (larger font, 480px width)
- `.WIDTH 80` returns to 80-column mode (720px width)
- Header adapts - version number hidden in 40-column mode

### 5. Visual Style Improvements
- Full viewport blue background (no black edges)
- Hidden JS-DOS container (was visible at bottom)
- SVG favicon (Dr. Sbaitso themed)
- Proper DOS underscore cursor

---

## Phase 2 Features (2026-01-21)

### 1. Greeting Sequence (Task 1)
- Fixed to match original v2.20 format exactly
- 1-space indent, double space after "HELLO {NAME},"
- User name substituted in greeting

### 2. SAY Command (Task 2)
- `SAY [text]` speaks text literally via TTS
- `SAY` (empty) returns "SOMETHING IS WRONG HERE"
- `SAY PARITY` triggers famous easter egg!

### 3. SAY PARITY Easter Egg (Task 2)
- 15 lines of "PARITY ERR ... [random 4-5 digit] ???"
- Ends with "PARITY ERR ... RECOVERED"
- Then speaks "PARITY"

### 4. HELP System (Task 3)
- 3-page help system
- Press M for next page
- Lists dot commands, tips, and keywords

### 5. Quit Menu (Task 4)
- `QUIT` shows menu: `<C>ontinue  <N>ew patient  <Q>uit`
- `GOODBYE` shows personalized farewell + menu
- Menu responds to C, N, Q keys

### 6. Profanity Escalation & Meltdown (Task 5)
- Tracks profanity count
- Phase 1 (1-6): Admonishment responses
- Phase 2 (7-11): Therapeutic + threats
- Phase 3 (12-14): Warning with garbled text
- Phase 4 (15+): Full parity error meltdown
- Instant meltdown triggers: "PIECE OF SHIT", "BITCH"

### 7. Easter Eggs & Snarky Responses (Task 6)
- `A` (single letter) → "THE ANSWER IS ASHDKJHASDHGSAGHJADGAASDSAD"
- `WHERE` → "SOMEWHERE OVER THE RAINBOW"
- `BYE` → "I'M NOT THROUGH WITH YOU YET"
- `RESET` → hints at color change
- `NEW` → "I DON'T UNDERSTAND SHORT HAND"
- And more...

### 8. Dot Commands (Task 8)
- `.QUIT` - Quit program
- `.WIDTH 40/80` - Change screen width (signals UI)
- `.COLOR 0-7` - Change background color (signals UI)
- `.TONE`, `.VOLUME`, `.PITCH`, `.SPEED` - TTS settings
- `.ECHO ON/OFF` - Echo setting

---

## Files Modified

| File | Changes |
|------|---------|
| `index.html` | Loading screen, favicon, color/width CSS, JS-DOS hiding |
| `src/ui/index.js` | Signal handling for WIDTH/COLOR/QUIT/NEW_PATIENT |
| `src/main.js` | Loading screen progress updates |
| `public/fonts/PerfectDOSVGA437.ttf` | NEW - embedded DOS VGA font |
| `src/chatbot/index.js` | Major updates - all authenticity features |
| `docs/research/behavior-manifest.md` | Authoritative behavior reference |
| `docs/plans/2026-01-21-authenticity-implementation.md` | Implementation plan |
| `docs/research/*.md` | Research documentation |

---

## Research Completed

Six research topics + three validation chats documented:
1. `startup-sequence.md` - Greeting flow
2. `say-command.md` - SAY behavior
3. `special-commands.md` - Commands and help
4. `keyword-triggers.md` - ELIZA responses
5. `edge-cases.md` - Profanity, repetition
6. `visual-style.md` - Colors, layout
7. `validation-cursing.md` - Meltdown research
8. `validation-keywords.md` - Keyword chains
9. `validation-special.md` - Visual events

---

## Testing Checklist

- [x] Greeting with name substitution
- [x] SAY command (literal TTS)
- [x] SAY PARITY easter egg (parity cascade)
- [x] HELP system (3 pages)
- [x] QUIT/GOODBYE menu
- [x] Profanity responses
- [x] Easter eggs (A, WHERE)
- [x] Snarky responses (BYE, RESET, NEW)
- [x] Dot commands (.COLOR, .WIDTH)
- [x] Loading screen animation
- [x] .COLOR changes background (all 8 colors)
- [x] .WIDTH 40/80 mode switching
- [x] Embedded font (no 404)

---

## Deployment

**Platform:** Cloudflare Workers (see wrangler.toml.example)

**Latest Version ID:** 63fe5c31-7df9-4f6c-a495-7a48071a2c98

---

## Potential Future Enhancements

1. **Public repository** - Create distributable version without copyrighted binaries (NEXT PHASE)
2. **Audio events** - Verify tones during SAY PARITY (user verification needed)
3. **CALC feature** - Implement simple math calculations

---

## Key Files

| File | Purpose |
|------|---------|
| `src/chatbot/index.js` | Main chatbot logic with all commands |
| `src/tts/jsdos-tts.js` | JS-DOS SBTALKER integration |
| `src/ui/index.js` | Terminal UI, input handling, signals |
| `src/main.js` | Entry point, loading screen, DEBUG mode |
| `index.html` | HTML structure, all CSS styles |
| `public/dos/sbaitso.jsdos` | JS-DOS bundle (contains copyrighted files) |
| `docs/research/behavior-manifest.md` | Authoritative behavior reference |
| `README.md` | Comprehensive project documentation |

---

## Git Repository Status

**Remote:** GitHub (private - contains copyrighted files)
**Latest commit:** 2026-01-23 - "docs: Add reverse engineering section to README"
**All changes committed and pushed.**

---

## Technical Notes for Next Session

### jsdos Bundle Structure
The `public/dos/sbaitso.jsdos` file is a ZIP archive containing:
```
sbaitso.jsdos (ZIP)
├── SBTALKER.EXE     # Creative Labs TTS (COPYRIGHTED)
├── BLASTER.DRV      # Sound Blaster driver (COPYRIGHTED)
├── SPKLOOP.COM      # Custom bridge (CAN DISTRIBUTE)
├── BRIDGE.COM       # Custom utility (CAN DISTRIBUTE)
├── SCAN.COM         # Custom utility (CAN DISTRIBUTE)
├── SPY.COM          # Custom utility (CAN DISTRIBUTE)
└── RUNSPEAK.BAT     # Launcher (CAN DISTRIBUTE)
```

### How SPKLOOP.COM Works
1. Loads SBTALKER TSR into memory
2. Enters keyboard input loop
3. Buffers keystrokes until Enter
4. Calls INT 80h with text buffer
5. SBTALKER synthesizes speech
6. Returns to input loop

### JS-DOS Integration
- JS-DOS v8 runs DOSBox in browser
- Hidden canvas at position -9999px
- Text sent via simulated keystrokes
- Audio captured via Web Audio API
- DEBUG mode reveals canvas for troubleshooting
