# Maintainer Handover

Short notes for whoever maintains Sbaitso-JS next, human or agent. The code is
the source of truth; this page points at the parts that are easy to get
wrong. User-facing setup is in the [README](../README.md), open work in
[TODO.md](../TODO.md), and third-party terms in
[THIRD_PARTY.md](../THIRD_PARTY.md).

## Architecture

```
Browser: src/ui -> src/chatbot (reply) -> src/tts/jsdos-tts.js
   | one key event at a time, through js-dos's ci.sendKeyEvent()
   v
js-dos 8.5.4 (jsDelivr): DOSBox compiled to WebAssembly
   | emulated keyboard
   v
SPKLOOP.COM (dos-bundle/custom/SPKLOOP.ASM)
   | reads a line:     INT 21h, AH=0Ah (DOS buffered input)
   | finds SBTALKER:   INT 2Fh, AX=FBFBh (returns the driver's segment and
   |                   a structure holding its entry point)
   | speaks the line:  copies it into SBTALKER's buffer, then far-calls the
   |                   entry point with AL=07h; the call returns when done
   v
SBTALKER.EXE + BLASTER.DRV (user-supplied) on an emulated Sound Blaster 16
   v
js-dos audio (an AudioWorklet in js-dos's own AudioContext) -> speakers
   | src/tts/audio-activity.js also feeds this output into an AnalyserNode,
   | so jsdos-tts.js hears when SBTALKER has finished a line
```

- `src/chatbot/index.js` holds the replies and commands. Its behavior follows
  [docs/research/behavior-manifest.md](research/behavior-manifest.md), except
  where the owner decided otherwise: the crisis safety net (a simple keyword
  check that runs before any reply and shows crisis resources) has no
  counterpart in the original.
- `src/chatbot/safety.js` is that safety net: `isCrisisMessage()`, a narrow
  list of self-harm phrasings pinned by the corpus in `test/safety.test.js`
  (its header comment lists the deliberate matches and misses), the
  message's lines and links, and the one line SBTALKER speaks.
  `Chatbot.respond()` checks every input with it before anything else, and
  the UI also checks the whole text typed at the first prompt
  (`planNameEntry()`): the name input holds 200 characters, like the chat
  input, and only an accepted name is cut to 30 letters.
- `src/ui/index.js` is the DOS-style terminal. It speaks a reply one line at
  a time; a PARITY ERR cascade is shown in full but speaks only "PARITY". It
  builds the crisis message from text nodes and links, never HTML. Its key
  guard stops the user's own keys from reaching js-dos, which would
  otherwise forward them to SPKLOOP.
- `src/tts/jsdos-tts.js` boots a hidden DOSBox and types text into SPKLOOP.
  Text reaches DOS only through `ci.sendKeyEvent()`, using an explicit US key
  table. It never dispatches DOM keyboard events: js-dos unlocks its audio on
  the first document keydown or pointerdown, and a synthetic keydown would
  use that up without unlocking anything.
- `src/tts/jsdos-config.js` pins the js-dos version, its `pathPrefix` and
  the bundle URL. The version must match the `js-dos.js`/`js-dos.css` tags
  (with SRI hashes) in `index.html`; `test/jsdos-version.test.js` checks this.
- `src/tts/audio-activity.js` is how the page hears the emulator. js-dos
  8.5.4 reports no sound events (`ci.soundFrequency()` is 0, so
  `onSoundPush` never fires) and posts its samples straight into an
  AudioWorklet. Before js-dos starts, `installAudioTap()` swaps the global
  `AudioWorkletNode` for a subclass that also connects js-dos's
  `jsdos-audio` node to an AnalyserNode, through a muted gain. js-dos's own
  path to the speakers is unchanged.
- `src/tts/index.js` falls back to a rough JavaScript formant synthesizer
  (`parser.js`, `phonemes.js`, `rules.js`, `synthesizer.js`) if js-dos fails
  to start. It is not the authentic voice.
- `dos-bundle/custom/dosbox.conf` starts `SBTALKER /dBLASTER`, then
  `SPKLOOP`. SPKLOOP has no exit command, so no spoken text can end the loop.

To change SPKLOOP, edit `SPKLOOP.ASM`, reassemble with
`nasm -f bin -o dos-bundle/custom/SPKLOOP.COM dos-bundle/custom/SPKLOOP.ASM`,
commit both files, and rebuild the bundle.

## The JS-DOS bundle

- `npm run bundle` (`dos-bundle/build-bundle.sh`; `build-bundle.ps1` on
  Windows, untested) writes `public/dos/sbaitso-v2.jsdos`. It needs your own
  `SBTALKER.EXE` and `BLASTER.DRV` in `dos-bundle/creative-labs/`.
- The bundle is a ZIP with exactly 5 entries, all stored (no compression):
  `.jsdos/` first, then `.jsdos/dosbox.conf`, `SBTALKER.EXE`, `BLASTER.DRV`
  and `SPKLOOP.COM`. `dosbox.conf` must have LF line endings: js-dos v8 fails
  silently on CRLF.
- The build is reproducible and prints a `Version`: the first 8 hex digits of
  the bundle's SHA-256. `vite.config.js` computes the same hash when Vite
  starts and the app requests `/dos/sbaitso-v2.jsdos?v=<hash>`. js-dos caches
  bundles by URL, so the hash makes browsers fetch a rebuilt bundle. Restart
  `npm run dev` after `npm run bundle`.
- The bundle, `SBTALKER.EXE` and `BLASTER.DRV` are gitignored. Never commit
  them, and never attach them to issues or pull requests.

