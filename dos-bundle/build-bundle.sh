#!/bin/bash

# Build sbaitso-v2.jsdos bundle for JS-DOS
# Combines Creative Labs binaries with custom bridge utilities
#
# IMPORTANT: JS-DOS v8 requires:
#   1. Uncompressed zip (store mode, -0 flag)
#   2. .jsdos/ directory as the FIRST entry in the archive
#   3. dosbox.conf with Unix (LF) line endings, NOT Windows (CRLF)
#
# The archive is reproducible (fixed timestamps and permissions, no extra
# attributes): vite.config.js hashes it into the bundle URL to bust js-dos's
# OPFS cache, so the hash should only change when the contents do.

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BUNDLE_DIR="$SCRIPT_DIR/bundle-staging"
OUTPUT_FILE="$SCRIPT_DIR/../public/dos/sbaitso-v2.jsdos"

echo "==================================="
echo "  Sbaitso JS-DOS Bundle Builder"
echo "==================================="

# Check for required Creative Labs files
REQUIRED_FILES=(
    "SBTALKER.EXE"
    "BLASTER.DRV"
)

echo ""
echo "Checking for Creative Labs files..."
for file in "${REQUIRED_FILES[@]}"; do
    if [ ! -f "$SCRIPT_DIR/creative-labs/$file" ]; then
        echo "ERROR: Missing required file: creative-labs/$file"
        echo ""
        echo "Please obtain the original Dr. Sbaitso files and place them in:"
        echo "  $SCRIPT_DIR/creative-labs/"
        echo ""
        echo "Required files:"
        for f in "${REQUIRED_FILES[@]}"; do
            echo "  - $f"
        done
        echo ""
        echo "They are not in this repository. Copy them from Sound Blaster"
        echo "software you own; see dos-bundle/creative-labs/README.md."
        exit 1
    fi
    echo "  Found $file"
done

# Check for custom utilities
echo ""
echo "Checking custom utilities..."
if [ ! -f "$SCRIPT_DIR/custom/SPKLOOP.COM" ]; then
    echo "ERROR: Missing custom/SPKLOOP.COM"
    exit 1
fi
echo "  Found SPKLOOP.COM"

# Warn if the committed SPKLOOP.COM was not reassembled after an ASM change
if command -v nasm &> /dev/null && [ -f "$SCRIPT_DIR/custom/SPKLOOP.ASM" ]; then
    CHECK_COM="$(mktemp)"
    if nasm -f bin -o "$CHECK_COM" "$SCRIPT_DIR/custom/SPKLOOP.ASM" && cmp -s "$CHECK_COM" "$SCRIPT_DIR/custom/SPKLOOP.COM"; then
        echo "  SPKLOOP.COM matches SPKLOOP.ASM"
    else
        echo "WARNING: custom/SPKLOOP.COM does not match custom/SPKLOOP.ASM. Reassemble it:"
        echo "  nasm -f bin -o dos-bundle/custom/SPKLOOP.COM dos-bundle/custom/SPKLOOP.ASM"
    fi
    rm -f "$CHECK_COM"
fi

# Create staging directory
echo ""
echo "Creating bundle..."
rm -rf "$BUNDLE_DIR"
mkdir -p "$BUNDLE_DIR/.jsdos"

# Copy Creative Labs files
cp "$SCRIPT_DIR/creative-labs/SBTALKER.EXE" "$BUNDLE_DIR/"
cp "$SCRIPT_DIR/creative-labs/BLASTER.DRV" "$BUNDLE_DIR/"

# Copy custom utilities
cp "$SCRIPT_DIR/custom/SPKLOOP.COM" "$BUNDLE_DIR/"
cp "$SCRIPT_DIR/custom/dosbox.conf" "$BUNDLE_DIR/.jsdos/"

# Convert dosbox.conf to Unix line endings (CRLF -> LF)
# JS-DOS v8 fails to parse bundles with CRLF line endings
if command -v sed &> /dev/null; then
    sed -i.bak 's/\r$//' "$BUNDLE_DIR/.jsdos/dosbox.conf"
    rm -f "$BUNDLE_DIR/.jsdos/dosbox.conf.bak"
fi

# Fixed permissions and timestamps keep the archive byte-for-byte reproducible
chmod 755 "$BUNDLE_DIR/.jsdos"
chmod 644 "$BUNDLE_DIR/.jsdos/dosbox.conf" "$BUNDLE_DIR/SBTALKER.EXE" "$BUNDLE_DIR/BLASTER.DRV" "$BUNDLE_DIR/SPKLOOP.COM"
find "$BUNDLE_DIR" -exec touch -t 199201010000 {} +

# Create the jsdos bundle (it's just a zip file)
# IMPORTANT: Must use store mode (-0) and add .jsdos/ FIRST
# -X leaves out extra attributes (uid/gid, extended timestamps)
echo "Packaging..."
cd "$BUNDLE_DIR"
rm -f "$OUTPUT_FILE"
# First, add .jsdos directory and its contents
zip -0 -X "$OUTPUT_FILE" .jsdos/ .jsdos/dosbox.conf
# Then add the remaining files
zip -0 -X "$OUTPUT_FILE" SBTALKER.EXE BLASTER.DRV SPKLOOP.COM
cd - > /dev/null

# Cleanup
rm -rf "$BUNDLE_DIR"

echo ""
echo "==================================="
echo "  Bundle created successfully!"
echo "==================================="
echo "Output: $OUTPUT_FILE"
echo "Size: $(ls -lh "$OUTPUT_FILE" | awk '{print $5}')"
if command -v shasum &> /dev/null; then
    echo "Version: $(shasum -a 256 "$OUTPUT_FILE" | cut -c1-8) (bundle URL ?v= hash)"
elif command -v sha256sum &> /dev/null; then
    echo "Version: $(sha256sum "$OUTPUT_FILE" | cut -c1-8) (bundle URL ?v= hash)"
fi
echo ""
echo "You can now run: npm run dev (restart it if it is already running)"
