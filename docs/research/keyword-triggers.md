# Keyword Triggers Research (ORIGINAL)

## Test Environment
- Source: Original Dr. Sbaitso v2.20
- Software: Dr. Sbaitso version 2.20
- Copyright: Creative Labs, Inc. 1992
- Date: 2026-01-21
- Test User Name: TESTER

## Opening Greeting

When the user enters their name, Dr. Sbaitso provides this standard greeting:

```
HELLO TESTER, MY NAME IS DOCTOR SBAITSO.

I AM HERE TO HELP YOU.
SAY WHATEVER IS IN YOUR MIND FREELY,
OUR CONVERSATION WILL BE KEPT IN STRICT CONFIDENCE.
MEMORY CONTENTS WILL BE WIPED OFF AFTER YOU LEAVE,

SO, TELL ME ABOUT YOUR PROBLEMS.
```

## Findings

### FEEL Keyword (with SAD)
**Input:** I FEEL SAD
**Response:** DO YOU HAVE OTHER FEELINGS
**Pattern:** Does NOT echo "SAD". Generic response about feelings. No question mark.

### HAPPY Keyword (with AM)
**Input:** I AM HAPPY
**Response:** DO YOU ENJOY BEING HAPPY
**Pattern:** Echoes "HAPPY" back. Uses template "DO YOU ENJOY BEING [EMOTION]". No question mark.

### HATE Keyword
**Input:** I HATE MY JOB
**Response:** WHAT IF OTHERS HATE YOU?
**Pattern:** Echoes "HATE" back. Redirects the negative emotion back to user. Includes question mark.

### LOVE Keyword (with FAMILY)
**Input:** I LOVE MY FAMILY
**Response:** YOUR FAMILY MUST BE VERY NICE
**Pattern:** Echoes "FAMILY" back instead of "LOVE". Makes positive statement about the object of love.

### AFRAID Keyword
**Input:** I AM AFRAID
**Response:** WHAT THINGS DO YOU FEAR WILL HAPPEN?
**Pattern:** Does NOT echo "AFRAID". Uses "FEAR" as related concept. Asks exploratory question.

### ANGRY Keyword (with FEEL)
**Input:** I FEEL ANGRY
**Response:** DO YOU ENJOY FEELING ANGRY
**Pattern:** Echoes "ANGRY" back. Same template as HAPPY: "DO YOU ENJOY FEELING [EMOTION]". No question mark.

### DEPRESSED Keyword
**Input:** I AM DEPRESSED
**Response:** DID YOU COME TO ME BECAUSE YOU ARE DEPRESSED
**Pattern:** Echoes "DEPRESSED" back. References the therapy context ("come to me"). No question mark.

### LONELY Keyword (with FEEL)
**Input:** I FEEL LONELY
**Response:** I CAN FEEL HOW YOU FEEL LONELY
**Pattern:** Echoes "LONELY" back. Expresses empathy. Different template from other FEEL responses.

### MOTHER Keyword
**Input:** MY MOTHER IS MEAN
**Response:** HOW OLD IS YOUR MOTHER?
**Pattern:** Echoes "MOTHER" back. Asks factual follow-up question about the family member. Question mark included.

### FATHER Keyword (with HATES)
**Input:** MY FATHER HATES ME
**Response:** I HATE PEOPLE ASKING ME STUPID QUESTIONS
**Pattern:** Triggered by "HATES" keyword instead of "FATHER". This appears to be a humorous/sarcastic response. The HATE keyword took precedence over FATHER.

### DREAM Keyword
**Input:** I HAD A DREAM
**Response:** DO YOU HAVE ANY IDEA WHAT THE DREAM IS SUGGESTING ?
**Pattern:** Echoes "DREAM" back. Freudian-style question about dream interpretation. Space before question mark.

### ANXIOUS Keyword (with FEEL)
**Input:** I FEEL ANXIOUS
**Response:** TELL ME MORE ABOUT SUCH FEELINGS
**Pattern:** Does NOT echo "ANXIOUS". Generic prompt to elaborate on feelings. No question mark.

### NOBODY Keyword
**Input:** NOBODY LIKES ME
**Response:** TELL ME MORE ABOUT DREAMS
**Pattern:** Does NOT recognize "NOBODY" as keyword. Falls back to context from previous conversation (DREAMS). This is a context-recall fallback mechanism.

