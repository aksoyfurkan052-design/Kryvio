# Production Migration Apply Results

Status date: 2026-08-13. This document records the owner-approved Production schema apply only. It is not a Web deployment, traffic-promotion, Auth-configuration, billing-activation, legal-approval, account-delete, or public-launch approval.

## Approved identity

| Field | Result |
| --- | --- |
| Version | `20260813152724` |
| File | `supabase/migrations/20260813152724_production_web_launch_forward.sql` |
| Bytes | `196117` |
| Lines | `5139` LF lines |
| SHA-256 | `48C683B2BCEDE2D273B08823EC7B9EAF8BA01AB53F5ED7B3890A5335A3D29525` |
| Encoding | UTF-8, no BOM, LF only |
| Transaction | one `BEGIN` / one `COMMIT` |

The repository baseline was `main` at `a417d90ac7efecd17a2f4a91f36a8ee2ba3c5be9`, matching `origin/main` with an empty index. Known adjacent Android/Store work remained unstaged and was not part of the migration workdir.

## Target and apply

| Gate | Result |
| --- | --- |
| Production target match | PASS |
| CLI link match | PASS - isolated workdir linked to Production |
| Preview distinct | PASS |
| Auth host distinct | PASS |
| Pre-apply history | 35 versions; approved version absent |
| Final dry run | PASS - exactly one migration, no seed or role file |
| Blocking conflict counts | 0 |
| Apply start | `2026-08-13T19:12:42.527Z` |
| Apply end | `2026-08-13T19:13:45.360Z` |
| Duration | 62.833 seconds |
| Exit code | 0 |
| Post-apply history | 36 versions; approved version present exactly once |
| Preview history | unchanged at 11 versions |
| Follow-up dry run | PASS - remote database up to date |

One pre-existing index name matched the migration inventory: `workouts_one_live_session_per_user_idx`. Its table, key, uniqueness, and `active`/`paused` predicate were semantically identical, so it was a compatible idempotent object rather than a blocker. Existing Coach action/status checks were replaced as reviewed after their current rows passed the new value constraints.

## Schema closure

| Object | Before | After | Change | Verification |
| --- | ---: | ---: | ---: | --- |
| Public tables | 51 | 73 | +22 | 22/22 required tables present |
| Public columns | 671 | 1,073 | +402 | required-table structure exactly matches Preview |
| Public constraints | 237 | 495 | +258 | 14/14 named additive constraints present |
| Public indexes | 117 | 219 | +102 | 53/53 declared conditional indexes present |
| Public functions | 16 | 42 | +26 net | 27/27 target names and signatures present |
| Public RLS policies | 103 | 104 | +1 | account-scoped legal read policy present |
| Storage policies | 3 | 3 | 0 | unchanged |
| Public triggers | 16 | 16 | 0 | unchanged |
| Extensions | 5 | 5 | 0 | unchanged |
| Storage buckets | 2 | 2 | 0 | unchanged |
| RLS-enabled public tables | 51 | 73 | +22 | all public tables enabled |

The 22 required tables match the reviewed Preview end state exactly for columns, defaults, nullability, constraints, indexes, and RLS. The committed server catalog resolves all 44 referenced tables and all 22 referenced RPC names.

## Security verification

- All 22 introduced tables have RLS enabled.
- `PUBLIC` and `anon` have no direct privileges on the introduced tables.
- `authenticated` has only the reviewed own-row `SELECT` on `legal_document_acceptances`; service-only tables remain service-only.
- The existing Coach proposal direct read remains own-row `SELECT`; direct client writes remain revoked.
- The service-role table matrix matches the migration: 22 `SELECT`, 22 `INSERT`, 18 `UPDATE`, and 12 `DELETE` table scopes.
- All 27 target functions are `SECURITY DEFINER`, use an empty `search_path`, deny `PUBLIC`/`anon`/`authenticated`, and grant `EXECUTE` only to `service_role`.
- Across all 38 Production `SECURITY DEFINER` functions, unsafe search paths and client execute grants are both zero.
- Supabase security advisors report only intentional service-only RLS-without-policy informational entries plus the existing external Auth leaked-password-protection warning. No migration-created RLS or grant failure was found.

## Query plans and data safety

- Seven reviewed representative queries use eligible indexes: profile, membership, meal export history, Stripe event lookup, body composition, training plan history, and intelligence memory.
- Aggregate counts for 15 existing data classes, including Auth identities, profiles, settings, subscriptions, meals, workouts, check-ins, Health summaries, weight, Coach, usage, rate limits, and Stripe events, are unchanged.
- All 22 introduced tables contain zero rows after apply. No Production seed or copied Preview data was introduced.
- No provider event, provider environment, or nonzero provider-event version was added to any subscription.
- No Stripe event row was created. Live Stripe remains fail-closed in application configuration.
- No profile, locale, timezone, nutrition target, training plan, Health record, email, Auth identity, or account ownership value was rewritten by the migration.

## Account and environment isolation

Structural isolation is PASS: account-owned tables use RLS or service-only access, the two direct authenticated policies compare `auth.uid()` with `user_id`, required environment columns and constraints match Preview, and client execution of account-parameter RPCs is revoked.

A mutating Production A/B runtime matrix was not executed because no separately approved synthetic Production Auth identities were available and creating them would exceed this approval. That matrix remains part of the Production Auth owner configuration and smoke gate. No real account was used and no account was deleted.

## Explicit non-actions

- Production Web deployment: not performed
- Vercel environment change: not performed
- Production Auth configuration: not changed
- Stripe or Play billing activation: not performed
- Product or price creation: not performed
- DNS change: not performed
- Account deletion: not performed
- Production data mutation beyond the approved migration: none

## Classification and next gate

`PRODUCTION SCHEMA READY`

`PUBLIC WEB READY` remains false. The next owner package is:

1. review and set the fail-closed Vercel Production environment matrix;
2. configure and verify Production Auth, Google OAuth, mail, redirects, and leaked-password protection;
3. review a first non-promoted Vercel Production deployment;
4. run the Production smoke matrix with owner-approved synthetic accounts;
5. keep traffic promotion, Stripe, account deletion, DNS, and store actions behind their separate approvals.
