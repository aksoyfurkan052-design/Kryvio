# Kryvio Preview Schema Rollback

Stand: 2026-07-27

Status: **BASELINE APPLIED - NO ROLLBACK TRIGGERED**

No rollback action has been executed.

## Safety rule

Every rollback target must be revalidated as `Kryvio Preview`. A Production
match or ambiguity stops the operation with:

`BLOCKED — TARGET IS NOT CONFIRMED PREVIEW`

No Production rollback, migration repair, reset, or SQL is allowed.

## Historical pre-application state

Current Preview pre-state:

- 0 migration-history entries;
- 0 `public` tables;
- 0 PostgREST RPCs;
- 0 Storage buckets;
- no copied Production data;
- three dedicated QA Auth identities only.

The baseline candidate and additive files are hashed and locally reproducible.

## Current applied state

- four approved migration-history entries;
- 52 `public` tables, all with RLS;
- 17 Kryvio functions, 16 triggers, 107 policies, and two Storage buckets;
- Preview-only QA A/B core contract tests passed and temporary rows were
  removed;
- Production remains unchanged at 35 migrations and 51 RLS-enabled tables;
- no rollback condition was triggered.

## Failure scenarios

### Baseline transaction fails

The remote migration tool must apply the baseline as one transaction. On SQL
failure:

1. verify no migration-history entry was recorded;
2. verify no `public` table or Storage bucket remains;
3. save sanitized error/object evidence;
4. fix the local source and repeat owner review;
5. do not use `migration repair`.

### Additive migration fails

Each additive migration is a separate transaction. A failure must roll back
only that migration. The already accepted baseline remains, but no later step
may run until the failed migration is corrected and reviewed.

### Post-apply RLS or grant test fails

Immediately disable Preview application traffic and stop all QA writes. Because
the project contains no Production data, the preferred rollback is project
recreation rather than ad-hoc destructive SQL:

1. confirm the failing target is Preview;
2. retain only sanitized schema/test evidence;
3. remove/recreate the Preview project only after a separate cost and owner
   confirmation;
4. reconnect Preview-only environments;
5. reapply the last approved baseline package;
6. recreate synthetic QA identities;
7. rerun all target and RLS gates.

This avoids a partial manual teardown that could leave policies, grants,
functions, Storage policies, or migration history behind.

### Application succeeds but history is wrong

Do not run `supabase migration repair`. Stop and request an owner decision.
Schema correctness and migration-history correctness are separate gates.

## Why no reverse DROP script is included

A broad reverse script would contain destructive `DROP` operations and could be
misdirected. The Preview project is empty and isolated, so atomic transaction
rollback or verified Preview recreation is safer and more auditable.

## Recovery evidence

After rollback/recreation, verify:

- Production project status and migration history unchanged;
- Preview ref distinct from Production;
- Preview schema/migration history returned to the approved pre-state;
- Web Development, Vercel Preview, and Mobile QA still target Preview;
- no service key appears in client configuration;
- no QA values are printed or committed.

## Owner approvals

Baseline application approval does not implicitly approve:

- project deletion/recreation;
- migration repair;
- Production changes;
- deployment;
- Store actions;
- destructive account-delete tests.

Each requires its own explicit scope.
