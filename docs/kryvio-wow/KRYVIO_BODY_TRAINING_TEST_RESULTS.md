# Kryvio Body / Training Test Results

## Decisive committed-chain results (2026-08-12)

| Gate | Fresh result |
|---|---|
| Clean install | 825 packages, 0 vulnerabilities |
| Full tests | 200/200 files, 1085/1085 tests PASS |
| Root TypeScript | PASS |
| Mobile TypeScript | PASS |
| ESLint quiet | PASS |
| Audit all / Production | 0 / 0 vulnerabilities |
| `npm ls --all` | PASS |
| Next Production / Preview | PASS / PASS, 13 manifests each |
| Mobile Production / QA | PASS / PASS |
| Capacitor Production / QA | PASS / PASS, 7 plugins |
| Android Release / Debug | PASS / PASS |

The unsigned clean-chain Release APK is 46,197,893 bytes with SHA-256
`B748B13016D371CE24D09E365142270A14FBC38DC728E4C88635A492F8320A4B`.
The QA Debug APK is 54,533,743 bytes with SHA-256
`BD6216AD7617EB38C1CD44E109B5A7BFDABC3475932CF6B688F1553CDCE8D607`.
Neither artifact is committed, signed, installed or published by this closure.
The baseline tables below remain historical evidence.

Stand: 2026-08-11

## Baselines

| Baseline | Testdateien | Tests | Ergebnis |
|---|---:|---:|---|
| gepushter Clean-Chain-Stand | 185/185 | 953/953 | PASS |
| isolierter Body-/Training-Kandidat | 200/200 | 1082/1082 | PASS |

Die Baselines werden bewusst nicht vermischt. Der Kandidat erhoeht die
Regression um 15 Testdateien und 129 Tests gegenueber dem gepushten Stand.

## Finale Kommandos

| Gate | Kommando | Exit | Ergebnis | gemessene Laufzeit |
|---|---|---:|---|---:|
| Body-/Training-Fokus | `npx vitest run <25 focused files>` | 0 | 25/25 Dateien, 172/172 Tests | 3,362 s Prozess; 1,21 s Vitest |
| 48-dp-Abschlussregression | `npx vitest run <3 accessibility files>` | 0 | 3/3 Dateien, 14/14 Tests | PASS |
| Vollstaendige Regression nach 48-dp-Fix | `npm test` | 0 | 200/200 Dateien, 1082/1082 Tests | 9,801 s Prozess; 8,46 s Vitest |
| Root TypeScript | `npm run typecheck` | 0 | PASS | 13,976 s |
| Mobile TypeScript | `npm exec tsc -- --noEmit -p mobile/tsconfig.json` | 0 | PASS | 1,540 s |
| ESLint | `npm run lint -- --quiet` | 0 | PASS | 14,973 s |
| Dependency Audit | `npm audit --audit-level=low` | 0 | 0 bekannte Vulnerabilities | 2,553 s |
| Next Production | `npm run build:production` mit fail-closed Production-Kontext | 0 | 61 Seiten, 13 Manifeste | 58,2 s |
| Next Preview | `npm run build:preview` mit fail-closed Preview-Kontext | 0 | 61 Seiten, 13 Manifeste | 56,6 s |
| Mobile Production | `npm run build --workspace mobile` | 0 | 409 Module | 9,8 s |
| Mobile QA | `npm run build:qa --workspace mobile` | 0 | 413 Module | 9,0 s |
| Capacitor Production + Android Release | `npm run sync --workspace mobile`, dann `gradlew.bat assembleRelease` | 0 | sieben Plugins; unsigned Release PASS | 41,3 s gesamt; 26 s Gradle |
| Capacitor QA + Android Debug | `npm run sync:qa --workspace mobile`, dann `gradlew.bat assembleDebug` | 0 | sieben Plugins; Debug PASS | 31,1 s gesamt; 20 s Gradle |
| Whitespace | `git diff --check` | 0 | PASS | < 1 s |

Der erste nackte lokale Next-Production-Aufruf stoppte erwartungsgemaess sofort
mit `vercel_environment_mismatch`, weil keine Zielumgebung gesetzt war. Der
Guard wurde nicht umgangen oder abgeschwaecht. Der anschliessende Lauf setzte
den validierten Environment-Kontext nur fuer den Prozess und bestand.

## Fokussierte Testmatrix

Die 25 fokussierten Dateien decken ab:

