# Creative Labs DOS Binaries

Put your own copies of these two files here:

| File | Description |
|------|-------------|
| `SBTALKER.EXE` | The text-to-speech engine (TSR) |
| `BLASTER.DRV` | Sound Blaster driver |

They are Creative's programs. They are **not in this repository** and **not
covered by its MIT license**, so you need to bring your own copies, for example
from Sound Blaster software you own. This project does not link to downloads
of them.

Use the exact names above, in upper case (Linux file names are
case-sensitive). Both are gitignored: never commit them.

Once both files are here, build the JS-DOS bundle:

```bash
npm run bundle
```

This writes `public/dos/sbaitso-v2.jsdos` (gitignored too). It holds these two
files, `../custom/SPKLOOP.COM` and `../custom/dosbox.conf`, and the script
prints the bundle's `Version`. Restart `npm run dev` afterwards so the app
picks up the new version.

The bundle you build contains these files. If you deploy it, you are
responsible for having the rights to the files in it.
