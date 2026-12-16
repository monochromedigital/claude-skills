---
name: linear-ticket-writing-mono
description: Draft, review, or improve Linear tickets that will be executed by Claude Code (or any agent) through the Linear MCP server. Use whenever the user asks to "write a ticket," "draft an issue," "turn this into a Linear ticket," "make this a backlog item," or "review/clean up this ticket" — especially when Claude Code, an AI agent, or an MCP workflow is mentioned. Also use when the user pastes a vague task, bug report, or idea and wants it shaped into something an agent can execute end-to-end without follow-up questions. Produces tickets that are both agent-friendly (full context, clear goal, explicit constraints, testable acceptance criteria) and Linear-MCP-friendly (clean title, markdown description, real workspace labels, suggested priority/estimate, explicit relationships) so they can be handed straight to the Linear MCP `save_issue` tool without reformatting.
---

# Linear Ticket Writing

Write Linear tickets that an agent — usually Claude Code via the Linear MCP server — can pick up and finish without asking clarifying questions, and that the Linear MCP can create in a single tool call.

A good ticket here does two jobs at once. It carries enough context, intent, and acceptance criteria for an agent with zero memory of the user's prior conversations to execute it end-to-end. And it's shaped so the Linear MCP server can drop it into Linear cleanly — title in the title field, markdown body in the description field, real labels attached, priority and estimate filled in when inferable, relationships expressed as real ticket identifiers.

The user almost always wants a single deliverable: a ready-to-create ticket. Produce that, then briefly note the suggested labels, priority, estimate, and any relationships so they can confirm before the MCP call.

## When you're invoked

Common shapes the user's request will take:

- "Write a Linear ticket for X" / "Draft an issue for Y" → **draft mode**
- "Turn this into a ticket" (often with a pasted Slack message, bug report, or rough idea) → **draft mode**
- "Make this Claude-Code-ready" → **draft mode**
- "Review this ticket — is it good enough for an agent?" → **review mode**
- "Clean this up before I send it to Linear" → **review mode**

If the request is genuinely ambiguous about what the work is, ask one focused clarifying question before drafting. Otherwise draft first — it's faster to react to a concrete draft than to interview the user up front.

## The four-section ticket template

Every ticket body uses these four sections, in this order, as H2 headings. Skipping a section is almost always a mistake — if a section feels empty, that's usually a signal the ticket isn't ready, not that the section is unnecessary.

```markdown
## Context
## Goal
## Constraints
## Acceptance criteria
```

A fifth `## Links` section goes at the bottom when there are references or relationships to name — see Relationships.

### Context

What the agent needs to know that it can't discover from the codebase or a quick search. The agent has no memory of prior conversations, so anything implicit between you and the user must become explicit here.

Cover, when relevant: why this work matters now, what triggered it, what's already been tried, where the relevant code/docs/data live (with paths or links), which conventions or patterns to follow, and any domain knowledge an outsider wouldn't have. Link to related tickets, PRs, design docs, and Slack threads by URL — don't paraphrase them when a link will do.

Keep it to what the agent actually needs. Two tight paragraphs beats a page of backstory.

### Goal

One or two sentences naming the outcome. Outcome, not steps. "Users can reset their password from the login screen" is a goal; "Add a `POST /reset` endpoint and a form component" is an implementation sketch that belongs in Constraints if at all.

If the work is exploratory (research, spike), the goal is the artifact: "A written recommendation on which queue library to adopt, with tradeoffs."

### Constraints

The boundaries on how the work gets done. This is where you head off the wrong solution. Include:

- Tech choices that are fixed (language, framework, library versions)
- Files or modules to touch — and ones to leave alone
- Patterns to follow (link to an existing example in the repo when possible)
- Performance, security, accessibility, or compliance requirements
- What's explicitly out of scope
- Dependencies on other tickets or external work, with identifiers

If a constraint is "use the existing pattern in `src/auth/session.ts`", say so by path. Agents follow specific pointers; they invent things when given vague ones.

### Acceptance criteria

A bulleted checklist of testable statements. Each item should be something a reviewer (or the agent itself) can verify is done.

Good acceptance criteria are:

- Concrete: "Submitting an empty email shows the error `Email is required`"
- Independent: each bullet stands on its own
- Complete: together they describe a done ticket, including tests, docs, and any migration steps

If the ticket produces a deliverable (deck, doc, report), the criteria describe the deliverable's properties: format, length, sections, where it lives, who's seen it.

## Title rules

The title is a single line that an engineer scanning a backlog can understand without opening the ticket.

- Action-oriented: start with a verb (`Add`, `Fix`, `Refactor`, `Investigate`, `Draft`, `Migrate`, `Document`).
- Hints at the deliverable: the reader should be able to guess roughly what "done" looks like.
- ~50–80 characters. Hard cap around 100.
- No trailing punctuation, no ticket identifiers, no `[WIP]` or `[DRAFT]` prefixes.
- Avoid vague verbs alone (`Update X`, `Improve Y`) — say what about it.

