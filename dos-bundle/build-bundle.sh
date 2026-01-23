#!/bin/bash

# Build sbaitso-v2.jsdos bundle for JS-DOS
# Combines Creative Labs binaries with custom bridge utilities
#
# IMPORTANT: JS-DOS v8 requires:
#   1. Uncompressed zip (store mode, -0 flag)
#   2. .jsdos/ directory as the FIRST entry in the archive
#   3. dosbox.conf with Unix (LF) line endings, NOT Windows (CRLF)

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
        echo "These files are easily searchable on Google or archive.org,"
        echo "or you may have them on original Sound Blaster media."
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

# Create the jsdos bundle (it's just a zip file)
# IMPORTANT: Must use store mode (-0) and add .jsdos/ FIRST
echo "Packaging..."
cd "$BUNDLE_DIR"
rm -f "$OUTPUT_FILE"
# First, add .jsdos directory and its contents
zip -0 "$OUTPUT_FILE" .jsdos/ .jsdos/dosbox.conf
# Then add the remaining files
zip -0 "$OUTPUT_FILE" *.EXE *.DRV *.COM 2>/dev/null || zip -0 "$OUTPUT_FILE" SPKLOOP.COM BLASTER.DRV SBTALKER.EXE
cd - > /dev/null

# Cleanup
rm -rf "$BUNDLE_DIR"

echo ""
echo "==================================="
echo "  Bundle created successfully!"
echo "==================================="
echo "Output: $OUTPUT_FILE"
echo "Size: $(ls -lh "$OUTPUT_FILE" | awk '{print $5}')"
echo ""
echo "You can now run: npm run dev"
