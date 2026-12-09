#!/usr/bin/env bash
# Netlify example 03: post-deploy header checks with curl.
# Usage: bash 03-check-headers.sh https://<site>.netlify.app
# In run-examples.mjs it runs against the local server, which emulates the proposed netlify.toml headers
# (it is NOT a Netlify deploy: compression and Netlify's CDN headers can only be checked on the live site).
set -u
BASE="${1:?usage: $0 BASE_URL}"
fail=0
check() { if [ "$2" = 0 ]; then echo "PASS $1${3:+ ($3)}"; else echo "FAIL $1${3:+ ($3)}"; fail=1; fi; }
# --noproxy for localhost only; a live check goes through the normal proxy.
CURL=(curl -sS --max-time 60 -D - -o /dev/null)
case "$BASE" in http://127.0.0.1*|http://localhost*) CURL+=(--noproxy '*') ;; esac
header() { grep -i "^$2:" <<<"$1" | head -1 | cut -d' ' -f2- | tr -d '\r'; }

h=$("${CURL[@]}" "$BASE/vendor/opencv-4.13.0.js")
status=$(head -1 <<<"$h" | cut -d' ' -f2)
[ "$status" = 200 ]; check "OpenCV file is served (200)" $? "$status"
ct=$(header "$h" content-type)
[[ "$ct" == *javascript* ]]; check "OpenCV file is served as JavaScript" $? "$ct"
cc=$(header "$h" cache-control)
[[ "$cc" == *immutable* && "$cc" == *max-age=31536000* ]]; check "OpenCV file is immutable for a year" $? "$cc"

WORKER=/js/worker/cv-worker.js
h=$("${CURL[@]}" "$BASE$WORKER")
# The knowledge runner serves knowledge/, not site/, so the real worker is a 404 there.
# Only in that local case, fall back to a knowledge-example script as a stand-in.
if [ "$(head -1 <<<"$h" | cut -d' ' -f2)" != 200 ]; then
  case "$BASE" in
    http://127.0.0.1*|http://localhost*)
      echo "NOTE $WORKER not served here (knowledge/ server, not site/); using a knowledge-example script as stand-in"
      h=$("${CURL[@]}" "$BASE/opencv-js-expert/examples/01-pixel-bgr-hsv/worker.js") ;;
  esac
fi
status=$(head -1 <<<"$h" | cut -d' ' -f2)
[ "$status" = 200 ]; check "worker script is served (200)" $? "$status"
cc=$(header "$h" cache-control)
[[ "$cc" == *must-revalidate* ]]; check "worker script revalidates" $? "$cc"
ct=$(header "$h" content-type)
[[ "$ct" == *javascript* ]]; check "worker script is served as JavaScript" $? "$ct"

h=$("${CURL[@]}" "$BASE/vendor/opencv-4.12.0.js")
status=$(head -1 <<<"$h" | cut -d' ' -f2)
[ "$status" = 404 ]; check "a missing script is a 404, not a 200 HTML fallback" $? "$status"

# Live site only: Netlify should compress the 10.5 MiB file in transit (docs/04 §4.3, still an assumption).
if [[ "$BASE" == https://* ]]; then
  enc=$(curl -sS -D - -o /dev/null -H 'Accept-Encoding: br, gzip' "$BASE/vendor/opencv-4.13.0.js" | grep -i '^content-encoding:' | tr -d '\r')
  [ -n "$enc" ]; check "OpenCV file is compressed in transit" $? "$enc"
else
  echo "NOTE compression not checked: local emulation, not Netlify"
fi
exit $fail
