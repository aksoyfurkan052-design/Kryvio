# Production Forward Migration Dry Run

Executed 2026-08-13 against disposable embedded PostgreSQL 18. No remote project was contacted and no Production data was used.

## Remote closure

The separately owner-approved migration was subsequently applied once to verified Production on 2026-08-13. The remote history moved from 35 to 36, all 22 required tables match the reviewed Preview structure, the security and query-plan checks passed, and Preview remained unchanged. See `PRODUCTION_MIGRATION_APPLY_RESULTS.md`. The dry-run results below remain the pre-apply evidence.

## Command contract

The repository harness is `scripts/production-forward-db-dry-run.mjs`. Its PostgreSQL runtime is installed outside the repository in the operating-system temporary directory, so package manifests and lockfiles remain unchanged.

## Results

| Gate | Result |
| --- | --- |
| Production-shape baseline | PASS - 51 public tables |
| Required tables missing before apply | 22 |
| Unsafe baseline security definers | 11 identified for hardening |
| First apply | PASS - 73 public tables |
| Missing required tables after apply | 0 |
| New tables without RLS | 0 |
| Unsafe security definers after apply | 0 |
| Public/anon/authenticated execute on service functions | 0 |
| Follow-up apply | PASS - idempotent reapply, schema intact |
| A/B RLS isolation | PASS |
| Stripe ordering/replay/account conflict | PASS |
| Quota replay/environment isolation | PASS |
| Account golden path | PASS |
| High-volume export | PASS - 1,205 rows, 2 pages, no truncation/cross-account rows |
| Index-plan matrix | PASS - 7/7 index scans |
| Delete contract | PASS - 20 account-owned cascades, 2 global registries, no delete executed |

## Limits

- This is a Production-schema reconstruction, not a restore of Production data.
- Provider-managed Auth, Storage internals, Vercel, Google OAuth, email delivery, and live Stripe cannot be proven by embedded PostgreSQL.
- Provider-managed Auth, mail, Vercel configuration, deployment, and real synthetic-account Production E2E remain separate owner gates.
