# Kryvio RC1 Manifest

Status: canonical release-candidate identity

RC identifier: `KRYVIO_RC_1`

Build date: 2026-08-12, Europe/Vienna
Source commit: `1a50362409b01fbe6bffe9e455588ea2555608c3`

This manifest records a reproducible, unsigned release candidate. It is not a
store release, deployment approval, legal approval, or Production promotion.
No Git tag was created.

## Source identity

| Item | Verified value |
| --- | --- |
| Clone | Fresh external clone of `origin/main` |
| Branch | `main` |
| HEAD / origin/main | identical at the source commit above |
| Ahead / behind before documentation | `0 / 0` |
| Worktree / index / stashes | clean / clean / none |
| Node | `v24.16.0` |
| npm | `11.13.0` |
| Lockfile version | `3` |
| Root `package.json` SHA-256 | `9190F5CDA8FEE8034238A9CB13918A21F35C33BD5B35031DACDCD90BC36742EA` |
| Root `package-lock.json` SHA-256 | `2BCED2D9A74E8A8B5561B2E55F700544EDFBC53BDB823717BD3AF4656B0E77C0` |

## Product identity

| Item | Value |
| --- | --- |
| Android application ID | `com.kryvio.app` |
| Android version | `45.2 (47)` |
| Mobile package version | `45.2.0` |
| Root package version | `45.0.0` |
| Platforms in this gate | responsive web and Android |
| Release signing | not configured in the RC shell; release APK is unsigned |

## Dependency and route inventory

| Inventory | Fresh count |
| --- | ---: |
| Lockfile package entries | 915 |
| Root runtime dependencies | 30 |
| Root development dependencies | 6 |
| Mobile runtime dependencies | 17 |
| Mobile development dependencies | 6 |
| Source `page.tsx` files | 42 |
| Source API `route.ts` files | 73 |
| Source page/API route files | 115 |
| Next static pages reported by both builds | 61 |
| Next manifests verified | 13 Production / 13 Preview |
| Vite modules transformed | 404 Production / 408 QA |
| Mobile QA dist assets | 14 |

`npm ls --all` completed successfully. Optional platform packages reported by
their upstream packages are not installed on this Windows/Android gate and did
not invalidate the dependency graph.

## Migration identity

The RC pass computed local hashes and performed no remote migration or repair.
The status column is the expected environment contract inherited from the
owner-approved Preview closure. Production absence was not changed by this RC
workblock.

| Migration | SHA-256 | Expected Preview state | Expected Production state |
| --- | --- | --- | --- |
| `20260731120000_body_composition_adaptive_training.sql` | `CBEC7BB7A31E223448B25811BBBDAAE6D15DE46AFD1958658674307EF9867974` | applied per committed Preview evidence | absent |
| `20260801234110_training_adaptation_event_runtime.sql` | `1555BFB838C2C4A7D01C39EB316A6775C80AFA5BD92E154FADB35340B5CAEDC5` | applied per committed Preview evidence | absent |
| `20260804212243_kryvio_intelligence_v1.sql` | `18D3F2FA5A61F268F1042EBD891409CB663007FD32146FE08116D97FCB36F448` | expected by Intelligence V1 Preview closure | absent |
| `20260808160000_kryvio_knowledge_user_scope_index.sql` | `D64FD2B5532D376F12F29021039C4BF59FBFDE9C8B6DF7D84C6BF21D8AA6E006` | expected by Intelligence V1 Preview closure | absent |

The fresh RC clone did not contain remote link credentials and did not query or
mutate remote migration history. A future store candidate must rerun a
read-only environment guard and migration-history comparison.

## Fresh verification matrix

| Gate | Command | Exit | Fresh result |
| --- | --- | ---: | --- |
| Install | `npm.cmd ci` | 0 | 825 packages added; 829 audited; 0 vulnerabilities |
| Tests | `npm.cmd test` | 0 | 200/200 files; 1085/1085 tests |
| Root TypeScript | `npm.cmd run typecheck` | 0 | PASS |
| Mobile TypeScript | `npx.cmd tsc -b mobile/tsconfig.json --pretty false` | 0 | PASS |
| ESLint | `npm.cmd run lint -- --quiet` | 0 | PASS |
| Dependency audit | `npm.cmd audit --audit-level=low` | 0 | 0 vulnerabilities |
| Production dependency audit | `npm.cmd audit --omit=dev --audit-level=low` | 0 | 0 vulnerabilities |
| Dependency graph | `npm.cmd ls --all` | 0 | PASS |
| Next Production | `npm.cmd run build:production` | 0 | 61 pages; 13 manifests |
| Next Preview | `npm.cmd run build:preview` | 0 | 61 pages; 13 manifests |
| Mobile Production | `npm.cmd run build --workspace mobile` | 0 | 404 modules |
| Mobile QA | `npm.cmd run build:qa --workspace mobile` | 0 | 408 modules |
| Capacitor Production | `npm.cmd run sync --workspace mobile` | 0 | 7 plugins |
| Capacitor QA | `npm.cmd run sync:qa --workspace mobile` | 0 | 7 plugins |
| Android Release | `gradlew.bat clean assembleRelease` | 0 | unsigned release APK built |
| Android Debug | `gradlew.bat assembleDebug` | 0 | debug APK built |

