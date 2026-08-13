# Production Migration Plan

The former planning-only state has been superseded by a measured, dry-run-tested additive candidate. No remote apply has occurred.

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

## Apply sequence after exact owner approval

1. Reconfirm target, migration history, hash, byte count, and conflict prechecks.
2. Apply exactly version `20260813152724` to verified Kryvio Production.
3. Verify remote history and object counts.
4. Repeat security/RLS/account/Stripe/export checks with synthetic Production accounts.
5. Keep public release and billing gates disabled.
6. Stop for separate Vercel environment and deployment approval.

See `PRODUCTION_FORWARD_FIX_PLAN.md` for failure handling and `OWNER_PRODUCTION_MIGRATION_APPROVAL.md` for the exact approval payload.

## Gate

`OWNER APPROVAL REQUIRED - PRODUCTION MIGRATION NOT APPLIED`
