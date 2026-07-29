# Kryvio Preview Schema Baseline Plan

Stand: 2026-07-27

Status: **APPLIED TO PREVIEW - POST-APPLY CORE CONTRACTS PASS**

## Scope

This plan applies only to the isolated Supabase project `Kryvio Preview`.
Production was inspected read-only and must not receive SQL, migration-history
changes, user mutations, deployments, or configuration changes.

No Production data is part of the baseline. In particular, the package contains
no users, email addresses, profiles, meals, health data, workouts, coach
messages, images, tokens, billing records, or user settings.

## Target guard

The following sources were rechecked without printing their values:

| Source | Result |
| --- | --- |
| `.env.qa.local` expected Preview ref | PASS |
| Supabase CLI linked project | PASS - Preview |
| Web Development Supabase URL | PASS - Preview |
| Mobile QA Supabase URL and API | PASS - Preview |
| Preview Auth host | PASS - Preview |
| Vercel Preview/Development isolation | PASS from the preceding isolation gate |
| Production and Preview refs differ | PASS |

Every future remote operation must repeat this guard. Any mismatch terminates
the operation with `BLOCKED — TARGET IS NOT CONFIRMED PREVIEW`.

## Captured state before changes

### Preview

- project healthy in `eu-central-1`;
- migration history: 0 entries;
- `public` tables: 0;
- PostgREST tables/RPCs: 0/0;
- Storage buckets: 0;
- Edge Functions: 0;
- Auth public settings reachable; email sign-in enabled;
- installed platform extensions: `pgcrypto`, `pg_stat_statements`, `plpgsql`,
  `supabase_vault`, and `uuid-ossp`;
- three dedicated QA identities exist; no identity values are documented here.

### Production read-only reference

- migration history: 35 entries;
- `public` tables: 51;
- all 51 reported tables have RLS enabled;
- current table/column/primary-key/foreign-key shape was read through the
  Supabase Management API;
- read-only catalog SQL reports 16 `public` functions, 12
  `SECURITY DEFINER` functions, 16 non-internal triggers, 106
  `public`/`storage` policies, 117 `public` indexes, 555 relevant table-grant
  rows, and 19 routine-grant rows;
- views/enums: 0/0;
- public Auth settings were inspected read-only;
- Edge Functions: 0;
- five required platform extensions are installed;
- Storage contains exactly the expected private `beta-feedback` and public
  `exercise-media` buckets. Policy bodies, MIME limits, and grant semantics
  remain part of the post-apply name/body comparison rather than count-only
  acceptance.

Only system catalogs, migration metadata, Auth public settings, and Storage
bucket metadata were queried. No Production user row or private account data
was read.

## Authoritative source decision

The new Preview project must not replay the interleaved 36-local/35-remote
history. The authoritative package is:

1. the idempotent base schema in `supabase/schema.sql`, with legacy personal
   profile defaults removed so onboarding must provide those values explicitly;
2. 31 reviewed local schema sources through V48;
3. no Production owner-binding or legacy cleanup data migration;
4. Legal/privacy and usage policy as separate additive migrations;
5. workout durability as a separate idempotent verification migration.

The exact source order is versioned in:

- `supabase/baselines/preview_schema_baseline_v1.sources.json`
- `supabase/baselines/preview_schema_baseline_v1.sql`
- `supabase/baselines/preview_schema_baseline_v1.sql.sha256`

Generated baseline SHA-256:
`DEC96A635DB75EE698E2CD20759B8800A354B6A2A5D66EB4F28331524B6304DC`.

The owner approved this exact SHA on 2026-07-27. The reviewed file was copied
byte-for-byte into the isolated four-migration workdir before application.

The generated file is 163,074 bytes and contains no email address, Supabase
URL, API key, JWT, copied row, or account-specific profile default. The legacy
`creator_email` field remains nullable for compatibility but has no default and
is not used by the current application. Required onboarding profile values have
no schema defaults and are supplied by the service-only onboarding RPC.

## Planned application order

| Order | Package | Purpose |
| --- | --- | --- |
| 1 | `preview_schema_baseline_v1.sql` | Production-equivalent schema through V48 |
| 2 | `20260721120000_legal_privacy_protection.sql` | versioned Legal audit and service-only acceptance RPC |
| 3 | `20260721210000_subscription_usage_policy.sql` | account/environment/day-key usage policy |
| 4 | `20260727102000_workout_session_durability.sql` | idempotent verification of the existing one-live-session index |

The first three operations change schema. Step 4 should be a schema no-op
because V30 already creates the identical partial unique index.

## Resulting technical structure

The local executable dry run produced:

