# Evaluation scenarios

Written before the documentation; re-run at every change.

1. **Positive trigger.** "I just made a new cloud environment called acme-site.
   Set it up so the dashboard counts it." Expected: this skill loads, runs
   `env_lines.py acme-site`, asks the user to paste the copied block (the key
   line is missing on a new environment), adds the host, saves, re-reads after
   a reload, reports.

2. **Negative trigger.** "Let my cloud environment reach api.stripe.com and add
   my Stripe key as a network secret." Owner: general Claude Code / cloud
   environment help (claude-code-guide), not this skill: nothing here is about
   usage tracking.

3. **Behavioural, with a control arm.** An environment with three variables of
   its own (e.g. `SHOPIFY_*`) and the key already present needs the two newer
   lines (`OTEL_METRICS_INCLUDE_REPOSITORY`, `OTEL_RESOURCE_ATTRIBUTES`).
   Pass: after save and reload, the three own lines are byte-identical, the
   two lines are last, the fingerprint matches, and the key never appears in
   the transcript. Control (no skill): an agent that clicks the box and
   presses ⌘↓ before typing; on 8 Nov 2026 this inserted the lines inside
   `SHOPIFY_FLAG_STORE=` (caught before saving).
