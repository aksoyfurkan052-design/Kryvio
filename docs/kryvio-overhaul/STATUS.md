# Kryvio V47 Status

Last updated: 2026-07-18

## Baseline

- [x] Pre-V47 baseline: 49 test files / 200 tests pass.
- [x] Post-quality-gate regression: 60 test files / 247 tests pass.
- [x] TypeScript passes.
- [x] ESLint passes.
- [x] Next production build passes.
- [x] Mobile Vite build passes.
- [x] Existing mobile chunk budget is below 500 KB.
- [x] Capacitor Android sync and debug APK build pass.
- [x] Debug APK installed on the physical Samsung (`SM_S931B`).

The installed APK is version `45.1` (`versionCode 46`) with SHA-256
`B3F473FC014AC71FCC66C5AA84DF44CB2DD8D76B6C5D389765DEF499F2E4764B`.

## Phases

- [x] Phase 0: repository audit and feature inventory.
- [x] Phase 1: domain contracts, capabilities, quotas and tests.
- [x] Phase 2: additive persistence, RLS and intelligence APIs implemented locally.
- [x] Phase 3: Stripe/Google billing contracts and server verification implemented.
- [x] Phase 4: native Play Billing adapter implemented and Java compilation verified.
- [x] Phase 5: shared recommendation presenter, i18n cleanup and design-system integration.
- [x] Phase 6: Today and Recovery consume the same ranked V7 recommendation.
- [x] Phase 7: Nutrition duplicate-state audit, localized values and shared macro presentation.
- [x] Phase 8: existing Training/Coach flows retained; V7 context and server quotas integrated.
- [x] Phase 9: web Stripe catalog/checkout/portal and native purchase states implemented.
- [x] Phase 10: complete automated regression suite and release builds.
- [x] Phase 11: physical Samsung core-flow QA; unavailable negative permission and store states remain documented blockers.
- [x] Phase 12: production endpoint and native CORS smoke verification; provider purchase logs remain gated by external store setup.

## V47 Implemented

- `BootstrapPayloadV7` with capabilities, AI quotas, recommendations, baselines, weekly review, billing catalog and sync diagnostics.
- Deterministic recommendation ranking and evidence presentation shared by web and Android.
- Event-scoped live replan after health, meals, check-in, supplements, workouts and body-weight changes.
- Additive V47 schema for baselines, recommendations, adjustments, weekly reviews and service-only billing events.
- Server-authoritative AI quota consumption with Pro and Ultra limits.
- Stripe test catalog, checkout, customer portal and duplicate-subscription guard.
- Native Google Play Billing adapter for `kryvio_pro` and `kryvio_ultra`, with server verification and restore contracts.
- Localized membership purchase states in English, German and Turkish.
- No hardcoded public purchase prices and no production checkout unlock.
- Workout elapsed time is persisted every ten seconds and restored after process death.
- Native CORS accepts the explicit `X-Kryvio-Platform` header used by the bundled Android app.

## Physical Samsung Evidence

- Auth/MFA completes and one authenticated bootstrap opens the app without the previous endless loading state.
- Health Connect reports real sleep, resting heart rate and steps; the final owner-device refresh returned 6,173 steps.
- Missing HRV remains `No data`; Kryvio does not synthesize a replacement value.
- Active energy is present but visibly stale (12-13 days), so it is not presented as current.
- A known Open Food Facts barcode resolved complete calories, protein, carbohydrate and fat values. Changing 100 g to 200 g scaled every value deterministically.
- AI Food Scan used a real Android photo-picker image, returned five editable components and recalculated totals when one component changed from 120 g to 240 g. The explicit save boundary remained intact.
- Coach quick questions returned a structured answer with evidence, disclaimer and confirmation actions.
- Training exposes templates, explicit start/continue, sets, weight, repetitions, RPE, pause and finish. A running session restored after force-stop with its persisted elapsed time.
- Production root returns HTTP 200 and the native bootstrap CORS preflight returns HTTP 204.
- Final Preview `https://kryvio-v24-adaptive-i18n-7lf7ljjxb.vercel.app` and
  Production `https://kryvio-v24-adaptive-i18n-f4htxps11.vercel.app` are
  `Ready`; the stable production alias points to the final artifact.

## Quality Gate Follow-up

- AI Food Scan and Coach now use qualitative confidence; model certainty cannot render as `100%`.
- Today, Recovery, Analytics and Coach share the canonical readiness range and trust labels.
- Recommendation category/action integrity and Coach intent alignment have explicit tests.
- Web and native training planning use the structured exercise builder.
- Today density is reduced and Ultra Activity shows only persisted real changes.
- Barcode and Food Scan were repeated on the final Samsung build with deterministic gram scaling.
- A real save-path meal test was intentionally not repeated after cleanup to avoid changing the owner's nutrition history; analysis, correction, deterministic scaling and no-auto-save boundaries were verified.
- Health permission denied/revoked and Play purchase lifecycle states require controlled test accounts or system-state changes and remain open QA cases.

## Current External Blockers

- Google Play products/base plans are not verifiable from source code.
- A Play Developer API service account is required for real receipt verification.
- RTDN requires Play Console and Pub/Sub configuration.
- Production payment remains intentionally locked.
- Final operator/legal text requires external professional review.
- Exercise clips require approved real footage.
- The V47 additive migrations are applied to the linked Supabase project.
- Play Billing cannot be considered end-to-end complete until products, base plans, tester account and service account exist in Play Console.

## Next Exact Step

Use an isolated QA account for meal-save/live-replan, account-switch isolation,
denied/revoked Health permissions, offline replay and notification lifecycle.
In parallel, finish operator/legal review and Play Billing Internal Testing before
any public or paid launch claim.
