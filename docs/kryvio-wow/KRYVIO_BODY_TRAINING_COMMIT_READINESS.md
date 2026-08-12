# Kryvio Body / Training Commit Readiness

## Current commit closure (2026-08-12)

**BODY/TRAINING AND DEVICE COMMIT CHAIN PUSH PASS.**

The prior dependency blocker is closed. The full reviewed foundation is commit
`5778436`; the remaining final Samsung regressions are commit `62844b8`. Both
are reachable from `origin/main` and linear on the expected baseline. The
external clean reconstruction passes 200/200 test files and 1085/1085 tests
plus all required TypeScript, lint, audit, Web, Mobile, Capacitor and Android
gates.

The chain through `27cc6dd` was pushed by normal fast-forward with no automatic
CI or deployment. Nothing in this document authorizes deployment, remote
migration, Production mutation, release signing, Billing or Store action. The
older readiness states below are historical.

Stand: 2026-08-11

## Current device delta

The final Samsung run added one bounded Body fix: deterministic latest-value
ordering for same-day measurements. It also physically closed the reachable
Body/Training acceptance matrix. Nothing is staged, committed or pushed.
Review the mixed files hunkwise; the current exact device allowlist is in
[KRYVIO_FINAL_DEVICE_COMMIT_READINESS.md](./KRYVIO_FINAL_DEVICE_COMMIT_READINESS.md).

Current verdict: **LOCAL DEVICE FIXES REQUIRE OWNER REVIEW**. The prior partial
verdict below is historical.

## Urteil

**BODY/TRAINING PARTIAL PASS - DEVICE OR ACCESSIBILITY MATRIX REMAINS**

Der Kandidat ist lokal reviewbar und technisch gruen. Er darf erst nach Owner-
Review hunkweise vorbereitet werden. In diesem Workblock wurden weder `git
add` noch Commit oder Push ausgefuehrt.

## Baseline und Schutz

- Branch: `main`
- HEAD und `origin/main`: `7a8baa5d949f4dcac33c574f95ad9335f14f13c6`
- Ausgangspunkt ahead/behind: `0 / 0`
- eingefrorener Dirty-Stand: 131 tracked, 262 untracked, 0 staged
- Root `package.json` und `package-lock.json`: bytegleich zur Eingangssicherung
- keine Package-Installation, kein Update und kein Audit-Fix
- externer Kandidat: `origin/main` plus ausschliesslich gepruefte
  Body-/Training-Aenderungen

## Counts

| Klasse | Anzahl |
|---|---:|
| Whole-file Allowlist | 63 |
| Hunkwise-only Allowlist | 13 |
| Gesamt-Commit-Huelle | 76 |
| eingefrorene Exclusions | 324 |

Die sieben Abschlussdokumente entstanden nach dem eingefrorenen 393-Pfad-
Inventar. Deshalb erhoehen sie die Commit-Huelle von 69 auf 76, aber veraendern
nicht die 324 Ausgangsexclusions.

## Whole-file Allowlist - 63