| Bereich | Evidenz |
|---|---|
| Core Body | BMI, Minderjaehrigen-Guard, Quellen, Future Date, Fat/Lean Mass, REE, Confidence, keine Zielmutation |
| Core Training | Profilvalidierung, Legacy-Snapshot, Split, Equipment, Zeitbudget, Exclusions, Recovery, Progression |
| Training Event | Record/Proposal/Apply/Reject/Revert, Missing Evidence, keine erfundene Last oder 1RM |
| Server Body | striktes Schema, serverseitige Confidence, Row Mapping, optionales Schema |
| Server Training | Draft/Resume, Preview/Confirm, Idempotenz, Account-/Environment-Bindung |
| Routes | Auth fuer jede Mutation, Service-Persistenz, Preview nicht mutierend, durable Body-Write-Semantik |
| Product Truth | reale BMI-/Energy-Werte, keine erfundenen Daten, beobachteter Verbrauch autoritativ |
| Migration | additive SQL, RLS, Grants, leere Search Paths, Indizes, Replay, Konflikt und Relation Scope |
| Web UI | kanonischer Workout-Save vor Review, Plan-/Session-Bindung, explizites Revert |
| Product UI | Body Empty/Loading, Modalvertrag, Shared Web/Mobile, Post-Workout Diff, DE/EN/TR |
| Mobile | accountgebundener Draft, Offline Day Key, optimistische Completion, 48 dp, genau-einmaliger Serverersatz |
| Existing Workout | expliziter Start, eine Live Session, monotone Mutationszeit, terminales Finish |

Fokussierte Testdateien:

1. `components/screens/workouts-post-workout.test.ts`
2. `lib/adaptiveTrainingPlanSnapshot.test.ts`
3. `lib/adaptiveTrainingServer.test.ts`
4. `lib/bodyCompositionAdaptiveTrainingMigration.test.ts`
5. `lib/bodyCompositionServer.test.ts`
6. `lib/bodyTrainingRouteContracts.test.ts`
7. `lib/bodyTrainingTruthServer.test.ts`
8. `lib/training.test.ts`
9. `lib/trainingAdaptationClient.test.ts`
10. `lib/trainingAdaptationEventMigration.test.ts`
11. `lib/trainingAdaptationPersistence.test.ts`
12. `lib/trainingAdaptationServer.test.ts`
13. `lib/trainingSetupDraftCache.test.ts`
14. `lib/workoutApi.test.ts`
15. `mobile/src/trainingSetupDraftStorage.test.ts`
16. `mobile/src/workoutInteraction.test.ts`
17. `mobile/src/workoutOffline.test.ts`
18. `packages/core/src/adaptive-training.test.ts`
19. `packages/core/src/body-composition.test.ts`
20. `packages/core/src/training-adaptation-event.test.ts`
21. `packages/core/src/training-profile.test.ts`
22. `packages/core/src/workout-builder.test.ts`
23. `packages/product-ui/src/body-map.test.ts`
24. `packages/product-ui/src/body-training-ui.test.ts`
25. `packages/product-ui/src/post-workout-review.test.ts`

## Build-Artefakte

| Artefakt | Ergebnis |
|---|---|
| QA Debug APK | Version 45.2 (47), 54.567.454 Bytes, SHA-256 `5A3A4D2C1CE8EA91B5D845EE5BE8B758F55C5B045BFC20C517B147843936D45B` |
| Release APK | unsigned, 46.198.009 Bytes, SHA-256 `865327CE9F2C5F0D0F6DD1B726ECA539D3E9A7D5517DBC56D869CB719D6A0D15` |

Das Release-Artefakt ist absichtlich unsigned. Es wurde kein lokaler
Signing-Fallback hinzugefuegt und keine Store-Aktion ausgefuehrt.

## Graph- und Bundle-Ergebnisse

- Production: keine `/debug`-Route und keine `/api/env-check`-Route.
- Preview: beide QA-Routen nur ueber das kontrollierte Overlay vorhanden.
- Production Mobile: kein `qaBootstrap`- oder Preview-Test-Clock-Chunk.
- QA Mobile: QA-Bootstrap und Preview-Test-Clock erwartungsgemaess vorhanden.
- Der generische Supabase-Vendorcode enthaelt Library-Logik fuer localhost;
  dies ist kein konfigurierter Kryvio-QA-Origin.
- Vite meldet den Product-UI-Chunk mit rund 613 kB ueber 500 kB.
- Capacitor meldet bekannte iOS-SPM-Kompatibilitaetswarnungen einzelner
  Plugins. iOS ist in diesem Windows-Workblock kein Release-Gate.
- Next meldet die bereits gepushte, unbenutzte
  `resolveIntelligenceV1Runtime`-Funktion als Warnung. Der Kandidat fuegt diese
  Warnung nicht hinzu.

## Nicht ausgefuehrte Tests

- Kein aktueller Samsung-Lauf, weil `adb devices -l` kein Geraet meldete.
- Keine aktuelle TalkBack-Abnahme.
- Kein neuer mutierender Preview-E2E: Der vorhandene kombinierte Runner fuehrt
  Community und Onboarding aus und ist fuer diesen strikt begrenzten Workblock
  nicht zulaessig. Vorhandene synthetische Preview-Evidenz wird separat
  gekennzeichnet und nicht als neuer Lauf ausgegeben.
- Keine echten End-to-End-Latenzwerte fuer Bootstrap, Body Save, Session Start,
  Completion oder Adaptation. Es werden keine Performancewerte erfunden.
