#!/bin/bash
# Run every check on the game and say, one line each, what passed and what failed.
#   tools/check.sh          everything (npm run check): the plain-Node checks, then the ones that need headless Chrome
#   tools/check.sh quick    only the plain-Node checks (npm run check:quick): a few seconds
#   tools/check.sh quick play sound  the quick checks, then only the named Chrome checks
#                                    (sound, app, and each tools/<name>test.chrome.mjs by its name: play, hangar, ...)
#                                    (the play test is two runs: play is its first half, play2 its second)
# New checks are picked up by their names: tools/<name>test.node.mjs runs in plain Node,
# tools/<name>test.chrome.mjs needs Chrome. A check has failed if it ends with an error code, prints a line
# that starts with FAIL, or reports errors from the page. The last line counts the failures, and so does the exit code.
# Chrome draws one page at a time on a small machine, so the Chrome checks take turns behind a lock (flock).
cd "$(dirname "$0")/.." || exit 2
quick=""; only=""
for a in "$@"; do if [ "$a" = quick ]; then quick=quick; else only="$only $a "; fi; done
fails=0; ran=0; began=$SECONDS; waited=""
have() { command -v "$1" >/dev/null 2>&1; }
run() {   # name, seconds allowed, "turn" if it must wait its turn for Chrome (else ""), command...
  local name=$1 secs=$2 turn=$3; shift 3
  local t0=$SECONDS out code last cmd=("$@")
  have timeout && cmd=(timeout "$secs" "${cmd[@]}")                              # (a Mac has neither of these: it runs without)
  if [ -n "$turn" ] && have flock; then       # (the wait for a turn is not counted in the time allowed, and is added up by itself)
    exec 9>>/tmp/chrome.lock; flock 9; waited=$(( ${waited:-0} + SECONDS - t0 )); t0=$SECONDS
  fi
  out=$("${cmd[@]}" 2>&1 9>&-); code=$?
  [ -n "$turn" ] && have flock && exec 9>&-
  ran=$((ran+1))
  last=$(echo "$out" | grep -v '^[[:space:]]*$' | tail -n 1 | cut -c1-200)
  if [ $code -ne 0 ] || echo "$out" | grep -qE '^FAIL|checks FAILED|\[pageerror\]|\[console error\]|errors: [1-9]|(^|[^0-9])[1-9][0-9]* page errors'; then
    fails=$((fails+1))
    [ $code -eq 124 ] && last="ran out of time after ${secs}s"
    echo "FAIL  $name ($((SECONDS-t0))s, exit $code): $last"
    echo "$out" | grep -E '^FAIL|\[pageerror\]|\[console error\]|Error' | head -n 12 | cut -c1-300 | sed 's/^/        /'
  else echo "ok    $name ($((SECONDS-t0))s): $last"; fi
}
syntax() {   # every script must at least read as JavaScript
  local n=0 bad=0 f msg
  for f in src/*.js sw.js tools/*.mjs; do
    n=$((n+1))
    if ! msg=$(node --check "$f" 2>&1); then bad=$((bad+1)); echo "FAIL  syntax: $f"; echo "$msg" | head -n 5 | cut -c1-300 | sed 's/^/        /'; fi
  done
  ran=$((ran+1))
  if [ $bad -gt 0 ]; then fails=$((fails+1)); else echo "ok    syntax ($n files)"; fi
}
chrome() {   # name, seconds allowed, command...
  local name=$1 secs=$2; shift 2
  if [ -n "$only" ] && [ "${only/ $name /}" = "$only" ]; then return; fi
  run "$name" "$secs" turn "$@"
}

syntax
run flight 120 "" node tools/flighttest.mjs
for t in tools/*test.node.mjs; do [ -e "$t" ] && run "$(basename "$t" test.node.mjs)" 180 "" node "$t"; done
if [ -z "$quick" ] || [ -n "$only" ]; then
  # (the controls by touch, controller and keys, and the views, are checked in plain Node by controlstest.node.mjs
  # and on the real page by the play test: tools/touch.mjs, pad2.mjs and viewtest.mjs are kept for a look by hand)
  chrome sound 300 node tools/soundtest.mjs
  chrome app 300 node tools/apptest.mjs
  for t in tools/*test.chrome.mjs; do [ -e "$t" ] && chrome "$(basename "$t" test.chrome.mjs)" 600 node "$t"; done
fi
took=$((SECONDS-began))
echo "checks run: $ran, failed: $fails, took $((took/60)) min $((took%60)) s${waited:+ (of that, $waited s waiting for a turn with Chrome)}"
[ $fails -eq 0 ]
