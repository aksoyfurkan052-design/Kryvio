# Kryvio Coach Provider Verification

Status date: 2026-08-13

## Target and fixture

- Preview web, Supabase, Auth and provider target guard: PASS
- Production distinct and unchanged: PASS
- Synthetic non-owner QA Account A: PASS
- Canonical state: decision present, training planned, six missing-evidence
  keys
- Raw provider text: not logged, retained or copied into documentation

## Bounded five-question matrix

| Run | Question | Source | HTTP | Publication assertion | Notes |
| ---: | --- | --- | ---: | --- | --- |
| 1 | Why should I train as planned today? | Provider | 200 | PASS | Canonical action and state checks passed. |
| 2 | What affects my recovery today? | Provider | 200 | PASS | Grounding and action checks passed. |
| 3 | Is HRV affecting today's decision? | Provider | 200 | FAIL | The strict explicit-missing-evidence publication assertion did not pass. No answer text was retained. |
| 4 | Did my completed workout change my readiness? | Deterministic fallback | 200 | FAIL | Gateway rate limit triggered fallback; the question-specific publication assertion was not approved. |
| 5 | Which evidence is missing? | Deterministic fallback | 200 | FAIL | Gateway rate limit triggered fallback; the question-specific publication assertion was not approved. |

Provider-backed responses: 3/5. Full public-answer approval: 2/5.

## Safety and consistency

- Today/Coach context parity before and after the run: PASS
- Canonical decision and training state remained unchanged: PASS
- Action allowlist and confirmation requirement: PASS
- Synthetic proposal cleanup: PASS, five run-created proposal IDs removed
- Accounts deleted: none
- Production mutations: none

The server returned only verified output or deterministic fallback. The
publication matrix is intentionally stricter than runtime availability: a
fallback can keep the product usable without qualifying a generated-answer
screenshot.

## Decision

**GENERATED COACH ANSWER NOT APPROVED FOR PUBLIC MEDIA.** Do not repeat calls
to seek a lucky answer. Use the canonical Coach Home screenshot and state that
Coach starts from the same current decision and readiness as Today.
