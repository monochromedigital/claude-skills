---
name: cloud-env-tracking
description: Sets up, or checks, usage tracking on a Claude Code cloud environment at claude.ai/code so its token cost and skill use reach Slate, Monochrome's skills dashboard. Use when a new cloud environment was created, when asked to "set up cloud tracking", "track <environment>", "add tracking to my cloud environment" or "check my cloud environments are tracked", or when an environment is missing from the dashboard's Cloud environments panel. Not for general cloud-environment setup (network rules, secrets or setup scripts unrelated to tracking).
metadata:
  requires: "binary:python3"
---

# Cloud environment tracking

Each claude.ai cloud environment reports to Slate only after two things
are on it: a block of environment variables (which carry the upload key) and,
unless its network access is **Full**, Slate's upload address in its
allowed domains. claude.ai has no way to copy these to new environments, so
every new one needs this. The dashboard's **Cloud environments** panel (and its
**How to add one** guide) is where a missed environment shows up.

## Configuration (private, never in this skill)

- `~/.claude/skill-usage/cloud-environment.env` holds the lines, key included.
  If it doesn't exist, stop: tell the user to set up cloud tracking from the
  skill dashboard's README ("Cloud sessions") first. Don't invent values.
- `scripts/env_lines.py NAME` reads it and prints the upload host, the key's
  fingerprint and the non-secret lines with NAME filled in. `--copy` also puts
  the full block on the clipboard for the user. It never prints the key.

## Rules that don't bend

- **Never type, paste or read out the key.** Entering a token into a web form
  is not allowed for the agent. When an environment lacks the key line, run
  `env_lines.py NAME --copy` and ask the user to paste into the Environment
  variables box; then verify. Lines without the key may be typed by the agent.
- **Changing claude.ai settings needs the user's yes** for the environments
  named. A request like "set up tracking for acme" is that yes, for acme only.
- **Never alter an environment's own variables or domains.** Add lines at the
  very end; change nothing else.
- Compare the key only by fingerprint: SHA-256 of the value after
  `Authorization=Bearer `, first 12 hex digits, computed inside the page.

## Steps

1. **Prepare.** Run `python3 scripts/env_lines.py NAME` (from this skill's
   folder) for each environment: note `host`, `fingerprint` and `lines`. The
   name has no spaces; use the environment's own name as claude.ai shows it.
2. **Open claude.ai/code** in the built-in browser pane. A sign-in page means
   the user signs in there; wait for them.
3. **Open the environment menu**: the first control under the message box
   ("Environment: Cloud, …"). Note what it's set to, to restore at the end.
   Environments are listed under **Cloud**; more sit in the **More** submenu
   (hover it). A new one is made with **New environment**.
4. **Open an environment's settings by its gear icon**, which appears at the
   right of its row on hover. Clicking the row itself *selects* that
   environment for the next session instead; zoom to find the gear first.
5. **Read before writing**, with JavaScript in the page, values masked: the
   network summary row (Full / Limited · N domains / Trusted), the allowed
   domains, the variable names, and the key's fingerprint. Decide what's
   missing; touch nothing else.
6. **Environment variables** (the row of that name in the dialog):
   - Key line present and fingerprint matches: add only the missing lines.
     Put the caret at the end **with JavaScript**
     (`ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length)`),
     then type `\n` + the lines. Clicking and pressing ⌘↓ is not reliable: it
     once put text in the middle of an existing line.
   - Key line missing or fingerprint differs: `env_lines.py NAME --copy`, ask
     the user to paste at the end and save, then re-read.
   - Read the box again before saving; every original line must be unchanged.
7. **Network access**: Full needs nothing. Limited: add `host` on its own line
   (caret at the end, as above), keep **Allow package managers** ticked.
   Trusted: tell the user it must become Limited with the host and package
   managers ticked (which keeps the trusted defaults), and do it on their yes.
8. **Save changes** (find it by name; **Archive environment** sits beside it).
   Expect the "Environment updated." notice. A typing mistake: **Cancel**, then
   **Discard** in the "Discard unsaved changes?" prompt, and start that
   environment again.
9. **Reload the page and re-read** every environment you changed: the lines,
   the fingerprint, the domain, and the environment's own lines intact.
10. **Restore** the environment menu to what it was in step 3.
11. **Report** a table per environment: network, tracking lines, key match,
    own settings intact. Say that it appears on the dashboard after a session
    runs there and the next sync (every morning, or **Check for updates** on
    the Mac), and that reports are refused while Slate's database is
    over its free daily write limit (it resets at midnight UTC).

## Checking only

"Are my environments tracked?" is steps 2–5 and 10–11 for every environment,
with no edits. Missing items go in the report with the fix; make the fix only
on the user's yes.
