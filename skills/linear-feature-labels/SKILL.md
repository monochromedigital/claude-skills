---
name: linear-feature-labels
description: Enforce a feature-label convention when creating or editing Linear issues. Use this whenever you are drafting, creating, or editing a Linear ticket via the Linear MCP (`save_issue`, `create_issue_label`, etc.) so every ticket carries a feature label that groups it with related work. Pairs with `anthropic-skills:linear-ticket-writing`.
---

# Linear feature-label convention

Every Linear issue you create or substantively edit MUST carry at least one **feature label** identifying the product surface it belongs to. This applies in addition to any deliverable labels the team uses (e.g. `code`, `research`, `claude-ready`).

## Rules

1. **Naming**: kebab-case, 1–3 words. Use multi-word when one isn't unambiguous.
   - Good: `nda`, `agreements`, `client-lifecycle`, `email-delivery`, `pricing-engine`.
   - Bad: `NDA` (case), `client_lifecycle` (snake_case), `clientLifecycle` (camelCase), `the-client-lifecycle-stuff` (too long).
2. **Scope by team**: feature labels live in the team, not the workspace. Create them via `create_issue_label` with the `teamId` parameter.
3. **Reuse before creating**: list existing labels with `list_issue_labels({ team })` before inventing a new one. Match casing/spelling exactly.
4. **One feature per ticket** in the common case. Two is acceptable when the work genuinely spans surfaces; three is almost always a sign the ticket should be split.
5. **Retroactive tagging**: when you touch an existing untagged ticket (for any reason), add the appropriate feature label as part of the change.
6. **Drafting workflow**: before calling `save_issue` to create or update:
   - Identify the feature surface in plain English ("this is an NDA workflow ticket").
   - Map to the existing label set; create a new label only if none fits.
   - Include the feature label in the `labels` array along with whatever deliverable labels apply.

## Compatibility with `anthropic-skills:linear-ticket-writing`

That upstream skill handles ticket structure (Context / Goal / Constraints / Acceptance criteria / Links). This skill is purely about the **label slot**. Use both together: write the ticket per the upstream skill's structure, then attach labels per this convention.

## Project-specific overrides

A repository's own `CLAUDE.md` may pin a list of canonical feature labels for that project. When working in such a repo, prefer that list and only mint new labels with reason. For example, `areeba-bd` pins: `nda`, `agreements`, `currencies`, `email-delivery`, `process`.
