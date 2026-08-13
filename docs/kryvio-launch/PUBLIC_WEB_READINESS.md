# Public Web Readiness

## Product inventory

The repository contains 42 page routes and 74 API route handlers. Public/auth entry routes include landing, login, registration, email confirmation, password recovery/update, Google callback, mobile callback, legal, privacy, support and account-deletion information. Authenticated surfaces include Today, Nutrition, Training, Recovery, Coach, Barcode, Community, Profile, Settings, Membership, Devices/Connect and Supplements.

## User-facing readiness matrix

| Area | Source/build | Preview evidence | Production dependency | Status |
| --- | --- | --- | --- | --- |
| Landing / SEO / social | present; release-aware; real product image | build-tested | public mode and final origin | PARTIAL |
| Signup / login | email/password and Google PKCE | prior Preview evidence | exact Production Auth/OAuth config | PARTIAL |
| Password recovery | confirmation and update flow | automated contracts | Production mail delivery/template QA | PARTIAL |
| Onboarding | persisted server flow; Production schema present | Preview golden paths | Production Auth and browser smoke | PARTIAL |
| Today / Nutrition / Training / Recovery | canonical Product Truth; Production schema present | extensive Preview/Android evidence | Production Auth and browser smoke | PARTIAL |
| Coach | grounded fallback and reversible action contracts; Production schema present | Preview action E2E | provider config and Production smoke | PARTIAL |
| Community / body composition / adaptive training | implemented; Production schema present | Preview schema/evidence | Production Auth and browser smoke | PARTIAL |
| Account / settings / devices | implemented with loading/error/offline states | prior QA | Production Auth account golden path | PARTIAL |
| Membership | provider catalog prices; central capabilities | UI/contracts | billing catalog/products disabled | BLOCKED FOR PAID |
| Export | paginated, streamed, account-scoped | automated contracts | high-volume Production-equivalent QA | PARTIAL |
| Delete account | confirmation, recent auth, cleanup, idempotency | code/contracts | disposable-account owner-approved E2E | BLOCKED |
| Legal / privacy / support | public routes exist | route/build QA pending in this workblock | operator facts, legal review, live mail routing | BLOCKED |
| Error / offline | public errors plus cached app states | automated coverage | Production smoke | PARTIAL |

## Public access model

`closed_beta` retains invite-only access. `public_beta` and `paid` allow an authenticated user without an invite to receive a public Free access record. That record does not grant Pro/Ultra; server-validated subscription state remains authoritative. Invite and owner access continue to take precedence.

## QA dependency removal

- Production optimized builds reject Preview Supabase, localhost origins and enabled QA instrumentation.
- Internal routes are blocked in Production middleware and no longer accepted as auth `next` targets.
- Test clock requires Preview environment, matching Preview project and QA instrumentation.
- Mobile Production rejects localhost/ADB origins and Preview project references.

## Public launch minimum

1. Completed: apply and verify the exact approved Production forward migration.
2. Configure exact Production environment and Auth redirects.
3. Verify signup, confirmation, recovery, Google login, onboarding and account logout in Production-equivalent smoke.
4. Publish reviewed legal/operator content and verify role mailboxes.
5. Approve disposable account-delete E2E.
6. Add operational monitoring, incident ownership and restore rehearsal.

## Production-equivalent local smoke

An optimized Production build was started with an ignored, synthetic, fail-closed Production environment. Landing, Login, Privacy, Imprint, Terms and Support returned 200; an unknown route returned the public 404; `/developer` and `/launch` returned 404; CSP was enforcing; and the health endpoint returned a bounded degraded 503 because the synthetic database was deliberately unreachable. No stack, project ref or secret was exposed.

Responsive browser captures passed at 320, 360, 390, 412, 768 and 1440 CSS pixels. The console had no unexpected error or warning; the only recorded error was the deliberate unknown-route 404. This is a source/runtime-composition check, not an authenticated Production golden path.

## Verdict

`PARTIAL - Production schema ready; environment, Auth, legal/support, monitoring/backup, deployment and owner E2E gates remain.`
