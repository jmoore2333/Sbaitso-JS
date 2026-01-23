# Visual Style Research (ORIGINAL)

## Test Environment
- Source: Original Dr. Sbaitso v2.20
- Date: 2026-01-21
- Version: Dr. Sbaitso 2.20
- Emulator: DOSBox via js-dos

## Color Palette

### Default Theme (Color 1 - Blue)
- **Background**: Blue (#0000AA - DOS Blue, color index 1)
- **Header box background**: Same blue as main background
- **Header box border**: White (#FFFFFF) - double-line box drawing characters
- **Title "DR SBAITSO"**: Yellow/Green (#FFFF55 - DOS bright yellow)
- **"Sound Blaster" text**: White (#FFFFFF)
- **"version 2.20" text**: White (#FFFFFF)
- **Copyright line**: Yellow/Green for "1992", white for rest
- **Separator line**: White (single horizontal line)

### Content Area Colors
- **Dr. Sbaitso responses**: White/Bright Cyan (#FFFFFF or #55FFFF)
- **User input text**: Yellow (#FFFF55) - shown after ">" prompt
- **Prompt character ">"**: Yellow (#FFFF55)
- **Cursor**: Underscore character "_", blinking

### Available Background Colors (.COLOR command)
- 0 = Black (#000000)
- 1 = Blue (#0000AA) - DEFAULT
- 2 = Green (#00AA00)
- 3 = Cyan (#00AAAA)
- 4 = Red (#AA0000)
- 5 = Magenta (#AA00AA)
- 6 = Brown (#AA5500)
- 7 = Light Gray (#AAAAAA)

## Typography

### Font Style
- DOS VGA 8x16 bitmap font (standard DOS text mode font)
- Monospace - all characters same width
- Character size: 8 pixels wide x 16 pixels tall (in 80-column mode)
- Character size: 8 pixels wide x 8 pixels tall (in 40-column mode - doubled display)

### Character Spacing
- No extra spacing between characters (standard DOS text)
- Single space between words
- Line height: 16 pixels (one character row)

### Text Case
- **Dr. Sbaitso responses**: ALL UPPERCASE
- **User input echo**: lowercase (as typed, but displayed lowercase)
- **Commands**: Case-insensitive (HELP, help, Help all work)
- **Name prompt text**: Mixed case ("Please enter your name ...")

## Layout

### Screen Dimensions
- **80-column mode** (default): 80 characters wide x 25 lines
- **40-column mode**: 40 characters wide x 25 lines (larger font)

### Header Area (Title Box)
```
+------------------------------------------------------------------+
| Sound Blaster           D R   S B A I T S O         version 2.20 |
|------------------------------------------------------------------|
|        (c) Copyright Creative Labs, Inc. 1992, all rights reserved|
+------------------------------------------------------------------+
```
- Double-line box drawing characters for border
- Single horizontal line separator between title row and copyright row
- "DR SBAITSO" is spaced out: "D R   S B A I T S O" (spaces between letters)
- Header occupies approximately top 5-6 lines including blank line after

### Content Area
- Starts after header (around line 7)
- Full width (80 characters in default mode)
- No left margin - text starts at column 0
- Dr. Sbaitso responses have 1 space indent from left edge
- User input shown with ">" prefix at column 0

### Input Area
- Same area as content (scrolling region)
- Prompt: ">" followed by cursor "_"
- Input appears in yellow after the ">"

## Special Visual States

### Initial Name Prompt
```
Please enter your name ...
```
- No ">" prompt at this stage
- Waiting for user to type name

### Greeting Sequence
```
Please enter your name ...tester
 HELLO TESTER,  MY NAME IS DOCTOR SBAITSO.

 I AM HERE TO HELP YOU.
 SAY WHATEVER IS IN YOUR MIND FREELY,
 OUR CONVERSATION WILL BE KEPT IN STRICT CONFIDENCE.
 MEMORY CONTENTS WILL BE WIPED OFF AFTER YOU LEAVE,

 SO, TELL ME ABOUT YOUR PROBLEMS.

>_
```
- User name is echoed in lowercase
- Greeting in ALL CAPS with 1-space indent
- Double comma after name "TESTER,"
- Extra space before "MY NAME"
- Blank lines separate greeting sections

### HELP Screen
- **Title**: "Sound Blaster Acting Intelligent Text to Speech Operator" (centered)
- **Underline**: Double yellow line (== characters) beneath title
- **Header box**: Disappears during HELP display on first page
- **Header box**: Reappears on subsequent help pages
- **Text color**: White for descriptions, same as normal
- **Special highlighting**: "<R>" and "<M>" shown in angle brackets
- **Command list**: Formatted with command on left, description after dash
- **Navigation**: "Hit <M> now for More HELPs" at bottom

### SAY PARITY (Error Simulation)
```
PARITY ERR ...  83390  ???
PARITY ERR ...  73134  ???
PARITY ERR ...  23672  ???
...
PARITY ERR ... RECOVERED
PARITY
```
- Multiple lines of fake parity errors
- Format: "PARITY ERR ... [5-digit random number] ???"
- Numbers are right-aligned in a column
- Ends with "PARITY ERR ... RECOVERED"
- Then speaks "PARITY"
- **No color change** - same white text on blue background
- Approximately 15-20 error lines displayed

### Quit Menu
```
>.quit
GOOD BYE TESTER
<C>ontinue   <N>ew patient   <Q>uit   .....
```
- "GOOD BYE [NAME]" message in white, ALL CAPS
- Menu options on single line
- Options formatted: "<X>option" where X is the key letter
- Dots "...." trail after options
- Same colors as normal display (white text)

### SAY Command Output
```
>say hello world
HELLO WORLD
```
- User input echoed in yellow
- Output just echoes the text after "SAY" in uppercase white

## Width Modes

### 80-Column Mode (Default)
- Header: "Sound Blaster           D R   S B A I T S O         version 2.20"
- Copyright includes "all rights reserved"
- Standard DOS 80x25 text mode

### 40-Column Mode
- Header: "Sound Blaster         DR S B A I T S O"
- Copyright: "(c)Copyright Creative Labs,Inc.1992"
- Larger, blockier characters
- Same logical layout, just fewer characters per line
- Version number not shown (space constraints)

## Box Drawing Characters

The header uses DOS box drawing characters:
- Top-left corner: single line
- Top-right corner: single line
- Bottom-left corner: single line
- Bottom-right corner: single line
- Horizontal line: single line (-)
- Vertical line: single line (|)
- Horizontal separator: single line

Note: The actual characters appear to be single-line box drawing, not double-line.

## Animation/Timing Effects

### Text Display
- Text appears character-by-character during speech synthesis
- Cursor blinks at approximately 2 Hz (standard DOS blink rate)
- Screen scrolls up when content exceeds visible area

### Color Changes
- Background color changes are instant (no transition)
- Screen clears when changing width modes

## Screenshots Captured

1. `sbaitso-original-initial.png` - Initial name prompt screen
2. `sbaitso-original-greeting.png` - Greeting in progress
3. `sbaitso-original-full-intro.png` - Full intro with prompt
4. `sbaitso-original-help.png` - Help screen page 1
5. `sbaitso-original-help-page2.png` - Help screen page 2
6. `sbaitso-original-back-to-prompt.png` - Back to normal prompt
7. `sbaitso-original-say-parity.png` - SAY PARITY error simulation
8. `sbaitso-original-quit-menu.png` - Quit menu display
9. `sbaitso-original-after-continue.png` - After continuing from quit
10. `sbaitso-original-color-0-black.png` - Black background (color 0)
11. `sbaitso-original-color-4-red.png` - Red background (color 4)
12. `sbaitso-original-color-1-blue.png` - Blue background (color 1)
13. `sbaitso-original-conversation.png` - Normal conversation showing text colors
14. `sbaitso-original-say-hello.png` - SAY command output
15. `sbaitso-original-width-40.png` - 40-column mode
16. `sbaitso-original-width-80.png` - 80-column mode

All screenshots saved to: `/Users/jmoore/Documents/Github/sbaitso-opus/.playwright-mcp/`

## Key Visual Design Observations

1. **Minimalist DOS aesthetic** - Pure text mode, no graphics
2. **High contrast** - Bright colors on dark backgrounds
3. **Consistent color coding**:
   - Yellow = user input and key highlights
   - White = Dr. Sbaitso output and general text
   - Green/Yellow = title branding
4. **ALL CAPS responses** - Distinctive Dr. Sbaitso "voice"
5. **Simple ">" prompt** - Minimal, command-line style interface
6. **Box-framed header** - Creates clear branding area
7. **Spaced-out title** - "D R   S B A I T S O" adds visual weight
8. **No fancy formatting** - No bold, italic, or font variations (pure DOS text)