**Examples:**

- Good: `Add rate limiting to public /search endpoint (100 req/min/IP)`
- Good: `Investigate why nightly ETL job started failing on 2026-05-18`
- Good: `Draft Q3 board update deck (12 slides, finance-reviewed numbers)`
- Bad: `Rate limiting` (noun pile, no verb, no scope)
- Bad: `Fix the thing in search` (vague, no deliverable)
- Bad: `Update search` (vague verb, no specifics)

## Labels

**Never invent a label taxonomy. Resolve the real one first.**

Before proposing any label, call `list_issue_labels({ team })` and work from what comes back. Workspaces differ — one may use `Bug` / `Improvement` / `Feature`, another `code` / `research` / `deliverable`. Passing a name that doesn't exist is a failed or surprising create call, not a helpful suggestion.

The flow:

1. `list_issue_labels({ team })` — read the existing set.
2. Pick the **type label** that matches the deliverable, using the workspace's own vocabulary. Match casing and spelling exactly.
3. Pick the **feature label** identifying the product surface — see `linear-feature-labels`, which owns that convention (kebab-case, reuse before creating, one per ticket in the common case).
4. Only mint a new label via `create_issue_label` when nothing in the existing set fits, and say so explicitly when you present the draft.

A ticket usually carries one type label plus one feature label. If you find yourself wanting three feature labels, that's a signal the ticket should be split — see Anti-patterns.

**Readiness is a claim you make, not a label you assume.** Some workspaces have a `claude-ready`-style label gating agent handoff; most don't. If one exists, apply it only when the pre-flight checklist passes clean. If none exists, don't create one unprompted — just state in your summary whether the ticket passed the checklist and name any gaps.

**On updates, `labels` replaces the entire set.** Any label you omit is removed. When editing an existing ticket, read its current labels first and pass the full intended set, or leave `labels` out entirely to keep them unchanged.

## Priority and estimate

Suggest these when they're inferable from context; otherwise omit and let the human set them.

- **Priority** — Linear's scale is `0` None, `1` Urgent, `2` High, `3` Medium, `4` Low. Infer from explicit user signals ("this is blocking the launch" → High/Urgent) or from the nature of the work (production outage → Urgent; nice-to-have polish → Low). Pass `0` only when you mean "deliberately unprioritized"; otherwise omit the field.
- **Estimate** (story points, usually 1/2/3/5/8). Suggest only when scope is clear. A bounded code change touching 1–2 files is typically 1–2; a multi-file feature with tests is 3–5; anything you'd estimate above 5 should probably be split. Note that `0` is a real estimate only on teams that allow zero estimates.

When you suggest either, say so briefly under the ticket: "Suggested priority: 2 (High) — user said this blocks the partner integration."

## Relationships

If the user mentions another ticket, a blocker, or a parent epic, capture it explicitly with the Linear identifier (e.g., `ENG-1423`). These are **fields on the create call**, not follow-up work:

- Parent → `parentId: "ENG-1400"`
- Blocks → `blocks: ["ENG-1450"]`
- Blocked by → `blockedBy: ["ENG-1399", "ENG-1402"]`
- Related → `relatedTo: ["ENG-1380"]`
- Duplicate of → `duplicateOf: "ENG-1355"`

The three array fields are **append-only** — passing them never removes existing relations. To remove one, use `removeBlocks` / `removeBlockedBy` / `removeRelatedTo`.

Mirror the relationships in a short `## Links` list at the bottom of the description alongside reference URLs, so a human reading the ticket in Linear sees them in prose too. For external references that deserve to be first-class attachments rather than inline markdown (a dashboard, a Figma file, a PR), pass `links: [{ url, title }]` — also append-only.

## Other fields worth setting

Populate these when the user's context makes them obvious; omit otherwise rather than guessing.

- `team` — **required on create.** Team name or ID. If unknown, call `list_teams` and ask which one rather than guessing.
- `project` — project name, ID, identifier, or slug. Null to remove.
- `state` — state type, name, or ID (e.g. `Backlog`, `Todo`). Defaults to the team's default state.
- `cycle` — cycle name, number, or ID.
- `milestone` — milestone name or ID.
- `dueDate` — ISO date. Set it whenever the user names a fixed date ("before the June 20 all-hands").
- `assignee` — user ID, name, email, or `"me"`. Leave unset unless the user specified one.
- `delegate` — agent name or ID, when the ticket is being handed to an agent directly.

## Pre-flight checklist

Run through this before declaring a ticket ready. If any answer is no, fix it or call out the gap.

1. Could a new engineer with no prior context start this ticket today and know what "done" looks like?
2. Is the goal one outcome, not several bundled together?
3. Does Context link to (not paraphrase) the relevant code, docs, and prior discussion?
4. Are constraints specific — named files, named patterns, named libraries — not vague preferences?
5. Is every acceptance criterion something a reviewer can objectively check?
6. Does the title start with a verb and hint at the deliverable?
7. Were labels resolved against `list_issue_labels` rather than invented?
8. Are priority, estimate, team, and relationships either filled in or deliberately omitted?
9. Could the Linear MCP take this description string and create the issue without you reformatting anything?

