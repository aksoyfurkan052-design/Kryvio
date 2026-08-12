# Kryvio Data Safety and Health Readiness

Status: technical inventory ready; Google Play declarations and professional
legal review are not complete.

## Verified Android posture

- Cleartext traffic disabled.
- Android app-data backup disabled.
- Health Connect access is optional and permission-driven.
- Manifest permissions are read-only for steps, active/total calories, heart
  rate, sleep, resting heart rate, HRV, exercise, distance and weight.
- Health write permissions are not part of the current release contract.
- Missing or stale signals are represented explicitly, not as zero.
- Health values must not be sent in product analytics or normal logs.

## Data categories requiring declaration review

| Category | Current use | Release action |
| --- | --- | --- |
| Account/profile | authentication, personalization, security | verify controller, retention and deletion |
| Health/fitness | optional reads and derived product state | complete Health Apps declaration and permission rationale |
| Body/check-in/weight | user-entered tracking and bounded adaptations | verify special-category/legal basis and retention |
| Meal/feedback images | explicit Food Scan/support submission | verify provider processing, storage and deletion |
| Food/Coach text | requested lookup/explanation | verify provider recipients and retention |
| App interactions | opt-in privacy-safe analytics only | verify exact Production activation and fields |
| Purchase state | server verification and entitlement | verify Google/Stripe retention and disclosure |
| Operational IDs | session, request, security and diagnostics | verify minimization and log retention |

Transmission to a processor can still be collection for Play Data Safety even
when Kryvio stores only a derived value. No `not collected` or `not shared`
answer is approved by this document.

## Health Connect release checks

- Every requested type maps to a visible user benefit.
- Permission request is just in time and separately explained.
- Partial denial leaves the app usable.
- Disconnect/withdrawal behavior is tested.
- Per-signal permission, availability, freshness and usage remain distinct.
- Health information is not used for ads or medical diagnosis.
- Store listing, privacy policy and in-app copy use wellness language.
- Physical Samsung tests cover no permission, partial permission, stale source,
  reconnect and account change.

## AI and image checks

- Exact Production model/provider inventory and processing region verified.
- Training/no-training and zero-data-retention claims contractually confirmed
  before publication.
- Food images are retained only as required by the implemented flow and are not
  silently saved as meals.
- Provider errors preserve manual fallback and do not create fake results.
- Prompt/output logging excludes identity, Health payload and images unless a
  separately reviewed support flow requires it.

## Store submission gates

- final signed AAB dependency and permission audit;
- Play Data Safety form completed from the exact Production behavior;
- Health Apps declaration submitted with all permission justifications;
- stable privacy and account-deletion URLs;
- account export/delete E2E;
- retention/deletion exceptions and processors reviewed;
- Internal Testing for consent, disconnect, account switch and billing;
- DE/EN/TR legal copy professionally reviewed.

## Verdict

`NOT READY FOR PLAY DECLARATION SUBMISSION`

The code posture supports a review, but form answers, legal bases, provider
facts and physical release-AAB evidence remain owner/external gates.
