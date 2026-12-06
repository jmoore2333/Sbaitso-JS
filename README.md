<div align="center">

# Dr. Sbaitso

### *"HELLO [USER], MY NAME IS DOCTOR SBAITSO."*

**The 1991 DOS AI therapist, faithfully recreated for the modern web.**

**Live demo: [https://drsbaitso.moore.nyc](https://drsbaitso.moore.nyc)**

[Setup Guide](#quick-start) · [How It Works](#how-it-works) · [Safety Note](#safety-note)

---

![Dr. Sbaitso Screenshot](docs/screenshots/readme-conversation.png)

</div>

> **Unofficial fan recreation.** Sbaitso-JS is not affiliated with or endorsed
> by Creative Technology Ltd. Sound Blaster is a trademark of Creative
> Technology Ltd. Other names belong to their owners.

## What is This?

In 1991, Creative Labs bundled a peculiar program with their Sound Blaster cards: **Dr. Sbaitso** (Sound Blaster Acting Intelligent Text-to-Speech Operator). Part tech demo, part ELIZA-style chatbot, it featured:

- **Robotic text-to-speech** from Creative's SBTALKER engine
- **"AI" therapist** that parodied psychology (*"TELL ME MORE ABOUT YOUR STROMBOLI"*)
- **Easter eggs** including meltdowns when you swore at it

This project brings Dr. Sbaitso to your browser with **100% authentic voice synthesis** by running the *actual* SBTALKER.EXE in an emulated DOS environment.

## Features

| Feature | Description |
|---------|-------------|
| **Authentic Voice** | Real SBTALKER.EXE via JS-DOS emulation—not an approximation |
| **Classic Chatbot** | Core original responses, commands and quirks |
| **DOS UI** | VGA colors, DOS font and the original's layout |
| **Easter Eggs** | `SAY PARITY`, profanity meltdown, and more |
| **Mobile Support** | Works on iOS Safari, Android Chrome with tap-to-start |

<details>
<summary><b>Supported Commands</b></summary>

### Chat Commands
| Command | Description |
|---------|-------------|
| `HELP` | 3-page help system; type `M` for more |
| `R` | Repeat the last response |
| `SAY [text]` | Speak text literally |
| `SAY PARITY` | Shows the parity error cascade and speaks only "PARITY" |
| `QUIT` | Quit menu: `C`ontinue, `N`ew patient, `Q`uit |
| `GOODBYE` | Personalized farewell, then the quit menu |

### Dot Commands
| Command | Description |
|---------|-------------|
| `.COLOR 0-7` | Change background (CGA palette) |
| `.WIDTH 40` / `.WIDTH 80` | 40- or 80-column display |
| `.QUIT` | Quit right away |
| `.PITCH 0-9`, `.SPEED 0-9`, `.VOLUME 0-9` | Acknowledged only: no audio effect |
| `.TONE 0-1`, `.ECHO ON`/`OFF` | Acknowledged only: no effect |

The original's `.READ` and `.PARAM` are not implemented.

### Hidden Commands
- Type `DEBUG` during loading — Reveal DOSBox window (it currently shows as a black box)
- Tap title during mobile loading — Reveal debug log

</details>

## Safety Note

Dr. Sbaitso was a tech demo, not a therapist, and neither is this recreation.

One deliberate change from the original, which had no such check: before any reply, and on the name typed at the first prompt, a narrow keyword check looks for plain first-person statements about suicide or self-harm, such as "I want to kill myself" or "I'm suicidal". Everything else gets the classic replies, so a silly conversation stays in character: the topic on its own, denials, jokes ("lol", "haha", 😂), exaggeration ("this homework makes me want to die") and idioms ("I could die laughing"). `SAY` is left alone too, since it only makes the doctor talk.

When a message matches, the app steps out of character. Instead of a classic reply it shows a short, plain message with crisis resources: in the US, call or text **988** (with Call and Text buttons); anywhere, **[findahelpline.com](https://findahelpline.com)**; in immediate danger, your local emergency number. The voice reads one line asking you to talk to a real person. A highlighted line under the terminal then keeps 988 and findahelpline.com in view for the rest of the conversation, and the conversation goes on. It is a keyword check, not a safety system: it misses distress put any other way, and it can still answer a dark joke said plainly.

The loading screen says that this is an unofficial fan recreation, not affiliated with or endorsed by Creative Technology Ltd.

## Quick Start

### Prerequisites
- Node.js 22.12+ (see `.nvmrc`)
- Your own copies of `SBTALKER.EXE` and `BLASTER.DRV` (see below)

### 1. Clone the Repository

```bash
git clone https://github.com/jmoore2333/Sbaitso-JS.git
cd Sbaitso-JS
npm install
```

### 2. Add Your DOS Binaries

`SBTALKER.EXE` and `BLASTER.DRV` are Creative's programs. They are **not in this repository** and **not covered by its license**, so building a bundle needs your own copies, for example from Sound Blaster software you own. This project does not link to downloads of them. (The live demo runs the same two files inside the emulator, from its own bundle.)

| File | Description |
|------|-------------|
| `SBTALKER.EXE` | Text-to-speech engine |
| `BLASTER.DRV` | Sound Blaster driver |

Place them in `dos-bundle/creative-labs/`, with these exact upper-case names:

```
dos-bundle/
└── creative-labs/
    ├── SBTALKER.EXE  ← Add this
    └── BLASTER.DRV   ← Add this
```

Both are gitignored, so they stay out of your commits.

### 3. Build the Bundle

```bash
npm run bundle
```

This creates `public/dos/sbaitso-v2.jsdos` (also gitignored) containing everything JS-DOS needs: your two files plus the custom `SPKLOOP.COM` bridge and `dosbox.conf`. The build script handles:
- Creating a properly structured JS-DOS bundle (ZIP with `.jsdos/` as first entry)
- Using store compression (required by JS-DOS v8)
- Converting line endings to Unix format (CRLF→LF, required by JS-DOS)
- Printing the bundle's `Version` (a hash of its contents). The app adds it to the bundle URL (`?v=<hash>`) so browsers fetch a rebuilt bundle instead of the copy JS-DOS cached. The hash is read when Vite starts: restart `npm run dev` after `npm run bundle`.

> **Windows Users:** If you can't run shell scripts, use the PowerShell version instead (it has not been tested yet):
> ```powershell
> powershell -ExecutionPolicy Bypass -File .\dos-bundle\build-bundle.ps1
> ```
> You may need to run `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser` first if you encounter execution policy errors.

### 4. Run

```bash
npm run dev
```

Open http://localhost:8787 and hear that iconic robotic voice.

### 5. Test

```bash
npm test
```

Runs the unit tests with Node's built-in test runner. They need neither a browser nor the Creative Labs files.

## How It Works

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
├─────────────────────────────────────────────────────────────┤
│  index.html          src/ui/           src/chatbot/         │
│      │                  │                   │               │
│      ▼                  ▼                   ▼               │
│  Loading Screen → Terminal UI → ELIZA Response Engine       │
│                         │                                   │
│                         ▼                                   │
│                  src/tts/jsdos-tts.js                       │
│                  (keystroke injection)                      │
├─────────────────────────────────────────────────────────────┤
│                    JS-DOS (Emulated DOSBox)                 │
├─────────────────────────────────────────────────────────────┤
│  SPKLOOP.COM          SBTALKER.EXE        BLASTER.DRV       │
│  (keyboard bridge) →  (TTS engine)    →   (SB driver)       │
│                            │                                │
│                            ▼                                │
│                   Sound Blaster Emulation                   │
├─────────────────────────────────────────────────────────────┤
│                   Web Audio API → speakers                  │
│  (an analyser here tells jsdos-tts.js when a line is done)  │
└─────────────────────────────────────────────────────────────┘
```

### The SPKLOOP Bridge

The key innovation is `SPKLOOP.COM`, a custom 693-byte DOS program that:

1. Detects the loaded SBTALKER TSR via `INT 2F` (`AX=FBFBh`)
2. Reads each line typed into JS-DOS with DOS buffered input (`INT 21h`, `AH=0Ah`)
3. Copies the text into SBTALKER's speech buffer
4. Triggers synthesis via the driver's function pointer

This bridges the gap between browser keystrokes and authentic DOS speech synthesis. The browser types a reply into SPKLOOP one line at a time, and waits until each line has been spoken before it types the next: it listens to the emulator's audio output and moves on once SBTALKER has gone quiet. Where it cannot listen, it waits a deliberately generous estimate of each line's length instead.

See [dos-bundle/custom/SPKLOOP.ASM](dos-bundle/custom/SPKLOOP.ASM) for the full annotated source, and [docs/agent-handover.md](docs/agent-handover.md) for maintainer notes.

## Deployment

### Cloudflare Workers

```bash
cp wrangler.toml.example wrangler.toml
# Set `name` to YOUR Worker (wrangler.toml is gitignored)
npm run bundle   # if the bundle is missing or out of date
npm run deploy
```

The example config serves the site as static assets (no Worker script) and keeps the `*.workers.dev` and preview URLs off; add `routes` for your own domain.

`npm run deploy` builds the site, then runs the deploy guard (`npm run check:deploy`) and the tests, and only then calls `wrangler deploy`. The guard stops the deploy if `dist/` holds unexpected files or if the JS-DOS bundle is missing, malformed or stale (built before the last change to `dos-bundle/custom/`). Run `npm run bundle` to fix the bundle.

`public/_headers` sends security headers and a Content-Security-Policy. See [SECURITY.md](SECURITY.md) for why one CSP error per page view is expected on the live site.

### Static Hosting

```bash
npm run build
npm run check:deploy
# Upload dist/ to any static host
```

`public/_headers` uses Cloudflare's `_headers` format; on other hosts, set the same headers yourself.

**Note:** The built bundle contains `SBTALKER.EXE` and `BLASTER.DRV`. Whoever deploys a copy is responsible for having the rights to the files in their bundle.

## Project Structure

```
sbaitso-js/
├── src/
│   ├── main.js               # Entry point, loading screen
│   ├── api/sbaitso.js        # Unified interface
│   ├── chatbot/index.js      # ELIZA-style responses
│   ├── chatbot/safety.js     # Crisis keyword check and message
│   ├── tts/jsdos-tts.js      # JS-DOS integration, speech pacing
│   ├── tts/jsdos-config.js   # Pinned js-dos version, bundle URL
│   ├── tts/audio-activity.js # Hears when SBTALKER stops speaking
│   └── ui/index.js           # Terminal interface
├── dos-bundle/
│   ├── build-bundle.sh       # npm run bundle (.ps1 for Windows)
│   ├── custom/               # Our bridge utilities (tracked)
│   │   ├── SPKLOOP.ASM       # Assembly source
│   │   ├── SPKLOOP.COM       # Compiled bridge
│   │   └── dosbox.conf       # Starts SBTALKER, then SPKLOOP
│   └── creative-labs/        # Your DOS files (gitignored)
├── public/
│   ├── _headers              # Security headers and CSP
│   ├── fonts/                # DOS VGA font
│   └── dos/                  # Built .jsdos bundle (gitignored)
├── scripts/check-deploy.mjs  # Deploy guard
├── test/                     # Unit tests (npm test)
└── docs/
    └── research/             # Behavior documentation
```

## Documentation

- [Behavior Manifest](docs/research/behavior-manifest.md) — Complete chatbot behavior reference
- [Visual Style](docs/research/visual-style.md) — DOS UI specifications
- [Keyword Triggers](docs/research/keyword-triggers.md) — Response pattern documentation
- [Maintainer Handover](docs/agent-handover.md) — Architecture, bundle, deploy and testing notes
- [Third-Party Components](THIRD_PARTY.md) — js-dos, the font, the Creative files, analytics
- [Security Policy](SECURITY.md) — How to report a vulnerability

## Mobile Support

Dr. Sbaitso works on mobile browsers including iOS Safari and Android Chrome. Due to browser autoplay policies, mobile users will see a **"Tap to Start"** button on the loading screen—this user gesture is required to unlock Web Audio before the emulator can produce sound.

**Mobile features:**
- Tap-to-start unlocks audio for authentic SBTALKER voice
- Slower loading animation (JS-DOS takes longer on mobile)
- Hidden debug log: tap the title during loading to reveal console output

## Known Issues & Roadmap

See [TODO.md](TODO.md) for the full list.

**Current limitations:**
- `.PITCH`, `.SPEED`, `.VOLUME`, `.TONE` and `.ECHO` are acknowledged but change nothing; `.READ` and `.PARAM` are not implemented
- Some response patterns still differ from the original
- The original may have beeped during the `SAY PARITY` cascade; that is unverified, and this version plays no beeps

**Ideas:**
- CRT shader option for extra nostalgia
- Offline/PWA support

Contributions welcome! Check `docs/research/behavior-manifest.md` for behavior specifications, and run `npm test` before opening a pull request.

## Acknowledgments

- **Creative Labs** for the original Dr. Sbaitso (1991), and **First Byte Software** for the speech technology inside SBTALKER
- **[JS-DOS](https://js-dos.com/)** for DOSBox in the browser. js-dos (GPL-2.0) is loaded at runtime from jsDelivr, not bundled here, and includes DOSBox
- **Zeh Fernando** for the Perfect DOS VGA 437 font, which is not covered by this project's MIT license; see [THIRD_PARTY.md](THIRD_PARTY.md)
- **[Anthropic Claude](https://anthropic.com)** (Opus, Sonnet) for development assistance and reverse engineering guidance
- **[Google Gemini](https://gemini.google.com)** for research assistance
- **The retro computing community** for preservation efforts

## License

MIT License — see [LICENSE](LICENSE)

**Note:** This license applies to the JavaScript code and custom bridge utilities only. `SBTALKER.EXE` and `BLASTER.DRV` are Creative's programs: they are not in this repository and not covered by its license. js-dos and the font have their own terms; see [THIRD_PARTY.md](THIRD_PARTY.md).

---

<div align="center">

*"I AM NOT A REAL DOCTOR, BUT I CAN HELP YOU WITH YOUR PROBLEMS."*

</div>