1. `app/api/body-composition/[id]/route.ts`
2. `app/api/body-composition/route.ts`
3. `app/api/training/adaptations/[id]/revert/route.ts`
4. `app/api/training/adaptations/route.ts`
5. `app/api/training/post-workout/resolve/route.ts`
6. `app/api/training/post-workout/route.ts`
7. `app/api/training/sessions/start/route.ts`
8. `app/api/training/setup/draft/route.ts`
9. `app/api/training/setup/preview/route.ts`
10. `app/api/training/setup/route.ts`
11. `app/api/training/setup/skip/route.ts`
12. `components/screens/workouts-post-workout.test.ts`
13. `components/screens/WorkoutsScreen.tsx`
14. `lib/adaptiveTrainingServer.test.ts`
15. `lib/adaptiveTrainingServer.ts`
16. `lib/body.ts`
17. `lib/bodyCompositionAdaptiveTrainingMigration.test.ts`
18. `lib/bodyCompositionServer.test.ts`
19. `lib/bodyCompositionServer.ts`
20. `lib/bodyTrainingRouteContracts.test.ts`
21. `lib/bodyTrainingTruthServer.test.ts`
22. `lib/bodyTrainingTruthServer.ts`
23. `lib/expenditureServer.ts`
24. `lib/trainingAdaptationClient.test.ts`
25. `lib/trainingAdaptationClient.ts`
26. `lib/trainingAdaptationServer.test.ts`
27. `lib/trainingAdaptationServer.ts`
28. `lib/trainingSetupDraftCache.test.ts`
29. `lib/trainingSetupDraftCache.ts`
30. `lib/workoutApi.test.ts`
31. `mobile/src/accountCleanup.test.ts`
32. `mobile/src/accountCleanup.ts`
33. `mobile/src/offline.ts`
34. `mobile/src/trainingSetupDraftStorage.test.ts`
35. `mobile/src/trainingSetupDraftStorage.ts`
36. `mobile/src/workoutInteraction.test.ts`
37. `packages/core/src/adaptive-training.test.ts`
38. `packages/core/src/adaptive-training.ts`
39. `packages/core/src/body-composition.test.ts`
40. `packages/core/src/body-composition.ts`
41. `packages/core/src/contracts.ts`
42. `packages/core/src/format.ts`
43. `packages/core/src/offline-queue.test.ts`
44. `packages/core/src/offline-queue.ts`
45. `packages/core/src/product.ts`
46. `packages/core/src/product-truth.ts`
47. `packages/core/src/training-profile.test.ts`
48. `packages/core/src/training-profile.ts`
49. `packages/core/src/training-profile-adapter.ts`
50. `packages/product-ui/src/account-view.ts`
51. `packages/product-ui/src/body-composition.tsx`
52. `packages/product-ui/src/body-training-ui.test.ts`
53. `packages/product-ui/src/post-workout-review.test.ts`
54. `packages/product-ui/src/post-workout-review.tsx`
55. `packages/product-ui/src/training-os.tsx`
56. `supabase/migrations/20260731120000_body_composition_adaptive_training.sql`
57. `docs/kryvio-wow/KRYVIO_POST_PUSH_WORKTREE_INVENTORY.md`
58. `docs/kryvio-wow/KRYVIO_BODY_TRAINING_POST_PUSH_AUDIT.md`
59. `docs/kryvio-wow/KRYVIO_BODY_TRAINING_DEPENDENCY_CLOSURE.md`
60. `docs/kryvio-wow/KRYVIO_BODY_TRAINING_TEST_RESULTS.md`
61. `docs/kryvio-wow/KRYVIO_BODY_TRAINING_ACCESSIBILITY.md`
62. `docs/kryvio-wow/KRYVIO_BODY_TRAINING_PREVIEW_E2E.md`
63. `docs/kryvio-wow/KRYVIO_BODY_TRAINING_COMMIT_READINESS.md`

## Hunkwise-only Allowlist - 13

Diese Dateien duerfen niemals mit `git add <file>` vollstaendig aufgenommen
werden:

1. `app/api/app/bootstrap/route.ts`
2. `components/providers/FitCoreProvider.tsx`
3. `components/screens/ProfileScreen.tsx`
4. `lib/workoutApi.ts`
5. `mobile/src/App.tsx`
6. `mobile/src/api.test.ts`
7. `mobile/src/api.ts`
8. `mobile/src/secondary.tsx`
9. `mobile/src/styles.css`
10. `packages/core/src/index.ts`
11. `packages/product-ui/package.json`
12. `packages/product-ui/src/index.ts`
13. `packages/product-ui/src/tokens.css`

Nur folgende fachliche Hunks sind erlaubt:

- Bootstrap: Body-/Adaptive-Training-Truth laden und in V8 einhaengen.
- FitCoreProvider: Training-Draft-Cleanup und kanonisches
  `dispatchAndWait` fuer Completion.
- Profile/Secondary: Body-Composition-Disclosure und echte Lade-/Fehlerdaten.
- Workout API: adaptive Session, Post-Workout und Adaptation, ohne neue
  Intelligence-Materialisierung.
