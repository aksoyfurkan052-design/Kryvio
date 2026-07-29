# Kryvio Subscription Architecture

Stand: 2026-07-21
Status: implementation contract; paid release remains blocked

## Product contract

Kryvio uses one server-authoritative access contract for Free, Pro and Ultra.
Screens consume the capability and usage-policy snapshot returned by bootstrap;
they do not infer access from a local plan string.

| Area | Free | Pro | Ultra |
| --- | --- | --- | --- |
| Nutrition, weight and workout logging | Included | Included | Included |
| Body check-in | Included | Included | Included |
| Food Scan | 3 per local day | Existing safe policy: 60 per month | Fair-use unlimited |
| Barcode | Existing credit policy | Included | Included |
| Health and device sync | Not included | Included | Included |
| Standard analytics | Not included | Up to 30 days | Up to 90 days |
| Personal baselines and cross-domain analysis | Not included | Not included | Included when data is sufficient |
| Data-aware Coach analysis and confirmed Coach actions | Preview only | Rule/help surface only | Included |
| Adaptive briefing, Live Replan and Prepared by Kryvio | Not included | Not included | Included when backed by real events |

`60 Food Scans per month` is retained from the existing safe Pro policy. It is
not a final commercial decision and remains `PRODUCT_DECISION_REQUIRED`.

## Canonical types

`packages/core/src/entitlements.ts` owns:

- boolean capabilities;
- `analyticsMaxDays`;
- `foodScanPolicy`;
- `barcodePolicy`;
- `coachPolicy`;
- quota presentation snapshots.

The only normal Ultra Food Scan policy is `fair_use_unlimited`. Infrastructure
abuse throttling is separate from the product policy and must never be shown as
a remaining scan count.

## Trust boundary

1. `getEntitlement` derives the effective plan from accepted beta access or a
   server-verified subscription row.
2. Bootstrap resolves and returns the complete capability/policy snapshot.
3. AI endpoints resolve the same policy again on the server before work starts.
4. Usage is written with account, environment, request id and local Day Key.
5. Repeated request ids are idempotent within the same environment.
6. Local storage, client plan strings and request payloads cannot grant access.

## Food Scan consumption event

A Food Scan is consumed when a validated, authenticated image request reaches
the billable analysis boundary. Opening or closing the camera, canceling the
picker, invalid image payloads and failures before that boundary do not consume
usage. Retrying the same idempotency key consumes at most once.

Meal review is not part of the Food Scan bucket. It uses the Coach/analysis
policy and falls back to deterministic review copy when AI analysis is not
available.

## Local day and environment

The API derives the Day Key from server time plus the normalized
`X-Kryvio-Timezone` request context. The database receives that Day Key; it does
not silently reset the Free quota at UTC midnight. Usage events are additionally
scoped to `production`, `preview`, `development`, `test` or `local`.

## Fair use

Ultra has no visible daily or monthly Food Scan quota for normal personal use.
The server may apply a separate high-frequency abuse throttle for bots,
automated parallel requests, account sharing, resale, third-party services,
database extraction, protection bypass or infrastructure attacks. A throttle is
not a normal product quota. User-facing legal copy remains a review draft until
professional approval.

## Downgrade

Downgrade never deletes meals, workouts, plans, weight entries, check-ins,
exports or account-deletion access. New premium calculations and premium views
stop according to the current snapshot. Existing user-owned raw history remains
available; derived premium reports may remain read-only only where the current
UI can represent that honestly.

## Release gates

- Google Play products, service account, RTDN and Internal Testing purchase plus
  restore require real store configuration.
- The additive quota migration requires Preview application and two-account
  isolation verification.
- Fair-use and subscription wording require professional legal review.
- Production checkout remains disabled.
