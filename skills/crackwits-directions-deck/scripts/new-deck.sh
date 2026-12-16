#!/bin/bash
# Usage: bash new-deck.sh <target-folder> <project-name>
# Copies the deck template into a new folder and fills in the project name and cache version.
# Refuses a folder that already has files, so it never overwrites a deck in progress.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
target=$1; name=$2
[[ "$name" =~ ^[a-z0-9-]+$ ]] || { echo "Project name must be lowercase letters, numbers and hyphens"; exit 1; }
if [ -d "$target" ] && [ -n "$(ls -A "$target")" ]; then echo "$target is not empty"; exit 1; fi
mkdir -p "$target"
cp -R "$here/../assets/template/." "$target/"
v=$(date +%Y%m%d%H%M)
for f in "$target/index.html" "$target/package.json"; do
  sed -i '' -e "s/{{PROJECT_NAME}}/$name/g" -e "s/{{VERSION}}/$v/g" -e "s/{{YEAR}}/$(date +%Y)/g" "$f"
done
(cd "$target" && npm install --package-lock-only --silent)
echo "Deck template ready in $target"
grep -o '{{[A-Z0-9_]*}}' "$target/index.html" "$target/deck.json" | sort | uniq -c | sort -rn | head -40
