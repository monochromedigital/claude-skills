# Worked examples

Three complete tickets, one per deliverable type. Read this file when you want a
template to pattern-match against; the rules themselves live in `SKILL.md`.

Label names shown in the metadata lines are illustrative. Always resolve real
label names with `list_issue_labels({ team })` before the `save_issue` call —
see SKILL.md § Labels.

---

## Example 1: Code task

**Title:** `Add rate limiting to public /search endpoint (100 req/min/IP)`

**Description:**

```markdown
## Context
The public `/search` endpoint has been hit by scraping traffic three times in the past two weeks (see incident notes in `docs/incidents/2026-05-09-search-scraping.md`). We have an internal rate limiter used on `/api/v2/*` routes — see `src/middleware/rate_limit.ts` — but it isn't applied to the public search path. The product team is OK with 100 requests/minute/IP for unauthenticated traffic; authenticated users should be unaffected.

## Goal
Anonymous traffic to `/search` is capped at 100 requests/minute per IP, returning HTTP 429 with a clear error body when exceeded. Authenticated requests bypass the limit.

## Constraints
- Reuse `src/middleware/rate_limit.ts` — do not introduce a new library.
- Configuration lives in `config/rate_limits.json`; add a `search_public` entry.
- The 429 response body matches the existing shape used by `/api/v2/*` (`{ error, retry_after_seconds }`).
- Log throttled requests via the existing `logger.warn` path with `event: "rate_limit_hit"`.
- Do not change behavior for authenticated requests (token in `Authorization` header).
- Out of scope: per-user limits, distributed rate limiting across regions.

## Acceptance criteria
- 101st anonymous request from a single IP within a 60-second window returns HTTP 429.
- 429 response body matches `{ error: string, retry_after_seconds: number }`.
- Authenticated requests are not throttled regardless of volume.
- Integration test added under `tests/integration/search_rate_limit.test.ts` covering: under-limit, over-limit, authenticated bypass.
- `config/rate_limits.json` documents the new entry in the same style as existing entries.
- Throttled requests appear in logs with `event: "rate_limit_hit"`.

## Links
- Incident notes: `docs/incidents/2026-05-09-search-scraping.md`
- Existing middleware: `src/middleware/rate_limit.ts`
```

**Suggested metadata:** feature label `search`; type label `Improvement`;
priority 2 (High) — recurring incident; estimate 3; `relatedTo: ["ENG-1380"]`
(auth-bypass discussion).

---

## Example 2: Research task

**Title:** `Investigate options for replacing the in-memory job queue (write recommendation)`

**Description:**

```markdown
## Context
Our background jobs currently run through an in-process queue in `src/jobs/queue.ts`. As of last week's load test (results in `docs/loadtest/2026-05-15.md`), it drops jobs under sustained 500 req/s and has no retry semantics. Leadership wants a recommendation before the Q3 planning meeting on June 10. We've informally discussed BullMQ, Sidekiq-style approaches, and SQS, but no one has compared them in writing.

## Goal
A written recommendation on which job queue technology to adopt, with tradeoffs, that the team can act on in Q3 planning.

## Constraints
- Output is a markdown doc at `docs/proposals/job-queue-2026.md`.
- Cover at minimum: BullMQ, AWS SQS, and at least one self-hosted alternative.
- Evaluate against: throughput at 500 req/s sustained, at-least-once delivery, retry/backoff, ops burden, cost at our current scale (see `docs/infra/scale.md`), and migration cost from the current implementation.
- No code changes in this ticket. A follow-up ticket will own the actual migration.
- Length target: 1,500–2,500 words.

## Acceptance criteria
- `docs/proposals/job-queue-2026.md` exists with sections: Background, Options, Comparison table, Recommendation, Migration sketch, Open questions.
- Comparison table covers all six evaluation dimensions named in Constraints.
- Recommendation names one option and gives at least three concrete reasons.
- Doc is linked in the Q3 planning agenda (`docs/planning/q3-2026.md`).

## Links
- Load test: `docs/loadtest/2026-05-15.md`
- Current implementation: `src/jobs/queue.ts`
- Scale assumptions: `docs/infra/scale.md`
```

**Suggested metadata:** feature label `job-queue`; priority 3 (Medium) — needed
by June 10 but not blocking; estimate 3; `dueDate: "2026-06-10"`.

---

## Example 3: Non-code deliverable

**Title:** `Draft Q2 customer retention readout deck (10–12 slides, exec audience)`

**Description:**

```markdown
## Context
The exec team wants a Q2 retention readout at the all-hands on June 20. Data is already pulled — see `data/retention/q2_2026.csv` and the dashboard at https://internal.example.com/dashboards/retention. Last quarter's deck (`decks/q1_2026_retention.pptx`) is the format reference; reuse its section structure and visual style. Audience is execs, not analysts — assume they want the story, not the methodology.

## Goal
A 10–12 slide deck telling the Q2 retention story to the exec team, ready for review by the data lead before the June 20 all-hands.

## Constraints
- Output: `.pptx` saved to `decks/q2_2026_retention.pptx`.
- Match the section structure of `decks/q1_2026_retention.pptx`: TL;DR → Cohort trends → Churn drivers → What we shipped → Asks.
- Use only numbers from `data/retention/q2_2026.csv` or the linked dashboard. No invented figures.
- Each slide has a one-sentence takeaway as the title (not a topic label).
- Charts use the company template colors already present in the Q1 deck.

## Acceptance criteria
- Deck is 10–12 slides, in the order above.
- Every chart's source is cited in the speaker notes.
- TL;DR slide states the headline number and the single most important change vs Q1.
- "Asks" slide names at least one concrete decision the execs are being asked to make.
- File saved to `decks/q2_2026_retention.pptx` and the path shared in #data-readouts.

## Links
- Q2 data: `data/retention/q2_2026.csv`
- Q1 deck for format: `decks/q1_2026_retention.pptx`
```

**Suggested metadata:** feature label `reporting`; priority 2 (High) — fixed
date; estimate 2; `dueDate: "2026-06-20"`; dashboard attached via `links`
rather than only as a markdown URL.
