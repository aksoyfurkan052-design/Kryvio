# Production Forward Fix Plan

This is a recovery plan, not approval to mutate Production.

## Before apply

1. Reconfirm the target as Production and confirm it is distinct from Preview.
2. Recompute the migration byte count and SHA-256 and match the owner approval exactly.
3. Confirm remote migration history has not changed since the read-only snapshot.
4. Confirm conflict prechecks remain zero for duplicate live workouts, quota keys, Stripe identities, invalid Coach state, missing extension, and bucket collisions.
5. Confirm provider backup availability and capture a schema-only snapshot without private rows.
6. Confirm billing and public release gates remain disabled.

## Apply verification

- Apply exactly one approved version.
- Verify the remote history contains exactly that version.
- Recount tables/columns/constraints/indexes/functions/policies/grants.
- Verify all new tables have RLS.
- Verify service-only functions have no client execute grant.
- Verify every security-definer function has an empty search path.
- Run synthetic A/B isolation, quota replay, Stripe ordering/account conflict, account persistence, export, and index-plan checks.

## Failure handling

- Stop public traffic activation and keep billing disabled.
- Do not improvise a destructive rollback or history repair.
- Preserve diagnostic metadata without copying private data.
- If source deployment fails while schema remains backward compatible, roll back only the Vercel deployment after owner approval.
- If schema verification fails, prepare a separate additive forward-fix migration with its own dry run, object inventory, hash, and owner approval.
- Escalate any account-isolation, authorization, uniqueness, or data-loss finding as P0 and stop.

## Explicit exclusions

No `db reset`, migration repair, force push, table/column drop, truncate, account deletion, provider configuration change, or live billing action is part of this plan.
