# Production Migration Plan

The planning-only state is closed. The exact owner-approved additive candidate was applied once to verified Kryvio Production on 2026-08-13. No deployment, environment change, Auth change, billing activation, account deletion, or unrelated data mutation occurred.

## Candidate

- Path: `supabase/migrations/20260813152724_production_web_launch_forward.sql`
- Version: `20260813152724`
- Size: 196,117 bytes / 5,139 LF lines
- SHA-256: `48C683B2BCEDE2D273B08823EC7B9EAF8BA01AB53F5ED7B3890A5335A3D29525`
- Scope: one additive Production-forward transaction

## Completed preparation

- Production/Preview target separation confirmed read-only.
- Production 51-table schema and 35-entry history captured.
- Required 73-table end state and 11-entry Preview history captured.
- Exact structural delta and compatibility exceptions documented.
- Live-data conflict prechecks returned no blocking duplicate/account/extension/bucket conflict.
- Static destructive/security scan passed.
- Disposable PostgreSQL 18 first apply and idempotent follow-up apply passed.
- RLS, service grants, empty search paths, Stripe ordering/replay, quota environment isolation, Account A/B, 1,205-row export, and index plans passed.

## Applied sequence

1. Target, migration history, hash, byte count, and conflict prechecks were reconfirmed.
2. Exactly version `20260813152724` was applied through an isolated CLI workdir.
3. Production history advanced from 35 to 36 exactly once; Preview remained unchanged.
4. Remote schema, RLS, grants, functions, data preservation, application catalog, and seven query plans passed.
5. A mutating A/B Production matrix was deferred because no separately approved synthetic Production Auth identities were available.
6. Public release and billing gates remain disabled pending separate Vercel environment, Auth, legal/support, monitoring/backup, account-delete, and deployment approvals.

See `PRODUCTION_FORWARD_FIX_PLAN.md` for failure handling and `OWNER_PRODUCTION_MIGRATION_APPROVAL.md` for the exact approval payload.

## Gate

`PRODUCTION SCHEMA READY - OWNER APPROVAL REQUIRED FOR VERCEL ENVIRONMENT AND AUTH CONFIGURATION`

See `PRODUCTION_MIGRATION_APPLY_RESULTS.md` for the timestamped remote verification.