## Speech pacing

SPKLOOP's speak call is synchronous: while SBTALKER talks, nothing reads the
keyboard. Keys typed during that time pile up in the BIOS keyboard buffer
(15 keys) and the rest are lost; on the DOS screen they show up as merged or
garbled lines. So the TTS layer types a line, waits until SBTALKER has
finished it, and only then types the next; the chat input unlocks after the
last line.

`waitForSpeechEnd()` in `src/tts/jsdos-tts.js` decides when a line is done:

- Closed loop, when the audio tap works and its AudioContext is running:
  once speech has started (level 0.01 or more), the line ends after unbroken
  quiet (below 0.001) of 750 ms, or longer for a line with a long run of
  punctuation, which SBTALKER pauses on (`longestPauseMs()`). Quiet counts
  only while the tab is visible and the AudioContext runs, and starts afresh
  when the tab comes back.
- `estimateSpeechDuration()` is an open-loop estimate that errs long on
  purpose. It caps every wait, and it is the fallback when there is no tap,
  when the AudioContext is not running yet (a keyboard-only start before the
  first key), or when no speech starts within 2 s. It must never run short:
  the tests pin the cases that once did (long runs of dots, a spelled-out W).
- The thresholds were measured on js-dos 8.5.4, whose output is exactly
  silent between lines; the comments next to the constants give the
  numbers. Measure again before changing the js-dos version. The loop cannot
  tell a stalled emulator from silence: on a very slow device, a stall of
  750 ms or more in mid-line would end the line early.

Plain keys are typed with an 8 ms hold and an 8 ms gap; Shift and Enter get
extra settle time. On the real bundle, 5/5 and 8/8 typed every character
intact, and 8/8 stayed intact with the CPU throttled 4x and with a second
emulator speaking, so 8/8 keeps one step of margin.

Also in `jsdos-tts.js`: `speak()` calls run strictly one after another.
Long lines are split (`MAX_LINE_CHARS`, below the 253 characters SPKLOOP's
DOS input buffer holds), and a reply's total length is capped
(`MAX_SPOKEN_CHARS`). Nothing is typed while the tab is hidden, because
js-dos pauses the emulator then.

## Deploying

The live site runs on Cloudflare Workers Static Assets: static files, no
Worker script.

1. `cp wrangler.toml.example wrangler.toml` (gitignored) and set `name` to
   the Worker you deploy to. `wrangler deploy` uses whatever `name` says, so
   check it before every deploy. The example keeps `workers_dev` and
   `preview_urls` off; add `routes` for a custom domain.
2. `npm run bundle` if the bundle is missing or `dos-bundle/custom/` changed.
3. `npm run deploy` runs `npm run build`, then the deploy guard
   (`npm run check:deploy`), then `npm test`, and only then `wrangler deploy`.

The guard (`scripts/check-deploy.mjs`) fails the deploy if `dist/` would
upload anything outside its allowlist (`index.html`, `assets/*.js`,
`assets/*.css`, the font and the bundle), if a required file is missing, if
`_headers` breaks Cloudflare's limits, or if the bundle is malformed or stale
(its `SPKLOOP.COM` or `dosbox.conf` differ from `dos-bundle/custom/`).
`public/.assetsignore` keeps `.gitkeep` and `.DS_Store` files from being
uploaded.

CI (`.github/workflows/ci.yml`) runs the tests, a build without the bundle
and `npm audit` on pull requests and on pushes to `main`. Branch protection
on `main` requires the check named "Test, build and audit", so keep that job
name. CI never deploys.

## Headers and CSP

`public/_headers` sends `nosniff`, a referrer policy, `X-Frame-Options:
DENY`, COOP, a Permissions-Policy, HSTS and an enforced
Content-Security-Policy on every path, plus cache rules for `/assets/*` and
`/fonts/*`. The CSP allows js-dos from jsDelivr (with `'unsafe-eval'` and
`blob:`, which js-dos needs for its emulator code, workers and
AudioWorklets) and Cloudflare Web Analytics.

Expected on the live site: Cloudflare's Bot Fight Mode injects an inline
JavaScript Detections script into each page. The CSP blocks it on purpose,
so browsers log one CSP error per page view. Per Cloudflare's docs, a failed
detection only has an effect through an Enterprise WAF rule on
`cf.bot_management.js_detection.passed`. Do not "fix" this by switching to
`Content-Security-Policy-Report-Only`, by adding `'unsafe-inline'` to
`script-src`, or by sending `Cache-Control: no-transform` (that also stops
the analytics beacon and edge compression). `test/check-deploy.test.js` pins
the enforced policy. The clean alternative, if ever needed, is a small Worker
that adds a fresh nonce to the CSP on every response; a static `_headers`
file cannot do that.

## Testing

- `npm test` runs the unit tests (`node:test`, in `test/`). They need neither
  a browser nor the Creative Labs files, and they run in CI. Keep modules
  importable in Node: guard DOM and Web Audio access.
- There is no browser test in the repository. Before a release, check the
  real thing with the real bundle: the greeting, a long `SAY`, `SAY PARITY`,
  `HELP` and `M`, an empty Enter, a crisis phrase and quitting. Listen for
  dropped or merged words.
- After rebuilding the bundle, test in a private window: a normal tab can
  keep running a bundle js-dos cached earlier.
- To see what actually reached SPKLOOP, look at the DOS screen: js-dos's
  command interface has `screenshot()`. Typing `DEBUG` on the loading screen
  shows the DOSBox window too, though it currently renders black.
