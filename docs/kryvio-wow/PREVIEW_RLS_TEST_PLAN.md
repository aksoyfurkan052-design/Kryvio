# Kryvio Preview RLS Test Plan

Stand: 2026-07-27

Status: **REMOTE CORE CONTRACTS PASS - FULL GOLDEN PATHS PENDING**

## Goal

Prove that the isolated Preview schema keeps every user-owned record scoped to
the authenticated account, while service-only objects cannot be mutated by a
client. QA A, QA B, and QA Delete are synthetic Preview identities only.

No Production identity or row may be used.

## Preconditions

- target guard confirms Preview across CLI, Web, Mobile QA, Auth, and selected
  Supabase project;
- baseline and additive hashes match the reviewed package;
- Preview migration history and schema still match the captured pre-state;
- QA secrets remain ignored and are never printed;
- no test runs against Production;
- no Store or billing provider action occurs.

## Automated local evidence

The in-memory PostgreSQL dry run currently proves:

- all 52 resulting `public` tables have RLS enabled;
- QA A reads only its own `legal_document_acceptances`;
- QA A cannot insert a Legal acceptance directly;
- the service-only Legal RPC writes versioned records;
- identical usage request IDs count once;
- QA A and QA B do not share usage;
- a second `active`/`paused` workout for one account is rejected;
- account-specific profile defaults are absent and `creator_email` is nullable;
- a second full baseline/additive execution is safe.

## Post-apply catalog checks

1. Count 52 `public` tables.
2. Assert RLS enabled on every `public` table.
3. Enumerate 107 expected `public`/`storage` policy rows and compare names.
4. Enumerate table and routine grants.
5. Verify every `SECURITY DEFINER` function has an explicit immutable
   `search_path` beginning with `pg_catalog`.
6. Verify `anon` has no write access to user tables.
7. Verify `authenticated` cannot execute service-only RPCs.
8. Verify `service_role` is the only mutation path for service-owned audit,
   quota, billing, invite, and rate-limit objects.
9. Run Supabase security and performance advisors.

Counts are acceptance aids, not substitutes for name/body comparison.

Current remote result:

- 52/52 `public` tables have RLS enabled;
- 13/13 `SECURITY DEFINER` functions have explicit `search_path`;
- service-only usage, rate-limit, and billing event tables grant no CRUD
  privilege to `anon` or `authenticated`;
- `legal_document_acceptances` grants authenticated users read only, with
  owner-scoped RLS, while mutation remains service-only;
- both Storage buckets and all three object policies match the approved
  package;
- security and performance advisors were captured after application.

## Table classes

### User-owned

Run A/B read, insert, update, and delete isolation for all tables with
`user_id`, plus `profiles.id` and `settings.user_id`.

Key domains:

- profiles and settings;
- meals, scan sessions/items/corrections, meal entries, recipes/favorites;
- workouts, workout templates, PRs and workout memory;
- health summaries/providers/devices, check-ins and recovery;
- weights and expenditure;
- supplement routines/logs;
- recommendations, plan adjustments and weekly reviews;
- coach messages, proposals and meal reviews;
- challenges, events, reward wallet and social connections;
- Legal acceptance records.

Expected result: A cannot select or mutate B, and B cannot select or mutate A.

### Readable reference data

Verify authenticated/public read behavior separately for:

- `verified_products`;
- system recipe catalog and translations;
- public exercise media objects.

No user write privilege should be inferred from public read access.

### Service-owned

Direct client writes must fail for:

- `beta_invites`;
- `stripe_events`;
- `api_rate_limit_events`;
- `billing_purchase_events`;
- `ai_usage_events`;
- `legal_document_acceptances`;
- any other table revoked to service-only by the reviewed grants.

The corresponding server/RPC path must succeed only with the service role and
must preserve account scope.

## Legal/privacy cases

1. Service RPC records Terms, Privacy, and Health/AI documents atomically.
2. Duplicate document version updates the same unique record.
3. Invalid locale, source, document type, or hash is rejected.
4. A reads exactly A's records.
5. A reads zero B records.
6. Authenticated direct insert/update/delete fails.
7. Privacy Export for A includes A's original Legal values only.
8. Account Delete for QA Delete removes all acceptance rows through FK cascade
   or explicit cleanup.

The destructive delete test runs only after separate owner approval for the
dedicated delete identity.

## Subscription usage cases

1. Same account, kind, request ID, and environment is idempotent.
2. Same request ID across A and B remains isolated.
3. Same request ID across Preview and another environment remains isolated.
4. Day key accepts only the contract window.
5. Free daily limit stops at the configured threshold.
6. Pro/Ultra policy inputs are server-derived.
7. Fair-use throttling is distinct from a normal product quota.
8. Denied events do not increment allowed usage.
9. `anon` and `authenticated` cannot execute `v48_consume_ai_usage`.
10. No health, meal, coach text, image, or barcode value is written to usage
    events.

## Workout durability cases

1. A creates one active session.
2. A cannot create a second active or paused session.
3. B can independently create one active session.
4. Planned/completed/canceled sessions do not violate the partial unique index.
5. Pause and resume preserve the same stable session ID.
6. Completed is terminal through the API contract.
7. Concurrent start requests result in one live row.
8. Reload/process restart restores only the owner session.
9. A cannot read or mutate B's session.

## Storage cases

### `beta-feedback`

- private bucket;
- authenticated object path starts with the account ID;
- A cannot read/delete B object;
- MIME and size restrictions enforced;
- delete-account cleanup removes QA Delete objects.

### `exercise-media`

- public read only as designed;
- no authenticated arbitrary upload grant;
- expected MIME and size settings;
- no user or Production media is seeded.

## Failure handling

Any cross-account row, unexpected grant, missing RLS, callable service RPC,
policy mismatch, or Production-target ambiguity is P0:

1. stop all QA mutation;
2. preserve sanitized catalog evidence;
3. do not repair history;
4. do not deploy;
5. follow the rollback plan;
6. require a new owner review.

## Exit criteria

The critical remote subset is now repeated on actual Supabase Preview:

- QA A/B Legal read isolation: PASS;
- authenticated Legal mutation denial: PASS;
- usage idempotency and account/environment isolation: PASS;
- authenticated usage-event access denial: PASS;
- one live workout per account and A/B isolation: PASS;
- temporary test-row cleanup: PASS.

Full readiness still requires the broader table-domain matrix, Privacy Export,
and the destructive QA Delete subset. Current verdict:
**REMOTE CORE CONTRACTS PASS - FULL GOLDEN PATHS PENDING**.
