# Entitlement Security Audit

## Single source of truth

`resolveProductCapabilities` is the shared typed policy. API bootstrap returns a server-derived capability snapshot. Screens render capabilities and provider catalog state; local storage, query parameters, UI plan selection and client-supplied booleans cannot grant access.

| Plan | Tracking | Analytics | Intelligence |
| --- | --- | --- | --- |
| Free | core manual nutrition/weight/workout/check-in loop | no interpreted analytics | basic daily status/action |
| Pro | complete tracking, scans by policy, cookbook, Health/device, supplements, workout tools | up to 30 days | standard Recovery and reports |
| Ultra | all Pro | up to 90 days and cross-domain views | briefing, baselines, evidence, adaptive proposals, Live Replan, prepared activity, reviews, full Coach |

## Authority paths

- Closed-beta invite/owner records may grant a bounded trial plan.
- Public access records grant only entry; they fall through to the subscription table and default to Free.
- Stripe subscription updates originate from signed, environment-matched webhooks.
- Google Play updates originate from Publisher API verification, not the native claim.
- Pending, inactive, expired and unsupported states do not grant premium access. Grace and canceled-before-period-end behavior are explicit.
- Privacy export and account deletion are never plan-gated.

## Abuse and downgrade

- AI usage is account/environment/day-key bound and idempotent.
- Ultra fair-use controls are abuse controls, not a hidden normal quota.
- Downgrade preserves meals, workouts, profile and historical user data; new premium interpretation stops.
- Account A cannot reuse Account B provider ownership or offline queue state.

## Findings

- Central policy and default-deny normalization: PASS.
- Public access does not imply paid plan: PASS.
- Price/product ambiguity rejection: PASS.
- Production billing gates: PASS in source, unconfigured live.
- Stripe event ordering: BLOCKED before paid launch.
- Real purchase/restore/refund/account-conflict matrix: BLOCKED.

## Verdict

`SOURCE SECURITY PASS — PROVIDER E2E AND STRIPE ORDERING REMAIN`
