# Kryvio Build Week Final Test Evidence

Audit date: 2026-07-21  
Environment: Windows, Europe/Vienna  
Scope: local source snapshot only; no production promotion was performed.

## Status Definitions

- **PASS**: command completed successfully and the reported result was inspected.
- **PASS WITH WARNINGS**: command completed successfully with a documented non-blocking warning.
- **FAIL**: command completed unsuccessfully because of a project defect.
- **BLOCKED**: verification requires unavailable external access, configuration, hardware, or evidence.

## Automated Verification

| Check | Command | Status | Evidence |
| --- | --- | --- | --- |
| Unit and contract tests | `npm.cmd test` | PASS | 92 test files, 397 tests passed, 0 failed. Vitest reported 5.56 seconds; command wall time was approximately 8.9 seconds. |
| TypeScript | `npm.cmd run typecheck` | PASS | Exit code 0. |
| ESLint | `npm.cmd run lint -- --quiet` | PASS | Exit code 0. |
| Next.js production build | `npm.cmd run build` | PASS WITH WARNINGS | Next.js 15.5.19 compiled successfully and generated 48 of 48 static pages. Several authenticated routes still have first-load JavaScript above the internal 500 kB target. |
| Mobile Vite build | `npm.cmd run build --workspace mobile` | PASS | 338 modules and 107 product assets built. Largest JavaScript chunk was 416.89 kB uncompressed. |
| Capacitor sync | `npm.cmd run sync --workspace mobile` | PASS WITH WARNINGS | Android, iOS, and web assets synchronized with seven plugins. Barcode scanner plugin reports no Swift Package Manager manifest; this does not block Android. |
| Android debug build | `$env:JAVA_HOME='C:\Program Files\Android\Android Studio\jbr'; mobile\android\gradlew.bat -p mobile\android assembleDebug --console=plain --no-daemon` | PASS WITH WARNINGS | Gradle reported `BUILD SUCCESSFUL in 46s`; 309 tasks were evaluated, with one executed and 308 up to date. Gradle 9 deprecation warnings remain in plugins or build scripts. |
| Production dependency audit | `npm.cmd audit --omit=dev --json` | PASS | 0 low, moderate, high, or critical production vulnerabilities. |
| Public web root | HTTP GET `/` | PASS | Existing Vercel URL returned HTTP 200. This does not prove that the deployment contains the newest local snapshot. |
| Public walkthrough | HTTP GET `/demo` | PASS WITH WARNINGS | Returned HTTP 200. The route is synthetic and non-persistent and must not be presented as backend or AI evidence. |
| Narrow source secret scan | high-confidence key/JWT/private-key patterns | PASS WITH WARNINGS | No high-confidence literal was found in the candidate source set. This is not a history-aware scan. |

## Android Artifact

The first Gradle attempt without `JAVA_HOME` failed because no Java runtime was available on `PATH`. The build was retried with Android Studio's bundled JBR and completed successfully.

- Expected path: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Observed size: 55,424,660 bytes
- Observed SHA-256: `780428BE8F6E9AD1E27EA303AC98150DFEFE0016A8198C2C9796C03681A980D9`
- APK files are ignored and are not part of the GitHub source snapshot.

## Build Warnings and Technical Debt

- First-load JavaScript remains above 500 kB on routes including Nutrition, Workouts, Dashboard, AI, Settings, and Connect.
- The barcode scanner's iOS package lacks `Package.swift`; iOS verification is not a release gate for this submission.
- The existing Vercel URL may lag the current local source. No deployment was performed during this preparation pass.

## External Verification

| Check | Status | Reason |
| --- | --- | --- |
| Latest APK on physical Samsung | BLOCKED | The phone is unavailable for this pass. Prior device evidence is not presented as proof for the newest local source. |
| Real Health Connect signals | BLOCKED | Requires the physical Android device and current permissions. No fake values were substituted. |
| Real AI provider flow | BLOCKED | Requires configured judge-safe provider access and a dedicated non-private test account. |
| Latest Supabase migrations in remote preview | BLOCKED | Remote project state was not changed during submission preparation. |
| Two-account destructive privacy QA | BLOCKED | Requires disposable remote accounts and explicit destructive-test scope. |
| Google Play Internal Testing | BLOCKED | Production/store release is outside this preparation pass. |
| GPT-5.6 contribution evidence | BLOCKED | The `/feedback` session ID is present, but the local checkout does not prove the exact model used for a specific task. |

## Release Interpretation

The local application compiles and its automated suite passes. That is not equivalent to public-launch readiness or complete judge access. The submission remains blocked until repository access, guardian eligibility, demo video, judge instructions, and model/provenance evidence are resolved.
