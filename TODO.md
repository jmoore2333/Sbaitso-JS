# TODO / Roadmap

## Known Issues

### SAY PARITY Easter Egg
- [ ] `SAY PARITY` triggers the parity error cascade text but is missing the authentic sound effects
- The original had distinctive beeping/error sounds during the cascade
- Need to capture or recreate these audio cues, limited success in ghidra/debugger analysis, although progress is being made.

### Behavior Accuracy
- [ ] Some response patterns may not perfectly match the original Dr. Sbaitso
- Ongoing work to validate against the original DOS program
- See `docs/research/behavior-manifest.md` for the current authoritative reference

### Build Script
- [x] `dos-bundle/build-bundle.sh` now handles JS-DOS v8 requirements automatically:
  - Store compression (no deflate)
  - `.jsdos/` directory as first archive entry
  - Unix line endings (CRLF→LF) for dosbox.conf
- [ ] `dos-bundle/build-bundle.ps1` added for Windows/PowerShell users - **pending testing**

### DEBUG Mode Visualization
- [ ] Typing "DEBUG" during loading reveals DOSBox window, but it appears as a black box
- The container shows but the canvas content doesn't render properly
- May be related to JS-DOS v8 behavior when container starts at 1x1px
- Audio still works correctly; this is a visual-only issue

## Recently Fixed

### Mobile Audio Support
- [x] Voice/TTS now works on mobile browsers (iOS Safari, Android Chrome, etc.)
- Mobile browsers require a user gesture before Web Audio can play
- Solution: "Tap to Start" screen on mobile unlocks audio before JS-DOS initializes
- Debug log available on mobile: tap the title during loading to reveal

## In Progress

- Validating chatbot responses against original behavior
- Fine-tuning TTS timing and speech queue handling
- Testing across different browsers and devices

## Future Improvements

### Authenticity Enhancements
- [ ] Add authentic sound effects for `SAY PARITY` error cascade
- [ ] Implement `.WIDTH 40` mode (40-column display)
- [ ] Add CRT shader option for extra nostalgia
- [ ] Record and document any remaining undiscovered easter eggs

### Technical Improvements
- [ ] Reduce JS-DOS bundle size if possible
- [ ] Add offline/PWA support
- [ ] Improve mobile touch keyboard experience
- [ ] Add keyboard shortcuts for common commands

### Documentation
- [ ] Video demo of features and easter eggs
- [ ] Comparison screenshots with original DOS version
- [ ] More detailed reverse engineering notes

### Multiplayer & Social Features
- [ ] Multi-user chat rooms - group therapy sessions with Dr. Sbaitso
- [ ] Multi-room support - different "offices" for concurrent sessions
- [ ] User authentication lobby with Neon Postgres for persistence
- [ ] Session history and conversation logs per user
- [ ] Spectator mode - watch others talk to Dr. Sbaitso

### LLM Integration ("Dr. Sbaitso 2.0")
- [ ] "Consult" feature - Dr. Sbaitso calls in a specialist (LLM) for complex questions
- [ ] Cloudflare Durable Objects for real-time state management
- [ ] Hybrid mode: classic ELIZA responses with LLM fallback
- [ ] Maintain the robotic TTS voice even for LLM-generated responses
- [ ] Easter egg: Dr. Sbaitso arguing with the LLM consultant

## Contributing

If you'd like to help with any of these items:
1. Check the existing issues on GitHub
2. Reference `docs/research/behavior-manifest.md` for behavior specifications
3. Test changes against the original DOS program when possible

## Notes for Developers

- The chatbot logic is in `src/chatbot/index.js`
- TTS integration is in `src/tts/jsdos-tts.js`
- The SPKLOOP bridge source is in `dos-bundle/custom/SPKLOOP.ASM`
- Behavior documentation is in `docs/research/`
