#!/usr/bin/env bash
# Netlify example 02: verify the vendored OpenCV.js file before committing or deploying it.
# Usage: bash 02-verify-vendor-checksum.sh path/to/opencv-4.13.0.js
# Expected values: docs/01 §1.1 (official 4.13.0 single-file build from docs.opencv.org/4.13.0/opencv.js).
set -u
FILE="${1:?usage: $0 path/to/opencv-4.13.0.js}"
EXPECTED_SHA="63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0"
EXPECTED_SIZE=10964323
fail=0
check() { if [ "$2" = 0 ]; then echo "PASS $1${3:+ ($3)}"; else echo "FAIL $1${3:+ ($3)}"; fail=1; fi; }

verify() {  # prints nothing; returns 0 if the file matches size and hash
  [ "$(wc -c < "$1")" -eq "$EXPECTED_SIZE" ] && [ "$(sha256sum "$1" | cut -d' ' -f1)" = "$EXPECTED_SHA" ]
}

size=$(wc -c < "$FILE")
[ "$size" -eq "$EXPECTED_SIZE" ]; check "size is $EXPECTED_SIZE bytes" $? "$size"
sha=$(sha256sum "$FILE" | cut -d' ' -f1)
[ "$sha" = "$EXPECTED_SHA" ]; check "SHA-256 matches the official 4.13.0 build" $? "${sha:0:12}…"
head -c 2000 "$FILE" | grep -q "<html" ; [ $? -ne 0 ]; check "file is JavaScript, not an HTML error page" $?
grep -q "data:application/octet-stream;base64," "$FILE"; check "WebAssembly is embedded (single-file build, no .wasm request)" $?

# Negative control: a one-byte change must be caught.
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cp "$FILE" "$tmp/opencv.js"; printf ' ' >> "$tmp/opencv.js"
! verify "$tmp/opencv.js"; check "negative control: a modified copy is rejected" $?
exit $fail
