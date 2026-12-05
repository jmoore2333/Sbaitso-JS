# Third-Party Components

This project's own code is MIT-licensed (see [LICENSE](LICENSE)). The
components below come from others and are not covered by that license. This
file says what each one is, where it comes from and what is known about its
terms.

## js-dos 8.5.4

- **What:** the DOS emulator player that runs SBTALKER in the page. It runs
  DOSBox compiled to WebAssembly.
- **Author:** Alexander Guryanov (caiiiycuk), <https://js-dos.com>
- **License:** GPL-2.0, per the `license` field of the `js-dos@8.5.4` npm
  package.
- **DOSBox:** GNU General Public License, version 2 or (at your option) any
  later version, per its source files. <https://www.dosbox.com>
- **How it is used:** the browser loads js-dos at runtime from jsDelivr
  (`https://cdn.jsdelivr.net/npm/js-dos@8.5.4/`). `index.html` loads
  `js-dos.js` and `js-dos.css` with Subresource Integrity hashes, and js-dos
  then fetches its emulator files from the same version's `dist/emulators/`
  folder (the `pathPrefix` in `src/tts/jsdos-config.js`). No js-dos or DOSBox
  file is stored in this repository or copied into the build output.

## Perfect DOS VGA 437 font

- **File:** `public/fonts/PerfectDOSVGA437.ttf` (its internal name is
  "Perfect DOS VGA 437 Win")
- **Author:** Zeh Fernando
- **Terms:** not confirmed with the author by this project. The font file
  itself contains no license text. The font is widely distributed as free for
  personal and commercial use; [dafont](https://www.dafont.com/perfect-dos-vga-437.font)
  lists it as "100% Free". A 2017 thread on Fedora's legal mailing list
  ("Perfect DOS VGA 437 - is it okay to package this font?") quotes the
  author, by e-mail, as saying it is free to use for any purpose.
- It is **not** covered by this repository's MIT license.

## SBTALKER.EXE and BLASTER.DRV

- **What:** SBTALKER.EXE is the text-to-speech program (a DOS TSR) that
  Creative shipped with its Sound Blaster software, and BLASTER.DRV is the
  Sound Blaster driver it loads. They are proprietary programs from Creative
  Technology Ltd. SBTALKER's speech engine comes from First Byte Software.
- **Not in this repository**, and **not covered by its license**. To build
  the JS-DOS bundle, you supply your own copies (see
  [dos-bundle/creative-labs/README.md](dos-bundle/creative-labs/README.md)).
- The bundle served by the live site contains them. They run inside the
  emulated DOS machine in your browser.
- Sound Blaster is a trademark of Creative Technology Ltd. This project is an
  unofficial fan recreation, not affiliated with or endorsed by Creative.

## Cloudflare Web Analytics (live site only)

- The live site, <https://sbaitso-js.bdvc.club>, has Cloudflare Web
  Analytics turned on. Cloudflare adds its beacon script (from
  `static.cloudflareinsights.com`) to the page, and the beacon reports page
  views to `cloudflareinsights.com`. The script is not part of this
  repository; the Content-Security-Policy in `public/_headers` allows these
  two hosts for it.
- Cloudflare says Web Analytics uses no client-side state such as cookies or
  localStorage, and does not fingerprint visitors:
  <https://www.cloudflare.com/web-analytics/>

## Build tools

Vite and Wrangler are development dependencies (see `package.json`) and are
not deployed. The only Vite code that reaches the site is the small
module-preload polyfill that Vite adds to the built JavaScript (Vite is
MIT-licensed).
