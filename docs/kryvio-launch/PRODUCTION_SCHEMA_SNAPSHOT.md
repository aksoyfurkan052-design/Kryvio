# Pre-Apply Production Schema Snapshot

Captured read-only before the approved migration on 2026-08-13. Project references, credentials, account rows, and private values are intentionally omitted. Current post-apply structure is recorded in `PRODUCTION_MIGRATION_APPLY_RESULTS.md`.

## Target guard

| Check | Result |
| --- | --- |
| Production project active | PASS |
| Preview project active | PASS |
| Production and Preview distinct | PASS |
| Region alignment | PASS - same EU region |
| Production mutation | NONE |

## Production structure

| Object | Count |
| --- | ---: |
| Remote migration history | 35 |
| Public tables | 51 |
| Columns | 671 |
| Constraints | 237 |
| Indexes | 117 |
| Functions | 16 |
| RLS policies | 103 |
| Grants | 825 |
| Triggers | 16 |
| Views | 0 |
| Enums | 0 |
| Extensions | 5 |
| Storage buckets | 2 |

Production's latest recorded migration is `20260718122605_v48_intelligence_activity_source`. Production-only compatibility objects are retained by the forward plan; no destructive normalization is proposed.

## Preview comparison anchor

Preview contains 11 consolidated remote migration entries and the current required runtime end state:

- 73 public tables
- 1,058 columns
- 491 constraints
- 224 indexes
- 38 functions
- 104 policies
- 1,090 grants
- 16 triggers
- 5 extensions
- 2 storage buckets

The histories are intentionally non-linear. Schema effect, not timestamp similarity, is the reconciliation basis.
