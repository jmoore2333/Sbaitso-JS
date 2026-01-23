# Dr. Sbaitso Research Framework

## Purpose
Document exact behaviors of original Dr. Sbaitso to ensure JS port authenticity.

## Test Instances
- localhost:8789 - Startup sequence
- localhost:8790 - SAY command
- localhost:8791 - Special commands
- localhost:8792 - Keyword triggers
- localhost:8793 - Edge cases
- localhost:8794 - Visual style

## Research Documents
Each agent writes findings to its own file:
- `startup-sequence.md` - Intro flow, name entry, greeting
- `say-command.md` - SAY HELLO, SAY PARITY, etc.
- `special-commands.md` - EXIT, QUIT, PARITY, HELP
- `keyword-triggers.md` - Emotional keywords (LOVE, HATE, FEAR)
- `edge-cases.md` - Profanity, repetition, nonsense
- `visual-style.md` - Colors, layout, fonts

## Document Template
Each research doc should follow:
```markdown
# [Topic] Research

## Test Environment
- URL: localhost:XXXX
- Date: YYYY-MM-DD

## Findings

### [Test Case 1]
**Input:** [what was typed]
**Output:** [exact response text]
**Notes:** [any special behaviors, sounds, delays]

### [Test Case 2]
...

## Summary
[Key patterns discovered]

## Screenshots
- [description]: filename.png
```

## Execution Plan
Run agents SEQUENTIALLY (one completes before next starts):
1. startup-agent → writes startup-sequence.md
2. say-agent → writes say-command.md
3. special-agent → writes special-commands.md
4. keyword-agent → writes keyword-triggers.md
5. edge-agent → writes edge-cases.md
6. visual-agent → writes visual-style.md

## Final Output
Compile all findings into `behavior-manifest.md`