- Mobile App/API: Training Setup, Session, Post Workout, History und Revert.
- Mobile Styles/Tokens: ausschliesslich Body-/Training-/Post-Workout- und
  zugehoerige 48-dp-Regeln.
- Core/Product-UI-Barrels und Package Exports: nur die neuen fachlichen
  Exports.

## Body UI Owner Decision

**A. WHOLE_FILE_SAFE FOR BODY/TRAINING COMMIT**

- `packages/product-ui/src/body-composition.tsx`
- `packages/product-ui/src/body-training-ui.test.ts`

Beide Dateien sind fachlich isoliert und enthalten keine Community-, Billing-,
Legal-, Onboarding- oder neue Intelligence-Laufzeitlogik.

## Vorgeschlagene Commit-Gruppen

### 1. `feat(body): add canonical body composition domain`

Dateien: Body Core, Body Server, Body Routes, Body Truth, Energy Adapter und
die Body-/Training-Foundation-Migration. Hunkwise: nur Body-Contracts,
Formatter, Bootstrap und Export-Hunks.

Abhaengigkeit: zuerst, da Training Truth und UI den kanonischen Body-Vertrag
verwenden. Risiko: private Gesundheitsdaten; Tests fuer Scope, Replay und keine
Zielmutation sind Pflicht.

### 2. `feat(training): add canonical training profile and setup`

Dateien: `training-profile*`, Training Setup Routes, Draft Cache und Mobile
Draft Storage. Hunkwise: nur zugehoerige Core-/API-Exports.

Abhaengigkeit: Gruppe 1 stellt Schema und Contracts bereit. Risiko: Legacy-
Onboarding-Snapshot; Parser- und Account-Isolation-Tests sind Pflicht.

### 3. `feat(training): add adaptive training engine`

Dateien: `adaptive-training*`, `adaptiveTrainingServer*` und die
planbezogenen Truth-Adapter.

Abhaengigkeit: Gruppe 2. Risiko: ueberaggressive oder erfundene Anpassungen;
deterministische Engine-, Safety- und No-1RM-Tests sind Pflicht.

### 4. `feat(training): persist adaptation events`

Dateien: Adaptation Client/Server, Adaptation Routes und Revert Route.
Migration 2 ist bereits im gepushten Baseline-Stand und wird nicht erneut
committet.

Abhaengigkeit: Gruppen 1-3. Risiko: Replay, Cross-Account und doppelter Revert;
SQL-, Server- und Isolation-Tests sind Pflicht.

### 5. `feat(training): add post-workout review and reversible adaptation`

Dateien: Post-Workout Routes/Presentation, Session Start, Workout API,
Offline Queue, Account Cleanup und Mobile Runtime-Hunks.

Abhaengigkeit: Gruppe 4. Risiko: Completion vor Persistenz, Offline-Duplikat
und stale Plan; Workout-, Offline- und Post-Workout-Tests sind Pflicht.

### 6. `feat(ui): add body and training experience`

Dateien: Body Composition UI, Training OS, Workouts/Profile, Mobile
Presentation, Product-UI Exports, Account View, Styles und lokalisierte
Produktnamen.

Abhaengigkeit: Gruppen 1-5. Risiko: gemischte Dirty-Dateien; ausschliesslich
hunkweise Aufnahme und Web-/Mobile-Builds.

### 7. `fix(a11y): close body and training accessibility gaps`

Hunks: 48-dp Plan-Icon-Aktionen, 48-dp Exercise-Draft-Loeschen,
Modal-/Reduced-Motion-Vertrag und deren Tests.

Abhaengigkeit: Gruppe 6. Physische TalkBack-Abnahme bleibt vor Release offen.

### 8. `test(training): cover body training isolation and replay`

Dateien: alle Body-/Training-/Post-Workout-Testdateien aus der Whole-File-
Allowlist sowie ausschliesslich die freigegebenen Testhunks in
`mobile/src/api.test.ts`.

Pflicht: 25/25 fokussiert und 200/200 vollstaendig.

### 9. `docs(training): record technical closure`

