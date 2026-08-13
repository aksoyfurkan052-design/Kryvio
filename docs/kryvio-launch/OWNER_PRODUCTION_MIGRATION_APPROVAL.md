# Owner Production Migration Approval

Status: consumed on 2026-08-13. The exact migration below was applied once to verified Production and remotely verified. This file is retained as approval evidence and does not authorize another apply or any other Production action.

## Reviewed candidate

| Field | Exact value |
| --- | --- |
| Path | `supabase/migrations/20260813152724_production_web_launch_forward.sql` |
| Version | `20260813152724` |
| Bytes | `196117` |
| Lines | `5139` |
| SHA-256 | `48C683B2BCEDE2D273B08823EC7B9EAF8BA01AB53F5ED7B3890A5335A3D29525` |

## Copy-ready approval payload

> I approve applying
> `supabase/migrations/20260813152724_production_web_launch_forward.sql`
> with SHA-256
> `48C683B2BCEDE2D273B08823EC7B9EAF8BA01AB53F5ED7B3890A5335A3D29525`
> and `196117` bytes
> exclusively to the verified Kryvio Production Supabase project.
>
> No other migration, deployment, environment change, billing activation,
> account deletion or Production mutation is authorized.

## Before accepting approval

- Recompute the file hash and byte count from the commit intended for application.
- Reconfirm Production/Preview distinction and current remote migration history.
- Re-run conflict prechecks and verify no destructive SQL was introduced.
- Verify the approval names exactly this path, version, hash, and byte count.

The copy-ready block below records the exact approval identity that was consumed. See `PRODUCTION_MIGRATION_APPLY_RESULTS.md` for the apply result.
