# Kryvio Coach Grounding Repair Results

Status date: 2026-08-13

## Baseline

- Branch: `main`
- Baseline HEAD: `43cf7e3f9c172b97ad7f47bf10fa95a8316c3045`
- Baseline `origin/main`: `1a50362409b01fbe6bffe9e455588ea2555608c3`
- Existing RC1 and Devpost documentation commits were preserved.

## Defect and cause

Fresh Preview answers had described completed training and HRV trends that
were not present in the canonical state. The old boundary relied on prompt
instructions, a broad response schema and generic unsafe-text checks. It did
not bind the visible Today snapshot to the request and did not verify the
highest-risk semantic claims after generation.

## Repair

Commit `bdd2843c1b20110e876a38583fd52aac7d86306c` adds:

- a canonical client context reference shared with Today;
- account-scoped server reload and version parity checks;
- strict structured generation fields;
- deterministic high-risk semantic verification;
- one bounded regeneration;
- a canonical deterministic fallback;
- server-owned action mapping and confirmation;
- focused route, verifier and Product Truth parity tests.

Commit `3bbbe7f700f5fb92acdacd416b711493d1068392` makes two CSS contract tests
line-ending neutral for a clean Windows clone. It changes no product behavior.

No package, lockfile, migration, Supabase configuration or provider selection
changed.

## Verification

| Gate | Result |
| --- | --- |
| Focused Coach tests | PASS - 71/71 across 5 files |
| Full tests | PASS - 1,124/1,124 across 202 files |
| Root TypeScript | PASS |
| Mobile TypeScript | PASS |
| ESLint quiet | PASS |
| `npm ls --all` | PASS |
| npm audit, all dependencies | PASS - 0 known vulnerabilities |
| npm audit, production dependencies | PASS - 0 known vulnerabilities |
| Next Production / Preview | PASS / PASS |
| Production / Preview graph scans | PASS / PASS |
| Mobile Production / QA | PASS / PASS |
| Capacitor Production / QA | PASS / PASS |
| Android Release / Debug | PASS / PASS |
| Secret-value scan | PASS - 0 leaks across 5 configured keys |
| Privacy and artifact scan | PASS |
| `git diff --check` | PASS |

The Android Release artifact produced by the clean verification chain was
unsigned and remains unsuitable for store distribution.

## Clean-chain result

A second fresh clone from the source-commit chain passed `npm ci`, dependency
checks, the complete test suite, TypeScript, ESLint and all web, mobile,
Capacitor and Android builds. Generated Capacitor files had no content delta
from HEAD.

## Push result

The two source commits were pushed with a normal fast-forward. Post-push HEAD
and `origin/main` both equal
`3bbbe7f700f5fb92acdacd416b711493d1068392`; ahead/behind is `0/0`. No tag,
force push, migration or deployment occurred.

The post-push deployment check found no deployment newer than 2026-07-27 and
no deployment for the grounded source HEAD. The linked local Vercel project
has no Git repository connection, and the repository contains no automatic
deployment workflow. This verifies the result without performing a deployment
or changing Vercel configuration.

## Public-answer result

The implementation gate passes. The bounded live provider publication matrix
does not. Public media therefore uses Coach Home only and intentionally omits
a generated answer.
