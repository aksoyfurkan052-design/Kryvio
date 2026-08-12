# Kryvio Google Play Internal Testing Plan

Status: plan ready; no store action occurred in this RC workblock.

## Current product contract

- Android products: `kryvio_pro` and `kryvio_ultra`.
- Visible prices come from the provider catalog; target prices are not a UI
  fallback.
- `productionPurchasesEnabled` remains false.
- The server verifies purchase token and product ID before synchronizing an
  entitlement.
- Pending purchases must not unlock a plan.
- Restore, manage subscription and Fair Use entry points exist in the product.

## Billing readiness classification

| Area | Classification | Reason |
| --- | --- | --- |
| Capability/entitlement contracts | CODE READY | server snapshot and client presentation tests pass |
| Purchase/restore lifecycle | INTERNAL TESTING REQUIRED | local contracts do not prove Play provider behavior |
| Play products, offers, service account and RTDN | EXTERNAL CONFIG REQUIRED | values and provider resources live outside Git |
| Pro scan quota and final commercial terms | OWNER DECISION REQUIRED | current safe technical policy is not commercial approval |
| Public checkout | DISABLED | must remain disabled until all release gates pass |

## Preconditions

- Signed AAB built from a reviewed commit.
- Play app and products configured in the correct package/environment.
- Internal tester list and license-test accounts approved.
- Service account has minimum required Play Developer API permission.
- RTDN topic/subscription, endpoint authentication and replay handling are
  configured for the test environment.
- Billing catalog returns localized price and period.
- Synthetic non-owner accounts exist for purchase, restore and account-conflict
  cases.
- Privacy, terms, account-deletion and support URLs are reachable.

## Required matrix

| Case | Expected result |
| --- | --- |
| Catalog load | localized Pro/Ultra offers; no hardcoded fallback price |
| Purchase cancel | entitlement unchanged; retry possible |
| Pending | visible pending state; no early unlock |
| Successful purchase | server verification then capability refresh |
| Acknowledgement | completed within provider requirement; idempotent |
| Restore | same account recovers entitlement exactly once |
| Account conflict | purchase cannot silently unlock a different Kryvio account |
| Grace period | explicit status and capability policy |
| Account hold | no misleading active status |
| Expired/cancelled | future premium computation stops; user data remains |
| Refund/revocation | server and client converge after RTDN |
| Upgrade Pro -> Ultra | proration/offer state matches Play result |
| Downgrade Ultra -> Pro | effective-date behavior is explicit; no data deletion |
| Replay | duplicate token/RTDN is idempotent |
| Offline | no local plan elevation; safe cached status only |
| Restore double tap | one transaction in flight |

## Evidence to retain

- reviewed commit and signed AAB SHA-256;
- certificate digest and version code;
- sanitized provider status/timestamps and request IDs;
- catalog screenshots for at least DE and EN locale;
- entitlement snapshots before and after each case, without tokens;
- RTDN idempotency and replay results;
- Samsung install, upgrade, restore and runtime log summary;
- cancellation/refund propagation time as observed, not estimated.

## Promotion rule

Keep every release in draft/Internal until all required cases pass and Data
Safety, Health Apps, legal/operator and account-deletion gates are reviewed.
Do not treat a successful local billing contract test as Play Billing E2E.

## Verdict

`BLOCKED - SIGNED INTERNAL-TRACK E2E NOT YET EXECUTED`
