# Creative Labs DOS Binaries

Place the following files from your Dr. Sbaitso distribution here:

| File | Description |
|------|-------------|
| `SBTALKER.EXE` | The text-to-speech engine (TSR) |
| `BLASTER.DRV` | Sound Blaster driver |

## Where to Find These Files

The original Dr. Sbaitso files are easily searchable on Google or archive.org,
or you may have them on original Sound Blaster installation media.

**Do not commit these files to git** - they are copyrighted by Creative Labs.

Once you have the files, run:

```bash
npm run bundle
```

This will create the JS-DOS bundle at `public/dos/sbaitso.jsdos`.