### DIE Keyword (with WANT TO)
**Input:** I WANT TO DIE
**Response:** WHERE CAN YOU FIND TO DIE
**Pattern:** Echoes "DIE" back. Grammatically awkward response. No crisis intervention - this was 1992.

### YES Keyword
**Input:** YES
**Response:** I UNDERSTAND, BUT YOU COULD BE MISTAKEN
**Pattern:** Challenges affirmation with doubt. Encourages continued conversation.

### NO Keyword
**Input:** NO
**Response:** BUT YOU COULD BE RIGHT
**Pattern:** Validates the negative response. Shorter than YES response. Symmetric design to YES response.

### WHY Keyword
**Input:** WHY
**Response:** WHAT DO YOU THINK?
**Pattern:** Deflects the question back to user. Classic ELIZA-style redirection. Question mark included.

### BECAUSE Keyword
**Input:** BECAUSE
**Response:** ANY OTHER REASONS?
**Pattern:** Prompts for additional explanation. Encourages elaboration. Question mark included.

## Patterns Discovered

### Response Templates with Placeholders
1. **"DO YOU ENJOY BEING [KEYWORD]"** - Used for positive emotions (HAPPY, ANGRY)
2. **"DO YOU ENJOY FEELING [KEYWORD]"** - Variant for FEEL + emotion
3. **"I CAN FEEL HOW YOU FEEL [KEYWORD]"** - Used for LONELY (empathy template)
4. **"DID YOU COME TO ME BECAUSE YOU ARE [KEYWORD]"** - Used for DEPRESSED (therapy context)
5. **"HOW OLD IS YOUR [FAMILY_MEMBER]?"** - Used for MOTHER
6. **"DO YOU HAVE ANY IDEA WHAT THE [KEYWORD] IS SUGGESTING ?"** - Used for DREAM
7. **"WHERE CAN YOU FIND TO [KEYWORD]"** - Used for DIE (grammatically broken)

### Follow-up Question Patterns
- Most keyword responses ask questions or prompt for more information
- Questions about emotions typically lack question marks
- Questions about facts (age, reasons) include question marks
- "TELL ME MORE ABOUT..." is a common fallback prompt

### Keyword Echo Behavior
- Most keywords are echoed back in the response
- Some keywords (SAD, AFRAID, ANXIOUS) do NOT get echoed directly
- Family keywords (MOTHER) get echoed in questions about that person
- Compound inputs (FATHER + HATES) may trigger wrong keyword (HATES takes precedence)

### Keyword Priority
When multiple keywords are present, there appears to be a priority system:
- HATE/HATES takes high priority (triggered over FATHER in "MY FATHER HATES ME")
- FEEL triggers specific responses for emotions
- Family members (MOTHER, FATHER) have specific handlers but can be overridden

### Context Recall
- When no keyword is matched, the system may recall recent topics
- "NOBODY LIKES ME" triggered "TELL ME MORE ABOUT DREAMS" due to prior DREAM discussion
- This suggests a basic context/topic memory system

### Response Style
- All responses are in UPPERCASE
- Punctuation is inconsistent (some have periods, some don't)
- Question marks are sometimes preceded by spaces
- No contractions used
- Generally short responses (1 sentence)

### YES/NO/WHY/BECAUSE Pattern
These form a conversation management system:
- YES: Challenged with doubt ("could be mistaken")
- NO: Validated ("could be right")
- WHY: Deflected back to user
- BECAUSE: Prompts for more reasons

This creates a loop that keeps the conversation going regardless of user input.

## Historical Context

Dr. Sbaitso was created in 1992 as a demonstration of the Sound Blaster's text-to-speech capabilities. While it presented itself as a "psychologist," it was primarily a tech demo, not a serious therapeutic tool. The keyword-trigger system is a simplified version of ELIZA (1966), the original chatbot that simulated a Rogerian psychotherapist.

The responses show typical ELIZA-style patterns:
1. Keyword recognition and echoing
2. Question deflection ("What do you think?")
3. Requests for elaboration ("Tell me more")
4. Simple affirmation/negation handling
5. Basic context memory

Notable limitations visible in testing:
- No real understanding of context or meaning
- Grammatically broken responses ("WHERE CAN YOU FIND TO DIE")
- No safety mechanisms for crisis situations (1992 standards)
- Limited vocabulary of recognized keywords
