#!/usr/bin/env bash
# Re-import skills from ~/.claude/skills into this repo, then make them plugin-safe.
# Usage (from the repo root):  scripts/sync.sh            -> import + fix paths
#                              scripts/sync.sh --fix-only -> only fix paths
set -euo pipefail
cd "$(dirname "$0")/.."

if [ "${1:-}" != "--fix-only" ]; then
  SRC="${SKILLS_SRC:-$HOME/.claude/skills}"
  rsync -aL --delete \
    --exclude '.trash' --exclude 'synced' --exclude '.git' --exclude '.DS_Store' \
    --exclude 'node_modules' --exclude '__pycache__' --exclude '.venv' --exclude 'venv' \
    --exclude 'ms-playwright' --exclude '*.pyc' --exclude '.env' --exclude '.env.local' \
    --exclude 'runtime-state.json' \
    "$SRC/" skills/
  rm -rf skills/*/.venv skills/*/ms-playwright skills/*/runtime-state.json
fi

# Plugins install outside ~/.claude/skills, so point the SEO skills at their real folder.
# ${CLAUDE_SKILL_DIR} is filled in by Claude Code with the skill's own directory.
find skills/seo -name '*.md' -print0 | xargs -0 perl -pi -e 's#\$HOME/\.claude/skills/seo#\${CLAUDE_SKILL_DIR}#g'
find skills -path 'skills/seo-*' -name '*.md' -print0 | xargs -0 perl -pi -e 's#\$HOME/\.claude/skills/seo#\${CLAUDE_SKILL_DIR}/../seo#g'

echo "Skills: $(ls skills | wc -l | tr -d ' ')   Size: $(du -sh skills | cut -f1)"
big=$(find skills -type f -size +50M)
[ -z "$big" ] || { echo "Files over 50MB (GitHub will reject):"; echo "$big"; exit 1; }
