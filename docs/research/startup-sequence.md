# Startup Sequence Research (ORIGINAL)

## Test Environment
- Source: Original Dr. Sbaitso v2.20
- Date: 2026-01-21
- Browser: Chromium (via Playwright)
- Emulator: JS-DOS 6.22.60

## Visual Layout

### Header Box
The application displays a bordered box at the top containing:
- **Left side:** "Sound Blaster" (white text)
- **Center:** "D R   S B A I T S O" (green/yellow text, spaced letters)
- **Right side:** "version 2.20" (white text)
- **Below (centered):** "(c) Copyright Creative Labs, Inc. 1992, all rights reserved" (white text)

### Colors
- **Background:** Deep blue (DOS-style)
- **Header text:** White and green/yellow
- **Body text:** White
- **Input text:** Green/yellow (appears as lowercase for user input)
- **Border:** White double-line box around header

### Font
- DOS-style monospace bitmap font
- Standard 80x25 character mode appearance

## Startup Flow

### Step 1: Page Load / Initial State
**Screenshot:** 01-initial-load.png
**Observed:**
- Header box immediately visible
- Blue background fills main area
- JS-DOS loading happens in background (console shows: "Resolving DosBox 100%", "DosBox resolved")
- Program extraction happens (SBAITSO2.EXE, SBTALKER.EXE, etc.)

### Step 2: Name Prompt
**Screenshot:** 02-loading-progress.png, 03-name-prompt.png
**Exact text:**
```
Please enter your name ...
```
**Text details:**
- Starts at left edge (no indentation)
- "Please" has capital P, rest is lowercase
- Ends with three dots (ellipsis) followed by space
- White text color
- No visible cursor in static screenshots (blinking)

**Spoken:** Yes - Dr. Sbaitso speaks "PLEASE ENTER YOUR NAME" using text-to-speech

### Step 3: Name Entry
**Screenshot:** 04-name-entered.png
**Observed:**
- User input appears in green/yellow text
- Input is displayed in lowercase regardless of how typed
- Text appears on same line as prompt:
```
Please enter your name ...john
```

### Step 4: Greeting Sequence
**Screenshot:** 05-greeting-start.png, 06-greeting-mid.png

The greeting appears line by line with text-to-speech speaking each line:

**Line 1:**
```
 HELLO JOHN,  MY NAME IS DOCTOR SBAITSO.
```
- Indented with 1 space
- ALL CAPS
- User's name inserted (converted to uppercase: "JOHN")
- Double space between comma and "MY"
- Period at end

**Line 2:** (blank line)

**Line 3:**
```
 I AM HERE TO HELP YOU.
```
- Indented with 1 space
- ALL CAPS
- Period at end

**Line 4:**
```
 SAY WHATEVER IS IN YOUR MIND FREELY,
```
- Indented with 1 space
- ALL CAPS
- Comma at end (continues to next line conceptually)

**Line 5:**
```
 OUR CONVERSATION WILL BE KEPT IN STRICT CONFIDENCE.
```
- Indented with 1 space
- ALL CAPS
- Period at end

**Line 6:**
```
 MEMORY CONTENTS WILL BE WIPED OFF AFTER YOU LEAVE,
```
- Indented with 1 space
- ALL CAPS
- Comma at end

**Line 7:** (blank line)

**Line 8:**
```
 SO, TELL ME ABOUT YOUR PROBLEMS.
```
- Indented with 1 space
- ALL CAPS
- Period at end

### Step 5: Ready State
**Screenshot:** 07-ready-state.png
**Prompt character:** `>`
**Cursor:** Underscore `_` appears after the `>` (blinking cursor)
**Observed:**
- Blank line after "SO, TELL ME ABOUT YOUR PROBLEMS."
- `>` prompt at left edge
- Cursor position immediately after `>`
- Ready to accept user input

## Complete Greeting Text (Verbatim)

```
Please enter your name ...[USER_NAME]
 HELLO [USER_NAME],  MY NAME IS DOCTOR SBAITSO.

 I AM HERE TO HELP YOU.
 SAY WHATEVER IS IN YOUR MIND FREELY,
 OUR CONVERSATION WILL BE KEPT IN STRICT CONFIDENCE.
 MEMORY CONTENTS WILL BE WIPED OFF AFTER YOU LEAVE,

 SO, TELL ME ABOUT YOUR PROBLEMS.

>_
```

## Summary

- **Total intro lines:** 8 lines of text (plus blank lines for spacing)
- **Name prompt:** Lowercase, on a single line with ellipsis
- **Greeting style:** ALL CAPS, 1-space indent, spoken via TTS
- **Personalization:** User's name converted to uppercase and inserted
- **Prompt character:** `>` (greater-than symbol)
- **Cursor:** Blinking underscore `_`
- **Timing:** Each line spoken individually with ~1-2 second delay between lines
- **Privacy emphasis:** Two lines mention confidentiality and memory wipe

## Key Formatting Notes

1. **Name Prompt:** Mixed case ("Please enter your name ...")
2. **User Input:** Displayed in lowercase green text
3. **Dr. Sbaitso's Text:** ALL CAPS with single-space indentation
4. **Punctuation:** Periods and commas used consistently
5. **Spacing:** Double space after "HELLO [NAME]," before "MY NAME"
6. **Line Grouping:**
   - Introduction (lines 1-2)
   - Purpose (lines 3-5)
   - Privacy assurance (lines 6-7)
   - Invitation to speak (line 8)

## Screenshots Index

| Filename | Description |
|----------|-------------|
| 01-initial-load.png | Initial page load with header visible |
| 02-loading-progress.png | Name prompt appearing |
| 03-name-prompt.png | Name prompt fully loaded |
| 04-name-entered.png | User has typed "john" |
| 05-greeting-start.png | First greeting lines appearing |
| 06-greeting-mid.png | More greeting lines visible |
| 07-ready-state.png | Complete ready state with cursor |
