# Kryvio Test Evidence

## Automated final regression - 2026-07-18

- `npm.cmd test`: 60 files, 247 tests passed.
- `npm.cmd run typecheck`: passed.
- `npm.cmd run lint -- --quiet`: passed.
- `npm.cmd run build`: Next.js 15.5.19, 48 static pages, passed.
- `npm.cmd run build --workspace mobile`: passed, largest JS chunk 321.37 kB.
- Capacitor sync: passed with seven plugins.
- Android `assembleDebug`: passed.

## Physical Samsung

- Device: Samsung `SM_S931B`, Android package `com.kryvio.app`.
- Installed: version `45.1`, versionCode `46`.
- APK SHA-256: `B3F473FC014AC71FCC66C5AA84DF44CB2DD8D76B6C5D389765DEF499F2E4764B`.
- MFA/bootstrap: passed after native CORS header fix.
- Cold launch: activity draw 397 ms; authenticated product state loaded in 6.181 s.
- Health: real sleep 6.6 h, resting HR 51 bpm and steps refreshed to 6,173;
  HRV remains missing and active energy remains visibly stale.
- Barcode: known OFF EAN, complete macros and deterministic 100 g to 200 g scaling.
- Food Scan: real picker image, five editable components, qualitative confidence,
  one disclaimer, deterministic 120 g to 240 g recalculation and explicit save boundary.
- Coach: structured basis, one disclaimer and confirmable actions. A real training
  question initially exposed an intent mismatch; the production fix now returns
  controlled training guidance and an `Open Training` action.
- Readiness: Today, Recovery hero and Recovery analytics all show `57–79` rather
  than exposing a second midpoint value.
- Plan builder: physical UI exposes plan metadata plus structured exercises,
  sets, repetitions, load, RPE, add/remove and ordering controls; no text parser.
- Workout: active session restored after process death. UI showed `01:28`; server
  had persisted 80 seconds through ten-second autosave.

## Deployments and database

- Vercel Preview: `https://kryvio-v24-adaptive-i18n-7lf7ljjxb.vercel.app`, Ready.
- Vercel Production: `https://kryvio-v24-adaptive-i18n-f4htxps11.vercel.app`, Ready and aliased to `https://kryvio-v24-adaptive-i18n.vercel.app`.
- Supabase migration `20260718134500_v48_intelligence_activity_source.sql` applied.
- SQL verification: source event constraint, trigger check and source-event index present.

## Evidence files

- `output/android-quality-gate/final/today.png`
- `output/android-quality-gate/final/recovery-range.png`
- `output/android-quality-gate/final/nutrition.png`
- `output/android-quality-gate/final/barcode-scanner.png`
- `output/android-quality-gate/final/barcode-review-200g.png`
- `output/android-quality-gate/final/ai-scan-result.png`
- `output/android-quality-gate/final/ai-scan-result-240g.png`
- `output/android-quality-gate/final/coach-training.png`

## Open evidence

- Meal save/live-replan with an isolated QA account.
- Health denied/revoked, offline queue, account switch and Play Billing sandbox.
- TalkBack, 200% font scale and complete DE/EN/TR visual sweep.
