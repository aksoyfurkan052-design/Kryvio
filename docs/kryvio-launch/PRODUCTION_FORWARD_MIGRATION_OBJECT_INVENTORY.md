# Production Forward Migration Object Inventory

Migration: `supabase/migrations/20260813152724_production_web_launch_forward.sql`

This inventory describes the frozen LF/UTF-8 migration candidate. It is not approval to apply it.

## File identity

| Field | Value |
| --- | --- |
| Version | `20260813152724` |
| Encoding | UTF-8, no BOM |
| Line endings | LF only |
| Bytes | 196,117 |
| Lines | 5,139 |
| SHA-256 | `48C683B2BCEDE2D273B08823EC7B9EAF8BA01AB53F5ED7B3890A5335A3D29525` |
| Transaction | one `BEGIN` / one `COMMIT` |
| Lock timeout | 5 seconds |
| Statement timeout | 120 seconds |

## Statement inventory

| Statement class | Count / effect |
| --- | ---: |
| New tables | 22 |
| `CREATE OR REPLACE FUNCTION` statements | 27 |
| New conditional indexes in file | 53 |
| New policy statements | 1 |
| Table-alter statements | 43 |
| Grant statements | 44 |
| Revoke statements | 42 |
| New triggers | 0 |
| Destructive table/column drops | 0 |
| Truncates | 0 |
| Data deletes | 1 bounded account/environment onboarding-draft cleanup |

The 27 function statements include the 23 missing runtime functions, the compatible route-quota replacement, three Stripe event/order functions, and hardening replacements for existing Production functions where required by the resulting schema.

## Security hardening

- All new `SECURITY DEFINER` functions use `SET search_path = ''` and qualified references.
- Stripe claim/finalize/apply functions revoke client execution and grant only `service_role`.
- Existing Production security-definer functions used by public Web flows are replaced with equivalent empty-search-path definitions.
- The Production-only user-search function is conditionally hardened rather than removed.
- Every new exposed account-owned table has RLS enabled.

## Stripe additions

- event environment, provider creation time, claim/final state, attempt/error fields
- subscription provider event ordering fields
- unique provider customer and subscription indexes
- `v56_claim_stripe_event`
- `v56_finish_stripe_event`
- `v56_apply_stripe_subscription_event`

## Exclusions

No endpoint, project reference, secret, email, account identifier, Production data, Preview data, image, token, DNS value, billing key, or provider price appears in the migration.
