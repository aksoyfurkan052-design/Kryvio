# Production Account Golden Path

Status date: 2026-08-15. Scope: one synthetic disposable Production Closed-Beta account. The account is a Beta Ultra account because the current closed-beta invite schema accepts only Pro or Ultra; it is not a paid subscription and has no Stripe customer or purchase entitlement.

## Passed flows

- Google login and initial staged session creation.
- Legal, Privacy, and wellness acceptance.
- Adult onboarding with synthetic profile, goal, training, sleep, and nutrition inputs.
- Profile update and reload persistence.
- Locale EN to DE update and reload persistence.
- Today: truthful check-in priority, missing readiness signals, and real prepared events.
- Nutrition: one synthetic manually entered meal saved and reloaded.
- Recovery: no fabricated Health data; missing evidence and low decision confidence shown honestly.
- Coach: one structured grounded response; proposed mutation explicitly discarded.
- Training: root/setup flow loads; no fake plan or workout was created.
- Membership: Beta Ultra displayed without a store price; billing stayed unavailable and fail-closed.
- Devices: browser limitations, permission coverage, data availability, and freshness remained separate.
- Privacy export: generated, downloaded, inspected for account scope, and removed locally.
- Account Delete entry: confirmation contract inspected and canceled; deletion was not authorized.
- Logout and browser Back protection.

## Failed or blocked flows

- Body Composition same-day save returned HTTP 400 on the old staged candidate. The client converted a date-only measurement to local noon, which could be in the future. A locale-independent helper and three unit tests now fix this locally; the fix is not deployed.
- Re-login did not return to the staged origin. See `PRODUCTION_GOOGLE_OAUTH_E2E.md`.
- The staged candidate exposed a React hydration warning caused by persisted locale vs server first-render mismatch. The local source now fixes the initial render contract; the fix is not deployed.
- The Membership retry label used scan-specific English copy in German. Central retry copy is fixed locally; the fix is not deployed.
- Account Delete execution remains separately prohibited.
- A Free account cannot be admitted by the current Closed-Beta invite constraint. Free policy remains automated-test evidence, not this account's runtime plan.

## Data handling

- Only synthetic QA values were entered.
- No private owner identity or real Health data was used.
- No billing or store action occurred.
- The downloaded export and raw runtime logs were deleted after sanitized review.
- The synthetic account remains available for the owner-approved follow-up E2E.
