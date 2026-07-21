# Kryvio V41 Refactor Blueprint

## Scope

V41 repairs the existing onboarding, nutrition, supplement, and health flows without
introducing a second product shell. Web and Android continue to consume the same
`@kryvio/core` contracts and `@kryvio/product-ui` components.

## Runtime topology

- Next.js on Vercel owns authenticated API orchestration and server-side validation.
- Supabase owns authentication, account-isolated persistence, and additive migrations.
- The bundled Capacitor client owns native notifications, Health Connect, and offline replay.
- `packages/core` owns deterministic data normalization and aggregation.
- `packages/product-ui` owns shared visual components, trust notices, and interaction states.

## Contracts

### Health dashboard snapshot

`buildHealthDashboardSnapshot()` merges the freshest valid value for sleep, HRV,
resting heart rate, steps, and active energy. Sleep, HRV, and resting heart rate may
come from the previous 48 hours; steps and active energy prefer the current local day.
Zero and invalid values never replace a valid signal. Each signal carries freshness
metadata so the UI can distinguish missing data from stale data.

### Micronutrient normalization

`normalizeMicronutrientSource()` maps provider aliases such as `vitamin_d`,
`vitamin-d`, and `vitaminD` to one canonical key. Missing provider values remain
unavailable rather than becoming numeric zero. Coverage is represented as a state
(`none`, `partial`, or `complete`) and an available nutrient count.

### Supplement amount

Supplement routines store a numeric `doseAmount` plus an explicit `doseUnit`
(`mg`, `g`, or `mcg`). `doseLabel` remains a derived compatibility field during the
additive rollout. API validation and UI steppers share the same 0.001-100000 range.

### Explicit health-data consent

The onboarding request requires `healthDataConsent: true`. Supabase records the
accepted text version and timestamp in the calibration record. The consent checkbox
starts false and the first Continue action remains disabled until accepted. Withdrawal
is exposed in Settings and recorded server-side without silently deleting account data.

### AI trust notice

Every shared AI result surface uses one localized `AiSafetyNotice` component. The
German text is fixed to the approved V41 copy. Processing states use the same border
shimmer and respect reduced-motion preferences.

## Data migration

V41 is additive before enforcement:

1. Add numeric supplement dose columns and consent audit fields.
2. Backfill parseable legacy dose labels without deleting the original label.
3. Update API and clients to dual-read old rows and dual-write the compatibility label.
4. Enforce explicit consent in the onboarding RPC after Web and Android builds consume
   the new contract.

## Failure boundaries

- A missing Health signal degrades one metric, not the entire dashboard.
- A provider-specific nutrient key degrades to unavailable only after alias mapping.
- Failed consent persistence prevents onboarding completion.
- Failed AI explanation preserves deterministic nutrition and recovery values.
- Notification failure never rolls back a saved supplement routine.

## Verification boundaries

- Pure Vitest coverage for health merging, nutrient aliases, supplement formatting, and
  consent defaults.
- API/schema validation for numeric amounts and mandatory consent.
- Web and mobile TypeScript builds plus Next production build.
- Android debug build and physical-device install when ADB is available.
- Visual QA at 390x844 and 1440x900 for onboarding, Today, Nutrition, Supplements,
  Settings, and all AI notice placements.