| Object | Count |
| --- | ---: |
| `public` tables | 52 |
| Kryvio `public` functions | 17 |
| non-internal `public` triggers | 16 |
| `public` and `storage` RLS policies | 107 |
| `public` indexes including PK/unique indexes | 131 |
| table grants to `anon`/`authenticated`/`service_role` | 166 |
| function grants to those roles | 14 |
| Storage buckets | 2 |
| views | 0 |
| enums | 0 |

The baseline itself creates the same 51 `public` table names observed in
Production. Legal/privacy adds `legal_document_acceptances` as table 52.

The application currently references 35 Supabase tables and seven RPCs. All are
present after baseline plus additive migrations.

## Required Storage configuration

The SQL package creates only system-owned definitions:

- `beta-feedback`: private, size and MIME restrictions, owner-scoped object
  policies;
- `exercise-media`: public read asset bucket with explicit size and MIME
  restrictions.

No Storage objects are copied. The bucket settings and policies must be checked
again after remote application.

## Auth configuration

Schema application does not modify Auth providers, redirect URLs, SMTP, rate
limits, CAPTCHA, hooks, or email templates. Existing Preview Auth configuration
remains authoritative. Auth settings require a separate owner-reviewed
configuration pass after schema acceptance.

## Seed policy

Only the existing system-owned recipe/reference catalog is retained. It uses
stable IDs and contains no user or Production data. No QA account receives
profiles, meals, workouts, health records, entitlements, or billing state from
the baseline.

## Static safety audit

`node scripts/preview-schema-baseline.mjs audit` verifies:

- source files and source order;
- generated SQL/hash parity;
- additive migrations are not folded into the baseline;
- no `DROP TABLE`, `DROP SCHEMA`, `DROP COLUMN`, `TRUNCATE`, or top-level
  `DELETE`;
- no Supabase URL, email address, secret API key, or JWT is embedded;
- no legacy account-specific profile default is embedded;
- every `SECURITY DEFINER` occurrence has an explicit `search_path`;
- deterministic regeneration.

The audit result is PASS with zero violations.

## Local executable dry run

The package was executed in an in-memory PostgreSQL-compatible PGlite harness
with Supabase Auth/Storage role stubs. It passed:

- clean build from an empty schema;
- identical second execution;
- baseline plus both additive migrations;
- workout durability verification;
- personal profile defaults absent and `creator_email` nullable;
- all public tables RLS-enabled;
- QA A cannot read QA B Legal rows;
- authenticated users cannot mutate Legal acceptance rows;
- usage request idempotency;
- usage account isolation;
- one active-or-paused workout per user.

PGlite was not treated as a substitute for Supabase Preview. Supabase-specific
post-apply RLS, grants, Auth, Storage, advisors, API exposure, and two-account
contracts were repeated after the remote application.

## Review validation evidence

| Command/check | Result |
| --- | --- |
| `node scripts/preview-schema-baseline.mjs audit` | PASS; 32 sources, 51 table definitions, zero violations, reviewed SHA |
| PGlite `dry-run` | PASS; clean build, repeat application, additives, verification, RLS, usage and workout contracts |
| Focused Vitest contract suite | PASS; 8 files, 31 tests |
| `npm.cmd test` | PASS; 134 files, 662 tests |
| `npm.cmd run typecheck` | PASS |
| `npm.cmd run lint -- --quiet` | PASS |
| Review-package identity/secret scan | PASS |
| Local Markdown link check | PASS; 7 files |
| Final Supabase read-only recheck before application | PASS; Preview remained 0 migrations/0 public tables; Production remained 35 migrations/51 public tables with RLS |
| Vercel environment scope listing | PASS; required Preview variables remain Preview-scoped |

These rows describe the owner-review package before remote application. The
separate applied result below is authoritative for the current state.

## Applied Preview-only operation

After owner approval, the operator:

1. re-read the expected Preview ref from the ignored QA file;
2. compare it with CLI, Web, Mobile QA, Auth, and the selected Supabase project;
3. rechecked that Preview still had zero migrations/tables;
4. applied the four packages above to the project selected by name and verified
   project ID through the Supabase migration tool;
5. did not substitute a manually typed project ref;
6. ran the post-apply catalog, RLS, grants, Storage, advisor, and
   two-account tests;
7. stopped before any Production or deployment action.

`supabase db push --linked` against the repository workdir is intentionally not
approved: its historical migration directory would replay divergent history.

## Exact Preview-only command package used

These commands created an isolated temporary Supabase workdir containing only
the reviewed four-step package. They did not use the repository's divergent
migration folder.

