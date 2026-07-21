# Kryvio V47 QA Checklist

## Automated

- [x] Core intelligence and quota unit tests.
- [x] Capability matrix tests for Free, Pro and Ultra.
- [x] Recommendation ranking, expiry and resolution tests.
- [x] Weekly review low-coverage tests.
- [x] Billing catalog and verification input tests.
- [x] Two-account RLS verification for new tables.
- [x] Root TypeScript, ESLint, Vitest and Next build.
- [x] Mobile TypeScript/Vite, Capacitor sync and Android debug build.

Final regression on 2026-07-18: 54 test files / 218 tests, TypeScript, ESLint,
Next production build and Mobile Vite build all pass. The largest mobile
JavaScript chunk is 305.00 kB.

## Web and Native Parity

- [x] Today: shared V7 decision presenter, readiness and next action contract.
- [ ] Nutrition: same totals, remaining protein and meal history.
- [ ] Training: same templates, active session and completion state.
- [x] Recovery: shared V7 range, evidence and missing-signal contract.
- [ ] Coach: same proposals, confirmation and fallback.
- [x] Account: same server-provided entitlement and usage snapshot contract.

## Physical Samsung

- [x] Login/MFA and single bootstrap.
- [ ] Health permission granted, partial, denied and revoked. Granted 10/10 is verified; partial, denied and revoked remain open.
- [x] Resume sync refreshes bootstrap and real step values.
- [ ] Barcode freeze, review and save. Freeze/review/scaling are verified; owner-history save was intentionally not performed.
- [ ] Food photo analysis, correction and save. Analysis/correction/no-auto-save are verified; owner-history save was intentionally not performed.
- [x] Workout start, pause, process death and restore.
- [ ] Supplement notification deep link.
- [ ] Offline deterministic queue replay.
- [ ] Android back closes overlays before route navigation.

Samsung device: `SM_S931B`, package `com.kryvio.app`, installed version `45.1`
(`versionCode 46`). The active workout restored at `01:28`; Supabase had already
persisted 80 seconds, demonstrating process-death recovery rather than an in-memory timer.

## Billing Internal Test

- [ ] Localized catalog.
- [ ] Pending purchase.
- [ ] Successful purchase and acknowledgement.
- [ ] Cancellation and grace period.
- [ ] Restore.
- [ ] Account conflict.
- [ ] Offline/store unavailable.
- [ ] Production lock remains enforced.

## Layout and Accessibility

- [ ] 360, 390 and 412 px widths.
- [ ] Small height and system keyboard.
- [ ] Large text and long German strings.
- [ ] DE, EN and TR.
- [ ] Screen-reader names and 48 dp targets.
- [ ] Reduced motion.
- [ ] No CTA hidden by safe areas or bottom navigation.
