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
- There are no accounts and no stored user data. The chatbot and the speech
  engine run in your browser, and what you type is not sent anywhere.
- The site runs one third-party runtime, js-dos, pinned to a specific version
  on the jsDelivr CDN. Cloudflare Web Analytics may also load on the live site.
- The Creative Labs DOS programs (SBTALKER.EXE and BLASTER.DRV) are not in
  this repository. They run inside the emulated DOS machine.

In scope:

- Script injection or HTML injection in the page.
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