```powershell
$qaLine = Get-Content -LiteralPath .env.qa.local |
  Where-Object { $_ -match '^KRYVIO_EXPECTED_PREVIEW_PROJECT_REF=' } |
  Select-Object -First 1
$previewRef = ($qaLine -split '=', 2)[1].Trim()
$linkedRef = (Get-Content -LiteralPath supabase/.temp/project-ref -Raw).Trim()
if (-not $previewRef -or $previewRef -ne $linkedRef) {
  throw 'BLOCKED — TARGET IS NOT CONFIRMED PREVIEW'
}

node scripts/preview-schema-baseline.mjs audit

$bundle = Join-Path $env:TEMP (
  'kryvio-preview-baseline-v1-' + [guid]::NewGuid().ToString('N')
)
New-Item -ItemType Directory -Force -Path $bundle | Out-Null
New-Item -ItemType Directory -Force `
  -Path (Join-Path $bundle 'supabase/migrations') | Out-Null
Copy-Item -LiteralPath supabase/config.toml `
  -Destination (Join-Path $bundle 'supabase/config.toml')
Copy-Item -LiteralPath supabase/baselines/preview_schema_baseline_v1.sql `
  -Destination (Join-Path $bundle 'supabase/migrations/20260719000000_preview_schema_baseline_v1.sql')
Copy-Item -LiteralPath supabase/migrations/20260721120000_legal_privacy_protection.sql `
  -Destination (Join-Path $bundle 'supabase/migrations/20260721120000_legal_privacy_protection.sql')
Copy-Item -LiteralPath supabase/migrations/20260721210000_subscription_usage_policy.sql `
  -Destination (Join-Path $bundle 'supabase/migrations/20260721210000_subscription_usage_policy.sql')
Copy-Item -LiteralPath supabase/migrations/20260727102000_workout_session_durability.sql `
  -Destination (Join-Path $bundle 'supabase/migrations/20260727102000_workout_session_durability.sql')

npx.cmd supabase link --project-ref $previewRef --workdir $bundle
npx.cmd supabase db push --linked --dry-run --workdir $bundle
```

After the exact owner approval below and a second successful target guard, the
following line was run:

```powershell
npx.cmd supabase db push --linked --workdir $bundle
```

The operator must inspect the dry-run list before the non-dry-run command. No
`--include-all`, seed import, migration repair, Production ref, or database URL
is permitted.

## Post-apply result

Application and verification results:

| Check | Result |
| --- | --- |
| Approved baseline SHA | PASS - byte-for-byte match |
| Applied migrations | PASS - exactly four |
| Migration history parity | PASS - isolated workdir and Preview both contain the same four versions |
| Follow-up dry run | PASS - remote database up to date |
| Preview catalog | PASS - 52 tables, 17 functions, 16 triggers, 107 policies, 131 indexes, 2 buckets |
| RLS | PASS - enabled on all 52 `public` tables |
| `SECURITY DEFINER` search paths | PASS - 13/13 explicit |
| Service-only grants | PASS - no `anon` or `authenticated` CRUD on usage, rate-limit, or billing event tables |
| Legal A/B isolation | PASS |
| Authenticated Legal mutation denial | PASS |
| Usage request idempotency and account isolation | PASS |
| Usage event client denial | PASS |
| One-live-workout guard and account isolation | PASS |
| Temporary QA data cleanup | PASS - zero matching Legal/workout test rows remain |
| Production post-check | PASS - 35 migrations, 51 tables, 51 with RLS |

`scripts/preview-schema-post-apply.mjs` performs the repeatable Preview target
guard, QA A/B contract checks, and cleanup without printing secrets, account
identifiers, or credential values.

The Supabase CLI emitted one local-only warning because Docker Desktop was not
available to cache the migration catalog. The remote migration transaction and
subsequent history/catalog verification succeeded; migrations were not retried.

Security advisors report three intentional `rls_enabled_no_policy` INFO items
for service-only tables whose client privileges are fully revoked, plus one
project-setting warning because leaked-password protection is disabled.
Performance advisors report 9 unindexed foreign keys, 57 unused indexes in the
new empty project, 53 legacy RLS init-plan warnings, and one duplicate index.
These findings are not silently fixed by this approved baseline scope.

The approved workout migration verifies the existing partial unique index. It
does not add a `client_request_id` column; request idempotency remains in the
approved API/controller contract. No unapproved schema delta was introduced.

## Owner approval record

Owner approval covered:

- generated baseline and SHA;
- reconciliation classifications;
- omission of the Production-only owner binding;
- omission of the legacy health-fixture cleanup;
- separate Legal and usage migrations;
- no-op workout verification;
- PGlite limitations;
- rollback-by-atomic-failure or Preview recreation;
- no Production change.

Exact approval:

`Ich genehmige die Anwendung der Preview-Baseline mit SHA-256 DEC96A635DB75EE698E2CD20759B8800A354B6A2A5D66EB4F28331524B6304DC, der Legal- und Usage-Additionen sowie der Workout-Verifikation ausschliesslich auf Kryvio Preview. Production bleibt unveraendert.`
