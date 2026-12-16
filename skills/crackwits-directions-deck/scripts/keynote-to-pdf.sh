#!/bin/bash
# Usage: bash keynote-to-pdf.sh <deck.key> <out.pdf>
# Exports a Keynote file to PDF through Keynote itself (macOS). Keynote opens briefly and closes the file unsaved.
set -euo pipefail
key=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
out=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
osascript - "$key" "$out" <<'OSA'
on run argv
  tell application "Keynote"
    set d to open POSIX file (item 1 of argv)
    export d to POSIX file (item 2 of argv) as PDF
    close d saving no
  end tell
end run
OSA
ls -la "$out"
