# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Legal, Privacy, Store and Protection Release Blockers

## Closed beta blockers

- Final real operator identity and public serviceable address are not configured.
- Role-email forwarding and support ownership are not verified.
- Latest legal acceptance migration is not applied remotely and RLS is not remotely tested.
- Account export/delete have not been run end to end against a dedicated deployed QA account with all relevant data.
- Professional review of imprint, privacy, terms, health/AI and beta wording is absent.
- Physical Android QA for Membership, Fair Use, Coach and Recovery analytics is complete on the latest debug APK. Destructive privacy flows and real Store transactions remain pending.

The current invite-only technical build can continue as an internal implementation environment; it must not be described as legally approved.

## Public beta blockers

All closed-beta blockers, plus:

- Complete operator disclosures and removal of draft/incomplete placeholders.
- Processor contracts, regions, transfer mechanisms, retention and support/DSAR procedures.
- Approved retention schedule with technical cleanup.
- Google Play Data Safety and Health Apps declarations.
- Stable privacy/account-deletion URLs and Play Console verification.
- Independent security review, incident response and backup/deletion evidence.
- Accessibility and account-isolation E2E evidence.

## Paid launch blockers

All public-beta blockers, plus:

- Final subscription/consumer/withdrawal terms.
- Live merchant/store configuration and release signing.
- Google Play and optional web billing E2E: localized prices, purchase, pending, server verification, acknowledgement, RTDN/webhook replay, upgrade/downgrade, cancel, refund, grace period, restore and account conflict.
- Transparent cancellation/restore routes and production monitoring.
- Store listing and paywalls audited against real capability/limit truth.

## Product truth blockers

- Ultra Food Scan now uses `fair_use_unlimited` with no hidden regular daily/monthly scan quota. Paid launch remains blocked until the disclosure, abuse process, support path and legal wording are professionally reviewed.
- Pro Food Scan remains 60/month as a safe technical policy; final commercial approval is `PRODUCT_DECISION_REQUIRED`.
- Monthly review and real exercise clips are not proven end to end and must not be sold as available.
- Forecast capability must not render a forecast without a supported model and sufficient real data.
- Production checkout remains disabled.

## Technical rollout order

1. Approve operator inputs and draft content changes.
2. Apply `20260721120000_legal_privacy_protection.sql` to a non-production QA environment.
3. Apply `20260721210000_subscription_usage_policy.sql` to the same QA environment.
4. Run grants/RLS/two-account and quota-isolation tests.
5. Deploy Preview only and verify every public/offline legal route.
6. Run account export/delete, analytics-consent, consent-version/hash and support flows.
7. Run Google Play Internal Testing for purchase, pending, acknowledgement, restore, grace period and account conflict.
8. Obtain professional legal/store/security review.
9. Only then consider public/paid promotion through the separate release process.
