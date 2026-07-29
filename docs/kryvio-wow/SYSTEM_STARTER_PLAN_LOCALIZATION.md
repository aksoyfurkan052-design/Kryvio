# System Starter Plan Localization

Stand: 2026-07-22

## Scope

This contract localizes only verified Kryvio-owned starter plan names. User-created plan names remain stored and displayed exactly as entered. Workout contents, exercises, history, plan IDs, Product Truth, recommendations, APIs and subscriptions are outside this change.

## Canonical Identity

- Semantic key: `kryvio.full_body_starter`
- New starter templates store the locale-neutral canonical title `Kryvio Full Body Starter`.
- Existing records are not migrated or renamed.
- Supported display names:
  - German: `Kryvio Ganzkörper-Einstieg`
  - English: `Kryvio Full Body Starter`
  - Turkish: `Kryvio Tüm Vücut Başlangıç`

## Safe Legacy Recognition

A legacy title is treated as a system starter only when both conditions hold:

1. The stored name is one of the exact known starter titles.
2. Stable system provenance is present: onboarding source plus a `starter-` template ID, or template source plus a `starter-` parent template ID.

Name-only matching is not accepted. A user plan containing `Kryvio`, a similar title, or a `starter-`-like ID with user ownership remains user content.

## Presentation And Persistence

- `localizedWorkoutName(...)` is the single display resolver for Today, Training, plan lists, history, plan detail and workout sessions.
- Today receives current UI locale separately from the canonical Product Truth locale so a locale switch updates the system plan label immediately while bootstrap refresh is pending.
- `workoutNameForPersistence(...)` keeps the existing stored system title when an unchanged localized label is submitted from an editor.
- A real manual rename is persisted as user input.
- No plan, workout or history row was migrated or mutated. Locale changes required for QA were restored to the original Turkish setting.

## Automated Evidence

- System display names in DE, EN and TR.
- Locale changes affect display only.
- User names, Kryvio-like custom names and history remain unchanged.
- Legacy recognition requires title plus stable system provenance.
- Empty and unknown semantic-key fallbacks are safe.
- Today and Training resolve the same name.
- Visible and screenreader plan-row names are identical.
- Unchanged localized editor values preserve the stored system title.

Final focused result: 5 files, 40 tests passed. Full result: 113 files, 534 tests passed.

## Samsung Evidence

Device: Samsung SM-S931B (`RFCY30S2LDW`). Final debug APK installed successfully.

- German Today row: `13-de-today-plan-row.png`
- German Training root: `14-de-training-root-fixed.png`
- English Today row: `16-en-today-plan-row.png`
- English Training root: `17-en-training-root.png`
- Turkish Today after restart: `23-final-tr-today-plan-row.png`
- Turkish Training after restart: `24-final-tr-training-root.png`
- Turkish plan detail, opened read-only and closed without save: `25-final-tr-plan-detail-readonly.png`

Evidence directory: `docs/kryvio-wow/evidence/starter-plan-localization-2026-07-22/`.

No workout session was started on the connected personal account because that would create production workout data. Session localization remains covered by the shared resolver and automated integration tests; a physical session check requires a dedicated disposable QA account.

## Build Artifact

- APK: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Size: 54,614,121 bytes
- SHA-256: `9F1501C4B4FC73D2643EC3A17658EFB1A550CA9B4369FA623CBF08365DC5B1C4`
