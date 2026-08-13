# Production Schema Diff

Measured read-only on 2026-08-13 between the current Production public schema and the required current Web runtime contract.

## Exact structural delta

| Object class | Missing / changed |
| --- | ---: |
| Tables | 22 missing |
| Columns | 393 missing: 367 on new tables, 26 on existing tables |
| Constraints | 257 missing, 3 Production-only, 2 changed |
| Indexes | 109 missing, 2 Production-only |
| Functions | 23 missing, 1 Production-only, 1 changed |
| Policies | 1 missing |
| Grants | 265 missing |
| Triggers | no delta |
| Views | no delta |
| Enums | no delta |
| Extensions | no delta |
| Storage buckets | no delta |

## Existing-table columns to add

- `ai_usage_events`: `environment_key`, `denial_reason`
- `api_rate_limit_events`: `environment_key`
- `coach_action_proposals`: recommendation identity/version/date/generation fields; policy/model/source/calculation fields; before/current/proposed snapshots; environment, expiry, confirmation, idempotency and request fields; applied/undo request and timestamp fields; result version

## Function delta

Missing functions cover legal acceptance, usage consumption, reversible Coach actions, community/profile/friendship/block operations, onboarding/personal plan, training setup/body composition, training adaptation events, and Intelligence V1 memory/outcome/reset operations. `v37_consume_route_quota` requires a compatible replacement. The Production-only `search_kryvio_users(text)` function is retained and hardened.

## Compatibility objects retained

- Production profile presentation fields
- Production friendship compatibility fields and foreign key
- existing unique usage/quota keys and indexes
- Production-only search function
- existing profile/provider nullability and defaults where a destructive conversion would otherwise be required

No removal is required for this launch foundation.
