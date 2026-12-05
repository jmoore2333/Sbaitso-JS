# Security Policy

## Reporting a vulnerability

Please report security problems privately, through GitHub's private
vulnerability reporting: open this repository's **Security** tab and choose
**Report a vulnerability**. Do not open a public issue, pull request or
discussion for a vulnerability.

Include what you found, the steps to reproduce it, and the impact you expect.
Follow-up happens in the private advisory thread.

## Supported versions

Only the latest code on the `main` branch, and the site deployed from it, are
supported. Fixes are not backported to older commits.

## Scope

Sbaitso-JS is a static, client-side site:

- Cloudflare Workers Static Assets serves the HTML, JavaScript, font and
  JS-DOS bundle. There is no server-side code.
- There are no accounts and no stored user data. The chatbot, its crisis
  keyword check and the speech engine all run in your browser. What you type
  never leaves it.
- The crisis resources the app shows are plain links. Nothing is sent when
  they appear.
- The site runs one third-party runtime, js-dos, pinned to one version on
  the jsDelivr CDN. `index.html` loads its two entry files with Subresource
  Integrity; js-dos then fetches its emulator files from the same pinned
  version.
- Apart from loading the site and js-dos, the only network traffic is
  Cloudflare Web Analytics on the live site: Cloudflare adds its beacon
  script, which reports page views to Cloudflare. The site itself sends no
  other data.
- The Creative Labs DOS programs (SBTALKER.EXE and BLASTER.DRV) are not in
  this repository. They run inside the emulated DOS machine.

In scope:

- Script injection or HTML injection in the page.
- Anything that makes what you type leave the browser.
- Ways to make the site load or run code it should not, such as gaps in the
  Content-Security-Policy or other headers in `public/_headers`. The live
  site's console shows one CSP error per page view for an inline script that
  Cloudflare injects. Blocking that script is intended: the comment in
  `public/_headers` explains why.
- Problems in the build, the deploy guard (`scripts/check-deploy.mjs`) or CI
  that could publish files that should not be public.

Out of scope:

- Bugs in js-dos, DOSBox or Cloudflare's platform: please report those to
  their maintainers, but tell us if the way this site uses them is exploitable.
- A tab that uses a lot of CPU or memory while the emulator runs.
- Findings that need a compromised browser, device or network.
- Messages the crisis keyword check does not catch. It is a simple keyword
  check, not a safety system; please report gaps as a regular issue.