Measured process durations were approximately 45.3 s for install, 24.6 s for
the full test process, 21 s for root TypeScript, 13 s for mobile TypeScript,
55 s for ESLint, 119.3 s for Next Production, 208.5 s for Next Preview, 22.6 s
for Mobile Production, 15.9 s for Mobile QA, 25.7/23.1 s for Capacitor
Production/QA, and 134.4/37.2 s for Android Release/Debug.

## Artifacts

The APK files are local build evidence and must not be committed.

| Artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| `app-release-unsigned.apk` | 46,197,893 | `B748B13016D371CE24D09E365142270A14FBC38DC728E4C88635A492F8320A4B` |
| `app-debug.apk` (QA) | 54,533,743 | `BD6216AD7617EB38C1CD44E109B5A7BFDABC3475932CF6B688F1553CDCE8D607` |

## Build-graph isolation

Production verification passed with no `/debug` or `/api/env-check` route.
Preview verification passed with those two approved QA routes. Production did
not include Preview Test Clock, QA bootstrap tooling, fault injection,
synthetic account data, local QA origins, environment files, or service-role
material. QA-only modules appeared only in the QA bundle.

## Fresh Samsung smoke

Device: Samsung SM-S931B. The exact QA debug APK above was installed with
`adb install -r`; installed identity was `45.2 (47)`.

| Check | Result |
| --- | --- |
| Session persistence over force stop | PASS |
| Root tabs | 5/5 PASS plus 20 rapid transitions |
| Quick Add / Android Back | PASS |
| Food Scan entry / Android Back | PASS; no meal saved |
| Body Composition disclosure | PASS; no measurement saved |
| EN -> DE -> EN | PASS; no mixed system copy in sampled states |
| Cached offline Today | PASS; last-known plan remained visible |
| Reconnect and retry | PASS; live Today restored |
| Crash / ANR / uncaught TypeError | 0 / 0 / 0 |

Ten fresh Android Activity launches measured `TotalTime` median 331 ms and
maximum 340 ms; `WaitTime` median 332.5 ms and maximum 342 ms. These are
Activity timings, not first-meaningful-content telemetry. A rapid 20-tab
stress sample rendered 800 frames with 11 janky frames (1.38%); the synthetic
ADB tap cadence produced high-input-latency counters and is not user telemetry.

In-WebView presentation commits were measured over seven runs per root target:
Today 16.7/20.1 ms median/max, Nutrition 16.5/19.7 ms, Training 16.6/16.8 ms,
Recovery 16.5/16.7 ms, and Coach 16.5/18.6 ms. Body disclosure measured
0.1/0.2 ms over ten runs. These values cover local presentation changes only,
not bootstrap or provider latency. The last committed controlled Food Scan
evidence recorded 9,576 ms provider analysis and 3,747 ms confirmation.

## Known non-blocking build warnings

- One unused `resolveIntelligenceV1Runtime` warning in the Next build.
- Main Product UI Vite chunk is approximately 612.92 kB before compression.
- The iOS MLKit barcode plugin reports an upstream Swift Package Manager
  compatibility warning; iOS is not an RC1 release gate.
- Gradle reports future-version deprecations and unstripped debug native
  libraries; both Android builds still pass.
- Post-workout mutation was not repeated in this non-mutating RC smoke. The
  committed physical durability evidence remains the source of truth.

## RC boundaries

- Product source changes: none.
- Deployment: none.
- Production mutation: none.
- Remote migration: none.
- Store purchase or billing activation: none.
- Release signing: none.
- Account deletion: none.
- Preview-only owner beta access was bound separately at the owner's request;
  no identity value is recorded in this document.

## Verdict

The source and local artifacts satisfy the RC code/build gate. Devpost media,
store signing, billing, legal, account-deletion and declaration gates are
tracked separately in `KRYVIO_RC1_RELEASE_GAP_MATRIX.md`.
