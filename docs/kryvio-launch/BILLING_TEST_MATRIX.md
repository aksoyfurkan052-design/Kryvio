# Billing Test Matrix

All cases require synthetic test users and provider test/Internal Testing environments. No Production purchase is authorized.

| Case | Web Stripe | Android Play | Expected entitlement |
| --- | --- | --- | --- |
| catalog loading/error/offline | required | required | unchanged |
| monthly/yearly localized prices | test catalog | store catalog | none until purchase |
| duplicate purchase tap | idempotent checkout | one billing flow | no duplicate |
| user cancel | Checkout canceled | user canceled | unchanged |
| pending payment | provider state | pending purchase | Free/current plan; no early grant |
| successful purchase | signed webhook | server verification + ack | selected plan after refresh |
| duplicate webhook/RTDN | event ID duplicate | message ID duplicate | one state transition |
| out-of-order events | must reject stale state | current Publisher state wins | newest authoritative state |
| upgrade Pro -> Ultra | subscription update | replacement mode/base plan | Ultra after verification |
| downgrade Ultra -> Pro | scheduled/provider state | replacement lifecycle | provider-effective plan |
| cancel at period end | portal | Play manage | access until verified expiry |
| grace period | webhook | Publisher state | entitled with grace status |
| on hold/past due | webhook | Publisher state | no unsupported premium grant |
| expiry | webhook | Publisher state | Free; user data preserved |
| refund/revocation | webhook | Publisher state/RTDN | access removed; data preserved |
| restore | server refresh | query + server verification | exact owned plan only |
| account conflict | customer metadata check | token owner/obfuscated ID check | 409/no grant |
| replay/tampered plan | signature/price mapping | token/product verification | rejected |
| provider outage | safe error | safe error | existing cached/server plan retained per freshness contract |
| logout/login other account | customer ownership | token ownership | no cross-account grant |

## Automated evidence

Current unit/contracts cover central capabilities, Free/Pro/Ultra policies, Stripe price ambiguity, webhook environment gates, Google product/state mapping, token hashing, purchase mapping, duplicate tap protections and purchase presentation states. Real provider E2E is still mandatory.

## Paid acceptance

Every row must pass with timestamps, provider IDs redacted, entitlement reload proof and no sensitive log output. Stripe webhook ordering and Play Internal Testing are hard blockers.