## Worked examples

Three complete tickets — a code task, a research spike, and a non-code deliverable — live in `references/examples.md`. Read that file when you want a template to pattern-match against.

## Anti-patterns to avoid

**Verb-only or noun-only titles.** `Update search` and `Rate limiting` both fail. The title needs verb + object + enough specifics to hint at done.

**Bundled tickets.** "Add rate limiting and also clean up the auth middleware and write a retention deck" is three tickets. If you can't write a single Goal sentence without using "and" between unrelated outcomes, split. Bundled tickets break agent execution because there's no single completion state.

**Missing or untestable acceptance criteria.** "It works well" and "users are happy" are not acceptance criteria. If a reviewer can't check it, the agent can't aim at it.

**Implicit context.** "You know, the thing we discussed" — the agent doesn't. Anything that lives only in chat history must be written into Context, or the agent will guess and guess wrong.

**Solution dressed up as a goal.** "Add a Redis-backed cache to the user service" presupposes the solution. The goal is the outcome (e.g., "User profile reads return in under 50ms p95"); Redis is a constraint or an implementation detail.

**Vague constraints.** "Follow our patterns" tells the agent nothing. Name the file, the function, or the existing example to follow.

**Invented labels.** Proposing `code` / `claude-ready` in a workspace that uses `Bug` / `Improvement` / `Feature` produces a ticket nobody can file. List first.

**Silently stripping labels on an update.** `labels` replaces the set. Read before you write.

## Draft mode: handoff to the Linear MCP

Structure the output so the user (or another agent) can pass it to `save_issue` in one call. Creating and updating are the same tool: **omit `id` to create, pass `id` to update.**

**Fields to populate on create:**

| Field | Value |
| --- | --- |
| `title` | single-line title, no markdown, no trailing punctuation |
| `description` | the full markdown body as one string |
| `team` | team name or ID — **required** |
| `labels` | array of label names resolved from `list_issue_labels` |
| `priority` | 0–4, if suggested |
| `estimate` | number, if suggested |
| `parentId` | parent identifier, if there is one |
| `blocks` / `blockedBy` / `relatedTo` | arrays of identifiers |
| `project`, `state`, `cycle`, `milestone`, `dueDate` | when known |
| `links` | `[{ url, title }]` for first-class attachments |

**Format the description string carefully:**

- Pass real newlines and real special characters — **do not escape the string.** No literal `\n` sequences.
- Linear renders standard markdown: H1–H3, ordered/unordered lists, bold/italic, inline code, fenced code blocks, links, blockquotes, and task lists (`- [ ]`). Avoid HTML, tables nested inside list items, and exotic markdown extensions.
- Keep code blocks fenced with triple backticks and a language hint when relevant.
- Don't wrap the whole description in quotes or a code fence — pass the markdown directly.
- To mention a user, use `@displayName`.

**Present the result to the user like this:**

1. The title on its own line.
2. The full description body in a fenced markdown block so they can copy it cleanly.
3. A short metadata summary: resolved labels, priority, estimate, team, and any relationships — plus a note on anything you deliberately left unset.
4. A one-line note on what the `save_issue` call would do, so they can confirm before you trigger it.

## Review mode: improving an existing ticket

When the user points at a ticket that already exists rather than describing new work:

1. **Read it.** `get_issue({ id })` for the current title, description, labels, and relationships. Don't review from the user's paraphrase.
2. **Score it against the pre-flight checklist.** Report per-item, and lead with the gaps rather than the passes. Be specific: "Acceptance criteria #2 isn't checkable — 'the page feels fast' has no threshold" beats "criteria could be tighter."
3. **Show the diff, not just the verdict.** For each gap, give the replacement text you'd write.
4. **Apply changes surgically.** For small targeted edits, prefer `patch` over rewriting `description` wholesale — it preserves everything you didn't mean to touch:

   ```
   save_issue({ id: "ENG-1423", patch: [
     { op: "replace", old_string: "- The page feels fast", new_string: "- Profile reads return in under 50ms p95 under the load in `docs/loadtest/`" },
     { op: "insert_after", anchor: "## Acceptance criteria", text: "\n- Migration is reversible via `npm run db:rollback`" }
   ]})
   ```

   Every anchor string must match the current content **exactly once**, the operations apply in order, and one failing operation aborts the whole save. Read the current description before composing anchors.
5. **Full rewrite** — when the ticket needs restructuring rather than patching, pass a complete `description` instead. Say plainly that you're replacing the body.
6. **Mind the label set.** If you touch `labels` at all, pass the complete intended list including ones that were already there. Omit the field to leave them alone.
7. **Confirm before writing.** A review request is not automatically an edit request. Present the proposed changes and ask, unless the user already said "clean it up" or otherwise asked you to apply them.
