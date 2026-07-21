# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Retention Schedule

No period below is a final commitment unless marked “implemented”. Unknown periods remain release inputs instead of invented numbers.

| Data category | Active account | After account deletion | Backups / external systems | Status |
| --- | --- | --- | --- | --- |
| Auth/profile/settings/calibration | Account lifetime | Auth deletion plus FK cascade | Supabase backup window unknown | `OPERATOR_INPUT_REQUIRED`, `LEGAL_REVIEW_REQUIRED` |
| Nutrition/training/check-in/Health/intelligence/Coach/supplements | Account lifetime under current schema | Cascade intended; E2E required | Supabase backups and AI-provider transient handling unknown | `OPERATOR_INPUT_REQUIRED` |
| Active recommendation | Has explicit `expires_at` for active use | Account cascade intended | Historical row policy unresolved | Expiry implemented; historical retention unresolved |
| Food/Coach image | Intended transient request processing; not stored in product history | No product-history image to delete | Vercel/AI provider temporary processing must be verified | Product non-retention intended; provider period unresolved |
| Feedback message | Account lifetime/current beta operations | Account cascade intended | Support workflow copies unknown | `OPERATOR_INPUT_REQUIRED` |
| Feedback screenshot | Private bucket until user/account deletion under current code | Explicitly removed before Auth deletion | Storage backups unknown | Runtime removal implemented; retention period unresolved |
| Legal acceptance | Account lifetime | Current FK cascade deletes with account | Legal proof-retention requirement unresolved | `LEGAL_REVIEW_REQUIRED` |
| Health/wearable consent state | Account lifetime | Cascade intended | Backups unknown | Version/timestamps implemented |
| Wearable-derived records after consent withdrawal | Until withdrawal/account deletion | Lifecycle function deletes relevant records | Backups unknown | Deletion path implemented; remote E2E pending |
| Product analytics | Only after opt-in | Provider deletion/retention process not implemented in account endpoint | PostHog/Vercel retention unknown | `OPERATOR_INPUT_REQUIRED`; must be included in DSAR process |
| AI usage/rate-limit events | Indefinite under current schema | Account cascade or explicit lifecycle depending table | Platform logs unknown | No cleanup job; release blocker |
| Platform/server logs | Provider default | Provider process | Vercel/Supabase logs | `OPERATOR_INPUT_REQUIRED` |
| Billing events/subscription metadata | Account lifetime/current verification | Current API explicitly deletes billing events; mandatory finance/store retention may conflict | Google Play/Stripe retention independent | `LEGAL_REVIEW_REQUIRED`; do not delete legally required evidence without review |
| Local secure session/queues/reminders/temp files | Until sync/logout/delete | Atomic cleanup intended immediately after successful deletion | Device backups disabled on Android | Implemented and unit-tested; physical QA pending |
| Support email/tickets | No dedicated provider integrated | Not controlled by account endpoint | Future email/support provider | `OPERATOR_INPUT_REQUIRED` |
| Crash reporting | No dedicated SDK found | Not applicable to dedicated SDK | Hosting errors still exist | Re-audit whenever SDK added |

## Candidate periods

No candidate period is adopted in this pass. The operator and counsel must choose periods based on purpose, user expectations, security needs, limitation periods, tax/accounting duties, processor capabilities, and deletion/backups. Once approved, implement scheduled cleanup and tests instead of relying only on policy text.

## Minimum technical follow-up

1. Add scheduled deletion for rate-limit, usage, expired recommendation, and abandoned temporary records after periods are approved.
2. Record processor backup/log windows.
3. Add analytics/support DSAR and deletion procedures.
4. Define billing/legal-record exceptions and isolate them from product use.
5. Verify all deletion paths against the deployed schema and a two-account fixture.

