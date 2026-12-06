# TODO / Roadmap

What is still open, checked against the code. For chatbot behavior,
[docs/research/behavior-manifest.md](docs/research/behavior-manifest.md) is
the reference; section numbers below point into it.

## Open

### Behavior accuracy
- [ ] `.READ filename` and `.PARAM tvps` are not implemented. They get the
  generic "I MUST BE PROCESSING SOME GARBAGE" reply (manifest 4).
- [ ] `.PITCH`, `.SPEED`, `.VOLUME`, `.TONE` and `.ECHO` are acknowledged
  only: the reply confirms the setting, but the voice does not change. Making
  them real means passing the settings to SBTALKER through SPKLOOP
  (manifest 4).
- [ ] CALC: HELP page 2 says "He can CALCulate simple Mathematics", but there
  is no CALC handling (manifest 5.3).
- [ ] The family keywords (FATHER, MOTHER, BROTHER, HUSBAND) still fall
  through to generic replies (manifest 6.1).
- [ ] Several keywords are missing or answer differently from the
  manifest's examples: the feeling keywords (SAD, HAPPY, ANGRY and others),
  YES, NO, WHY and BECAUSE (manifest 6.2, 6.3). So do the repetition replies
  (8.2) and numbers-only input (8.3).
- [ ] The original may have played tones during the `SAY PARITY` cascade.
  That is unverified, and the recreation plays none (manifest 2.2, 10).

### Platform and tooling
- [ ] `dos-bundle/build-bundle.ps1` (Windows) has not been tested.
- [ ] js-dos logs `RuntimeError: unreachable` when the emulator is stopped
  (quitting the session). It looks harmless, but it clutters the console.
- [ ] DEBUG mode (type `DEBUG` while loading) shows the DOSBox window as a
  black box. Audio is not affected.
- [ ] Optional: send the Content-Security-Policy from a small Worker with a
  fresh nonce per request. That would let Cloudflare's injected JavaScript
  Detections script run without `'unsafe-inline'`. Today the static
  `public/_headers` blocks it on purpose; see the comment there.
- [ ] Confirm the Perfect DOS VGA 437 font's license with its author (see
  [THIRD_PARTY.md](THIRD_PARTY.md)).

## Ideas

- CRT shader option for extra nostalgia
- Offline/PWA support
- A smaller JS-DOS bundle
- A better mobile touch-keyboard experience
- Keyboard shortcuts for common commands
- A video demo, and side-by-side screenshots with the original DOS program
- More detailed reverse-engineering notes

## Done

- [x] js-dos pinned to 8.5.4 on jsDelivr, with Subresource Integrity
- [x] Replies are spoken line by line: the app waits until each line has been
  spoken before typing the next. It listens to the emulator's audio output
  to tell when a line ends, and falls back to a generous time estimate
- [x] Keys typed by the user never reach DOSBox (key guard)
- [x] SPKLOOP has no EXIT command, so spoken text can never end the speech
  loop
- [x] Reproducible bundle build that prints its version; the bundle URL
  carries that version (`?v=`), so browsers fetch a rebuilt bundle
- [x] Deploy guard (`npm run check:deploy`), run by `npm run deploy`
- [x] CI: tests, build and `npm audit` on pull requests and on pushes to
  `main`
- [x] Security headers and an enforced Content-Security-Policy
  (`public/_headers`)
- [x] Crisis safety net: a narrow keyword check runs before any reply
  (except `SAY`) and on the name typed at the first prompt; for plain
  first-person statements about suicide or self-harm the app steps out of
  character, shows crisis resources (988 in the US, findahelpline.com
  anywhere), reads one line aloud and shows a highlighted crisis line under
  the terminal for the rest of the conversation
- [x] Loading screen notice: unofficial fan recreation, not affiliated with
  or endorsed by Creative Technology Ltd.
- [x] `SAY PARITY` and the profanity meltdown show the full PARITY ERR
  cascade and speak only "PARITY" (manifest 2.2, 7.4)
- [x] An empty Enter answers "PLEASE TYPE SOMETHING" (manifest 8.1)
- [x] The lone `A` easter egg (6.4), `<R>` replay (5.1), and `<N>ew patient`
  starting a fresh session (3.4)
- [x] Pronoun reflection when replies echo the patient's words
- [x] Accessibility: labeled inputs, a live region for the conversation,
  reduced motion
- [x] Mobile: tap-to-start unlocks audio
- [x] Unit tests (`npm test`)

## Contributing

1. Check behavior against
   [docs/research/behavior-manifest.md](docs/research/behavior-manifest.md),
   and test against the original DOS program when you can.
2. Run `npm test` before you open a pull request.

## Notes for Developers

- The chatbot logic is in `src/chatbot/index.js`, the crisis keyword check
  in `src/chatbot/safety.js`
- TTS integration is in `src/tts/jsdos-tts.js`; `src/tts/audio-activity.js`
  hears when SBTALKER stops speaking
- The SPKLOOP bridge source is in `dos-bundle/custom/SPKLOOP.ASM`
- Behavior documentation is in `docs/research/`
- Maintainer notes (architecture, bundle, deploy, testing) are in
  [docs/agent-handover.md](docs/agent-handover.md)
