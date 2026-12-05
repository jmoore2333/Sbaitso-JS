# build-bundle.ps1 - Windows version of build-bundle.sh
#
# Build sbaitso-v2.jsdos bundle for JS-DOS
# Combines Creative Labs binaries with custom bridge utilities
#
# IMPORTANT: JS-DOS v8 requires:
#   1. Uncompressed zip (store mode, NoCompression)
#   2. .jsdos/ directory as the FIRST entry in the archive
#   3. dosbox.conf with Unix (LF) line endings, NOT Windows (CRLF)
#
# Entries get a fixed timestamp so rebuilding unchanged inputs gives the same
# archive: vite.config.js hashes it into the bundle URL to bust js-dos's OPFS
# cache, so the hash should only change when the contents do.
#
# Usage: powershell -ExecutionPolicy Bypass -File .\dos-bundle\build-bundle.ps1

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BundleDir = Join-Path $ScriptDir "bundle-staging"
$OutputFile = Join-Path $ScriptDir "..\public\dos\sbaitso-v2.jsdos"

Write-Host "==================================="
Write-Host "  Sbaitso JS-DOS Bundle Builder"
Write-Host "==================================="

# Check for required Creative Labs files
$RequiredFiles = @("SBTALKER.EXE", "BLASTER.DRV")

Write-Host ""
Write-Host "Checking for Creative Labs files..."
foreach ($file in $RequiredFiles) {
    $path = Join-Path $ScriptDir "creative-labs\$file"
    if (-not (Test-Path $path)) {
        Write-Host "ERROR: Missing required file: creative-labs\$file" -ForegroundColor Red
        Write-Host ""
        Write-Host "Please obtain the original Dr. Sbaitso files and place them in:"
        Write-Host "  $ScriptDir\creative-labs\"
        Write-Host ""
        Write-Host "Required files:"
        foreach ($f in $RequiredFiles) {
            Write-Host "  - $f"
        }
        Write-Host ""
        Write-Host "These files are easily searchable on Google or archive.org,"
        Write-Host "or you may have them on original Sound Blaster media."
        exit 1
    }
    Write-Host "  Found $file"
}

# Check for custom utilities
Write-Host ""
Write-Host "Checking custom utilities..."
$spkloop = Join-Path $ScriptDir "custom\SPKLOOP.COM"
if (-not (Test-Path $spkloop)) {
    Write-Host "ERROR: Missing custom\SPKLOOP.COM" -ForegroundColor Red
    exit 1
}
Write-Host "  Found SPKLOOP.COM"

# Create staging directory
Write-Host ""
Write-Host "Creating bundle..."
if (Test-Path $BundleDir) { Remove-Item -Recurse -Force $BundleDir }
New-Item -ItemType Directory -Path "$BundleDir\.jsdos" -Force | Out-Null

# Copy Creative Labs files
Copy-Item (Join-Path $ScriptDir "creative-labs\SBTALKER.EXE") $BundleDir
Copy-Item (Join-Path $ScriptDir "creative-labs\BLASTER.DRV") $BundleDir

# Copy custom utilities
Copy-Item (Join-Path $ScriptDir "custom\SPKLOOP.COM") $BundleDir

# Copy and convert dosbox.conf to LF line endings (CRLF -> LF)
# JS-DOS v8 fails to parse bundles with CRLF line endings
$dosboxConfPath = Join-Path $ScriptDir "custom\dosbox.conf"
$dosboxConf = Get-Content $dosboxConfPath -Raw
$dosboxConf = $dosboxConf -replace "`r`n", "`n"
$dosboxConfOutput = "$BundleDir\.jsdos\dosbox.conf"
[System.IO.File]::WriteAllText($dosboxConfOutput, $dosboxConf)

# Create ZIP with store compression (no compression)
# IMPORTANT: Must add .jsdos/ FIRST for JS-DOS to recognize the bundle
Write-Host "Packaging..."
if (Test-Path $OutputFile) { Remove-Item $OutputFile }

Add-Type -AssemblyName System.IO.Compression.FileSystem

$zip = [System.IO.Compression.ZipFile]::Open($OutputFile, 'Create')
$FixedTime = [DateTimeOffset]::new(1992, 1, 1, 0, 0, 0, [TimeSpan]::Zero)

try {
    # Add .jsdos/ directory entry first (empty directory marker)
    $entry = $zip.CreateEntry(".jsdos/", [System.IO.Compression.CompressionLevel]::NoCompression)
    $entry.LastWriteTime = $FixedTime
    Write-Host "  adding: .jsdos/ (stored 0%)"

    # Add dosbox.conf with LF line endings
    $entry = $zip.CreateEntry(".jsdos/dosbox.conf", [System.IO.Compression.CompressionLevel]::NoCompression)
    $entry.LastWriteTime = $FixedTime
    $stream = $entry.Open()
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($dosboxConf)
    $stream.Write($bytes, 0, $bytes.Length)
    $stream.Close()
    Write-Host "  adding: .jsdos/dosbox.conf (stored 0%)"

    # Add remaining files
    foreach ($file in @("SBTALKER.EXE", "BLASTER.DRV", "SPKLOOP.COM")) {
        $filePath = Join-Path $BundleDir $file
        $entry = $zip.CreateEntry($file, [System.IO.Compression.CompressionLevel]::NoCompression)
        $entry.LastWriteTime = $FixedTime
        $fileBytes = [System.IO.File]::ReadAllBytes($filePath)
        $stream = $entry.Open()
        $stream.Write($fileBytes, 0, $fileBytes.Length)
        $stream.Close()
        Write-Host "  adding: $file (stored 0%)"
    }
}
finally {
    $zip.Dispose()
}

# Cleanup
Remove-Item -Recurse -Force $BundleDir

Write-Host ""
Write-Host "==================================="
Write-Host "  Bundle created successfully!"
Write-Host "==================================="
Write-Host "Output: $OutputFile"
$size = [math]::Round((Get-Item $OutputFile).Length / 1KB)
Write-Host "Size: ${size}K"
$version = (Get-FileHash $OutputFile -Algorithm SHA256).Hash.Substring(0, 8).ToLower()
Write-Host "Version: $version (bundle URL ?v= hash)"
Write-Host ""
Write-Host "You can now run: npm run dev (restart it if it is already running)"