Dateien: die sieben Dokumente unter `docs/kryvio-wow/` aus der Whole-File-
Allowlist.

Abhaengigkeit: erst nach erneuter Hash-, Status- und Testpruefung.

## Protected und explizit ausgeschlossen

- `package.json`
- `package-lock.json`
- neue Intelligence-V1-Materialisierung ausserhalb vorhandener Servergrenzen
- Community
- Onboarding-Runtime und Onboarding-UI
- Legal und E-Mail
- Billing und Subscription
- allgemeiner Product Polish
- nicht synthetische Evidence
- `.env`-Dateien, Credentials, Logs, UI Dumps, APKs und AABs

## Exakte Exclusion List - 324

- `docs/kryvio-wow/ADAPTIVE_TRAINING_CONTRACT.md`
- `docs/kryvio-wow/BODY_COMPOSITION_AND_ADAPTIVE_TRAINING_RESULTS.md`
- `docs/kryvio-wow/BODY_COMPOSITION_CONTRACT.md`
- `docs/kryvio-wow/evidence/body-training-2026-07-31/body-composition-schema-unavailable-390x844.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/post-workout-proposal.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/talkback-post-workout-isolated.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/talkback-post-workout.png`
- `docs/kryvio-wow/evidence/v54-preview-2026-08-02/training-setup-360-font-150-reduced-motion.png`
- `docs/kryvio-wow/POST_WORKOUT_PHYSICAL_E2E.md`
- `docs/kryvio-wow/POST_WORKOUT_REVIEW_CONTRACT.md`
- `docs/kryvio-wow/TRAINING_ADAPTATION_EVENT_CONTRACT.md`
- `docs/kryvio-wow/TRAINING_ADAPTATION_PREVIEW_GOLDEN_PATH.md`
- `docs/kryvio-wow/TRAINING_SETUP_CONTRACT.md`
- `app/api/community/blocks/route.ts`
- `app/api/community/friendships/[id]/route.ts`
- `app/api/community/friendships/route.ts`
- `app/api/community/profile/route.ts`
- `app/api/community/route.ts`
- `app/api/community/search/route.ts`
- `components/screens/CommunityScreen.tsx`
- `docs/kryvio-wow/COMMUNITY_AND_ONBOARDING_RESULTS.md`
- `docs/kryvio-wow/COMMUNITY_CONTRACT.md`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/10-community-error-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/10-community-error-390.png`
- `lib/communityMigration.test.ts`
- `lib/communityRouteContracts.test.ts`
- `lib/communityServer.test.ts`
- `lib/communityServer.ts`
- `packages/core/src/community.test.ts`
- `packages/core/src/community.ts`
- `packages/product-ui/src/community-copy.ts`
- `packages/product-ui/src/community-ui.test.ts`
- `packages/product-ui/src/community.tsx`
- `scripts/community-onboarding-migration-audit.mjs`
- `scripts/community-onboarding-migration-audit.test.mjs`
- `supabase/migrations/20260730120000_community_foundation.sql`
- `app/api/onboarding/complete/route.ts`
- `app/api/onboarding/draft/route.ts`
- `docs/kryvio-wow/ONBOARDING_CONTRACT.md`
- `docs/kryvio-wow/PERSONAL_PLAN_CONTRACT.md`
- `lib/onboardingRouteContracts.test.ts`
- `lib/onboardingServer.test.ts`
- `lib/onboardingServer.ts`
- `lib/personalOnboardingMigration.test.ts`
- `lib/starterPlan.ts`
- `packages/core/src/onboarding-resume.test.ts`
- `packages/core/src/onboarding-resume.ts`
- `packages/core/src/personal-plan.test.ts`
- `packages/core/src/personal-plan.ts`
- `packages/product-ui/src/calibration.tsx`
- `packages/product-ui/src/onboarding-controls.tsx`
- `packages/product-ui/src/onboarding-copy.ts`
- `packages/product-ui/src/onboarding-ui.test.ts`
- `packages/product-ui/src/personal-plan-review.tsx`
- `supabase/migrations/20260730123000_personal_onboarding_plan.sql`
- `docs/kryvio-legal/APP_PROTECTION.md`
- `docs/kryvio-legal/EMAIL_AND_CONTACT_ARCHITECTURE.md`
- `docs/kryvio-legal/EMAIL_FOUNDATION_RESULTS.md`
- `docs/kryvio-legal/EMAIL_INFRASTRUCTURE_AUDIT.md`
- `docs/kryvio-legal/EMAIL_ROUTING_AND_SENDER_PLAN.md`
- `docs/kryvio-legal/EMAIL_SENDER_INVENTORY.md`
- `docs/kryvio-legal/KRYVIO_OWNER_INPUT_REQUIRED.md`
- `docs/kryvio-legal/LEGAL_DATA_INVENTORY.md`
- `docs/kryvio-legal/LEGAL_REVIEW_CHECKLIST.md`
- `docs/kryvio-legal/OPERATOR_INPUT_REQUIRED.md`
- `docs/kryvio-legal/OPERATOR_STATUS.md`
- `docs/kryvio-legal/PROCESSOR_INVENTORY.md`
- `docs/kryvio-legal/README.md`
- `docs/kryvio-legal/RELEASE_BLOCKERS.md`
- `docs/kryvio-legal/RETENTION_DRAFT.md`
- `docs/kryvio-legal/SUPPORT_COMMUNICATION_TEMPLATES.md`
- `docs/kryvio-wow/EMAIL_INFRASTRUCTURE_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_PRIVACY_EXPORT_OPTIMIZATION_RESULTS.md`
- `docs/kryvio-wow/PRIVACY_EXPORT_CONTRACT.md`
- `lib/emailFoundation.test.ts`
- `lib/legalConfig.test.ts`
- `lib/legalConfig.ts`
- `packages/core/src/contact.test.ts`
- `packages/core/src/contact.ts`
- `packages/core/src/legal.test.ts`
- `packages/core/src/legal.ts`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/07-membership-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/07-membership-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/compare/07-membership-390-comparison.png`
- `packages/product-ui/src/membership-premium-experience.test.ts`
- `docs/kryvio-wow/ACCESSIBILITY.md`
- `docs/kryvio-wow/ACCOUNT_DELETE_CONTRACT.md`
- `docs/kryvio-wow/AUTH_AND_SESSION_CONTRACT.md`
- `docs/kryvio-wow/AUTONOMOUS_PRODUCT_POLISH_RESULTS.md`
- `docs/kryvio-wow/BASELINE_COMMANDS.md`
- `docs/kryvio-wow/BRAND_SYSTEM.md`
- `docs/kryvio-wow/COACH_CONTRACT.md`
- `docs/kryvio-wow/COMBINED_PREVIEW_APPLY_RESULTS.md`
- `docs/kryvio-wow/COMPONENT_SYSTEM.md`
- `docs/kryvio-wow/CUSTOM_AUTH_DOMAIN_PLAN.md`
- `docs/kryvio-wow/DATA_TRUST.md`
- `docs/kryvio-wow/DESIGN_SYSTEM.md`
- `docs/kryvio-wow/DOCUMENTATION_INDEX.md`
- `docs/kryvio-wow/ENERGY_MODEL_CONTRACT.md`
- `docs/kryvio-wow/ENVIRONMENT_ISOLATION.md`
- `docs/kryvio-wow/EVIDENCE_INDEX.md`
- `docs/kryvio-wow/evidence/body-training-2026-07-31/training-schema-unavailable-390x844.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/01-today-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/02-nutrition-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/03-training-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/04-recovery-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/04-recovery-390x844.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/05-coach-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/06-account-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/06b-account-detail-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/08-devices-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/09-supplements-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/11-settings-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/12-quick-add-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/13-today-360.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/14-today-412.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-coach-1280.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-nutrition-1280.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-recovery-1280.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-recovery-1280x900.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-today-1280.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-training-1280.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/01-today-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/02-nutrition-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/03-training-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/04-recovery-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/05-coach-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/06-account-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/08-devices-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/09-supplements-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/11-settings-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/12-quick-add-390.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/13-today-360.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/before/14-today-412.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/compare/04-recovery-390-comparison.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/compare/06-account-390-comparison.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/compare/09-supplements-390-comparison.png`
- `docs/kryvio-wow/evidence/full-design-2026-07-31/compare/11-settings-390-comparison.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/adaptation-history-before-revert.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/font-130-quick-add.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/font-150-keyboard.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/landscape-quick-add.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/offline-review-queued.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/reduced-motion-quick-add.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/revert-confirmation-final.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/revert-confirmation.png`
- `docs/kryvio-wow/evidence/v54-physical-2026-08-02/revert-confirmed-history.png`
- `docs/kryvio-wow/evidence/v54-preview-2026-08-02/training-history-390.png`
- `docs/kryvio-wow/evidence/v54-preview-2026-08-02/training-root-390.png`
- `docs/kryvio-wow/EXERCISE_RESPONSE_PROFILE_CONTRACT.md`
- `docs/kryvio-wow/EXPERIENCE_SYSTEM.md`
- `docs/kryvio-wow/EXTERNAL_BLOCKERS.md`
- `docs/kryvio-wow/FEATURE_DECISION_MATRIX.md`
- `docs/kryvio-wow/FINAL_COMBINED_PREVIEW_APPLY_PREPARATION.md`
- `docs/kryvio-wow/FINAL_DEVICE_SWEEP_RESULTS.md`
- `docs/kryvio-wow/FINAL_INTELLIGENCE_GAP_MATRIX.md`
- `docs/kryvio-wow/FINAL_MASTER_AUDIT_RESULTS.md`
- `docs/kryvio-wow/FLOW_MATRIX.md`
- `docs/kryvio-wow/FULL_APP_DESIGN_POLISH_RESULTS.md`
- `docs/kryvio-wow/GLOBAL_LEARNING_FUTURE_GATE.md`
- `docs/kryvio-wow/GOLDEN_PATH_EXECUTION_PLAN.md`
- `docs/kryvio-wow/GOLDEN_PATH_RESULTS.md`
- `docs/kryvio-wow/GOOGLE_OAUTH_CONTRACT.md`
- `docs/kryvio-wow/GOOGLE_OAUTH_CUSTOM_DOMAIN_REVIEW.md`
- `docs/kryvio-wow/I18N_TERMINOLOGY.md`
- `docs/kryvio-wow/INTELLIGENCE_FEATURE_DICTIONARY.md`
- `docs/kryvio-wow/KRYVIO_BOOTSTRAP_OPTIMIZATION_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_COACH_GROUNDING_CONTRACT.md`
- `docs/kryvio-wow/KRYVIO_DEPENDENCY_SECURITY_REMEDIATION.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_ARCHITECTURE.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_AUDIT.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_COMMIT_PLAN.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_COMMIT_READINESS.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_CONFIRMATION_PREVIEW_E2E.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_CONFIRMATION_SECURITY_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_EVALUATION_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FAILURE_INJECTION_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_COMMIT_READINESS.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_DEVICE_CLOSURE.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_GAP_MATRIX.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_PERFORMANCE_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_SECURITY_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FULL_TALKBACK_ACCEPTANCE.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_OFFLINE_CONFIRMATION_E2E.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_PERFORMANCE_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_PHYSICAL_E2E.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_PREVIEW_E2E.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_PRODUCTIVE_CONFIRMATION_CONTRACT.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_PROVIDER_ADVERSARIAL_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_REBUILD_PARITY_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_RUNTIME_MATERIALIZATION.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_SECURITY_REVIEW.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_TALKBACK_ACCEPTANCE.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_TWO_ACCOUNT_PHYSICAL_E2E.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_V1_COMPLETE_TECHNICAL_CLOSURE.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_V1_FINAL_TECHNICAL_CLOSURE.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_V1_PREVIEW_APPLY_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_KNOWLEDGE_CONTRACT.md`
- `docs/kryvio-wow/KRYVIO_KNOWLEDGE_USER_SCOPE_INDEX_APPLY_RESULTS.md`
- `docs/kryvio-wow/KRYVIO_PREVIEW_AUTH_HARDENING_RESULTS.md`
- `docs/kryvio-wow/LIVE_DATA_AND_REFRESH_CONTRACT.md`
- `docs/kryvio-wow/LOCAL_QA_CONNECTIVITY_AND_RUNTIME_RESULTS.md`
- `docs/kryvio-wow/MASTER_SPEC_STATUS.md`
- `docs/kryvio-wow/MODEL_AND_POLICY_REGISTRY.md`
- `docs/kryvio-wow/MOTION_SYSTEM.md`
- `docs/kryvio-wow/NAVIGATION_CONTRACT.md`
- `docs/kryvio-wow/NIGHT_WORKBLOCK_AUDIT.md`
- `docs/kryvio-wow/NIGHT_WORKBLOCK_RESULTS.md`
- `docs/kryvio-wow/OUTCOME_LEARNING_CONTRACT.md`
- `docs/kryvio-wow/OVERLAY_PHYSICAL_ACCEPTANCE.md`
- `docs/kryvio-wow/OVERLAY_SYSTEM.md`
- `docs/kryvio-wow/PERFORMANCE_SPLIT_RESULTS.md`
- `docs/kryvio-wow/PERSONAL_MEMORY_CONTRACT.md`
- `docs/kryvio-wow/PREMIUM_REFINEMENT.md`
- `docs/kryvio-wow/PREVIEW_GOOGLE_LOGIN_PHYSICAL_E2E.md`
- `docs/kryvio-wow/PREVIEW_GOOGLE_LOGIN_REPAIR.md`
- `docs/kryvio-wow/PROGRESSION_DECISION_POLICY.md`
- `docs/kryvio-wow/RELEASE_BLOCKERS.md`
- `docs/kryvio-wow/RELEASE_SCORECARD.md`
- `docs/kryvio-wow/RELEASE_TRUTH.md`
- `docs/kryvio-wow/RESPONSIVE_DESIGN_CONTRACT.md`
- `docs/kryvio-wow/STATUS.md`
- `docs/kryvio-wow/TEST_EVIDENCE.md`
- `docs/kryvio-wow/TOAST_AND_FEEDBACK_SYSTEM.md`
- `docs/kryvio-wow/V54_PREVIEW_APPLY_RESULTS.md`
- `docs/kryvio-wow/VISUAL_QA.md`
- `mobile/vite.config.ts`
- `next.config.mjs`
- `package-lock.json`
- `package.json`
- `scripts/build-next.test.mjs`
- `scripts/connect-preview-android.mjs`
- `scripts/connectPreviewAndroid.test.ts`
- `scripts/intelligence-v1-confirmation-preview-e2e.mjs`
- `scripts/intelligence-v1-hosted-performance.mjs`
- `scripts/intelligence-v1-preview-catalog.mjs`
- `scripts/intelligence-v1-preview-golden-paths.mjs`
- `scripts/intelligence-v1-preview-guard.mjs`
- `scripts/intelligence-v1-preview-migration.mjs`
- `scripts/intelligence-v1-production-history.mjs`
- `scripts/intelligence-v1-remote-catalog.mjs`
- `scripts/intelligenceV1ConfirmationPreviewE2E.test.ts`
- `scripts/intelligenceV1PreviewGoldenPaths.test.ts`
- `scripts/preview-combined-golden-paths.mjs`
- `scripts/preview-qa-connect-core.mjs`
- `scripts/preview-qa-connect-core.test.mjs`
- `scripts/preview-schema-baseline.mjs`
- `scripts/qa-route-overlay.mjs`
- `scripts/qa-route-overlay.test.mjs`
- `scripts/start-preview-qa.mjs`
- `app/api/ai/coach/route.ts`
- `app/api/recipes/generate/route.ts`
- `app/globals.css`
- `app/layout.tsx`
- `components/auth/AuthFrame.tsx`
- `components/demo/DemoExperience.tsx`
- `components/layout/AppShell.tsx`
- `components/nutrition/PersonalCookbook.tsx`
- `components/overlays/ScannerOverlay.tsx`
- `components/screens/AiScreen.tsx`
- `components/screens/AuthScreen.tsx`
- `components/screens/HomeScreen.tsx`
- `components/screens/PremiumScreen.tsx`
- `lib/ai/contracts.ts`
- `lib/ai/providerOutputSafety.test.ts`
- `lib/ai/providerOutputSafety.ts`
- `lib/ai/server.ts`
- `lib/apiSecurity.test.ts`
- `lib/apiSecurityCore.ts`
- `lib/goldenPathContracts.test.ts`
- `lib/intelligenceDependencyBoundaries.test.ts`
- `lib/intelligenceMaterializationRuntime.contract.test.ts`
- `lib/liveReplan.ts`
- `lib/rateLimit.test.ts`
- `lib/rateLimit.ts`
- `lib/recipeGenerationSafety.test.ts`
- `lib/recoveryServer.test.ts`
- `lib/recoveryServer.ts`
- `mobile/src/accountFocusRestore.test.ts`
- `mobile/src/authTransaction.test.ts`
- `mobile/src/authTransaction.ts`
- `mobile/src/back-navigation.test.ts`
- `mobile/src/back-navigation.ts`
- `mobile/src/bootstrapErrorDetail.test.ts`
- `mobile/src/bootstrapErrorDetail.ts`
- `mobile/src/main.tsx`
- `mobile/src/performanceSplit.test.ts`
- `mobile/src/platform.ts`
- `mobile/src/productRefresh.test.ts`
- `mobile/src/productRefresh.ts`
- `mobile/src/profileTouchTargets.test.ts`
- `mobile/src/qaConnectivity.test.ts`
- `mobile/src/qaConnectivity.ts`
- `mobile/src/vite-env.d.ts`
- `packages/core/src/personalization.test.ts`
- `packages/core/src/personalization.ts`
- `packages/core/src/product-refresh.test.ts`
- `packages/core/src/product-refresh.ts`
- `packages/core/src/supplements.test.ts`
- `packages/core/src/supplements.ts`
- `packages/product-ui/src/account.tsx`
- `packages/product-ui/src/coach-copy.ts`
- `packages/product-ui/src/coach-experience.tsx`
- `packages/product-ui/src/coach-integration.test.ts`
- `packages/product-ui/src/coach-proposal-diff.test.ts`
- `packages/product-ui/src/daily-experience.test.ts`
- `packages/product-ui/src/daily-integration.test.ts`
- `packages/product-ui/src/foundation.test.ts`
- `packages/product-ui/src/foundation.tsx`
- `packages/product-ui/src/overlay-stack.test.ts`
- `packages/product-ui/src/overlay-stack.ts`
- `packages/product-ui/src/overlays.tsx`
- `packages/product-ui/src/premium-refinement.test.ts`
- `packages/product-ui/src/readiness-meter-view.tsx`
- `packages/product-ui/src/state-composition.test.ts`
- `packages/product-ui/src/state-integration.test.ts`
- `packages/product-ui/src/supplements.test.ts`
- `packages/product-ui/src/supplements.tsx`
- `packages/product-ui/src/toast-store.ts`
- `packages/product-ui/src/toast.test.ts`
- `packages/product-ui/src/toast.tsx`
- `packages/product-ui/src/tokens.test.ts`
- `SECURITY.md`
- `.env.example`

## Owner-Staging-Regel

Vor jeder spaeteren Staging-Aktion:

1. Branch, HEAD, Upstream und 0/0 erneut pruefen.
2. Root-Package-Hashes erneut pruefen.
3. Whole-File-Pfade einzeln gegen diese Liste pruefen.
4. Alle 13 gemischten Dateien ausschliesslich interaktiv/hunkweise aufnehmen.
5. Staged Secret-/Privacy-Scan, `git diff --cached --check` und Tests erneut
   ausfuehren.
6. Erst danach einen Owner-Review-Bericht liefern.

Dieser Workblock endet vor diesem Schritt.
