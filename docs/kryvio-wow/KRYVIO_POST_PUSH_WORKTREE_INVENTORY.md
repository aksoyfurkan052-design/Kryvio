# Kryvio Post-Push Worktree Inventory

## Commit closure update (2026-08-12)

The reviewed Body/Training and final Samsung fixes now exist in a clean external
commit chain based on `7a8baa5d949f4dcac33c574f95ad9335f14f13c6`:

- `5778436` - Body composition, training setup, adaptive training,
  adaptation persistence, post-workout/offline behavior and their closed UI
  dependency graph.
- `62844b8` - the exact barcode Back, German `Konto` and Cookbook wrapping
  regressions. The deterministic Body ordering fix is already in `5778436`.

The original dirty owner worktree remains untouched. No required Body/Training
runtime or final device-fix source remains outside this chain. The inventory
below is the frozen pre-commit snapshot and is retained as historical evidence.

Stand: 2026-08-11. Frozen before creation of this workblock documentation.

## Baseline

- Branch: `main`
- HEAD and `origin/main`: `7a8baa5d949f4dcac33c574f95ad9335f14f13c6`
- Ahead/behind: `0 / 0`
- Index: empty
- Tracked modified: **131**
- Untracked: **262**
- Total initial dirty paths: **393**
- Protected root package manifests: unchanged and excluded
- Initial Body/Training candidate: **69 paths** (56 whole-file, 13 hunkwise)
- Initial exclusions: **324 paths**

No path in the frozen set appears in more than one category. Status `M` means tracked modification, `D` means tracked deletion and `??` means untracked.

## Category Summary

| # | Category | Paths |
|---:|---|---:|
| 1 | Body Composition | 9 |
| 2 | Training Core | 2 |
| 3 | Training Server | 14 |
| 4 | Training UI | 4 |
| 5 | Training Adaptation | 4 |
| 6 | Post-Workout / Session Completion | 3 |
| 7 | Product Truth / Bootstrap Body-Training Integration | 4 |
| 8 | Accessibility Body/Training | 0 |
| 9 | Tests Body/Training | 14 |
| 10 | Migrations Body/Training | 1 |
| 11 | QA Tooling Body/Training | 0 |
| 12 | Documentation Body/Training | 13 |
| 13 | Community | 23 |
| 14 | Onboarding | 19 |
| 15 | Legal / Email | 26 |
| 16 | Billing / Subscription | 4 |
| 17 | Product Polish | 0 |
| 18 | General Evidence | 141 |
| 19 | Package / Tooling | 25 |
| 20 | Other / Unrelated | 86 |
| 21 | Generated / Build Output | 0 |
| 22 | Private / Unsafe | 1 |

## Mixed Hunkwise Candidates

These 13 tracked files contain required Body/Training hunks plus unrelated dirty work. They must never be staged whole:

- `app/api/app/bootstrap/route.ts`
- `components/providers/FitCoreProvider.tsx`
- `components/screens/ProfileScreen.tsx`
- `lib/workoutApi.ts`
- `mobile/src/App.tsx`
- `mobile/src/api.test.ts`
- `mobile/src/api.ts`
- `mobile/src/secondary.tsx`
- `mobile/src/styles.css`
- `packages/core/src/index.ts`
- `packages/product-ui/package.json`
- `packages/product-ui/src/index.ts`
- `packages/product-ui/src/tokens.css`

## Exact Frozen Inventory

### 1. Body Composition (9)

Canonical measurements, body-derived values and direct body presentation.

- `??` `app/api/body-composition/[id]/route.ts` - Body/Training candidate, whole-file review
- `??` `app/api/body-composition/route.ts` - Body/Training candidate, whole-file review
- `M` `components/screens/ProfileScreen.tsx` - Body/Training candidate, hunkwise only
- `M` `lib/body.ts` - Body/Training candidate, whole-file review
- `??` `lib/bodyCompositionServer.ts` - Body/Training candidate, whole-file review
- `M` `lib/expenditureServer.ts` - Body/Training candidate, whole-file review
- `M` `mobile/src/secondary.tsx` - Body/Training candidate, hunkwise only
- `??` `packages/core/src/body-composition.ts` - Body/Training candidate, whole-file review
- `??` `packages/product-ui/src/body-composition.tsx` - Body/Training candidate, whole-file review

### 2. Training Core (2)

Shared training profile and deterministic plan-domain code.

- `??` `packages/core/src/training-profile-adapter.ts` - Body/Training candidate, whole-file review
- `??` `packages/core/src/training-profile.ts` - Body/Training candidate, whole-file review

### 3. Training Server (14)

Server adapters, routes and persistence boundaries for training.

- `??` `app/api/training/adaptations/[id]/revert/route.ts` - Body/Training candidate, whole-file review
- `??` `app/api/training/adaptations/route.ts` - Body/Training candidate, whole-file review
- `??` `app/api/training/sessions/start/route.ts` - Body/Training candidate, whole-file review
- `??` `app/api/training/setup/draft/route.ts` - Body/Training candidate, whole-file review
- `??` `app/api/training/setup/preview/route.ts` - Body/Training candidate, whole-file review
- `??` `app/api/training/setup/route.ts` - Body/Training candidate, whole-file review
- `??` `app/api/training/setup/skip/route.ts` - Body/Training candidate, whole-file review
- `??` `lib/bodyTrainingRouteContracts.test.ts` - Body/Training candidate, whole-file review
- `??` `lib/bodyTrainingTruthServer.test.ts` - Body/Training candidate, whole-file review
- `??` `lib/bodyTrainingTruthServer.ts` - Body/Training candidate, whole-file review
- `??` `lib/trainingSetupDraftCache.ts` - Body/Training candidate, whole-file review
- `M` `lib/workoutApi.ts` - Body/Training candidate, hunkwise only
- `M` `mobile/src/api.test.ts` - Body/Training candidate, hunkwise only
- `M` `mobile/src/api.ts` - Body/Training candidate, hunkwise only

### 4. Training UI (4)

Web/mobile training presentation and session interaction.

- `M` `components/screens/WorkoutsScreen.tsx` - Body/Training candidate, whole-file review
- `M` `mobile/src/App.tsx` - Body/Training candidate, hunkwise only
- `M` `mobile/src/styles.css` - Body/Training candidate, hunkwise only
- `??` `packages/product-ui/src/training-os.tsx` - Body/Training candidate, whole-file review

### 5. Training Adaptation (4)

Adaptive proposal, event and client/server adaptation code.

- `??` `lib/adaptiveTrainingServer.ts` - Body/Training candidate, whole-file review
- `??` `lib/trainingAdaptationClient.ts` - Body/Training candidate, whole-file review
- `??` `lib/trainingAdaptationServer.ts` - Body/Training candidate, whole-file review
- `??` `packages/core/src/adaptive-training.ts` - Body/Training candidate, whole-file review

### 6. Post-Workout / Session Completion (3)

Completion, post-workout review and terminal-session behavior.

- `??` `app/api/training/post-workout/resolve/route.ts` - Body/Training candidate, whole-file review
- `??` `app/api/training/post-workout/route.ts` - Body/Training candidate, whole-file review
- `??` `packages/product-ui/src/post-workout-review.tsx` - Body/Training candidate, whole-file review

### 7. Product Truth / Bootstrap Body-Training Integration (4)

Canonical bootstrap and shared body/training truth wiring.

- `M` `app/api/app/bootstrap/route.ts` - Body/Training candidate, hunkwise only
- `M` `components/providers/FitCoreProvider.tsx` - Body/Training candidate, hunkwise only
- `M` `packages/core/src/contracts.ts` - Body/Training candidate, whole-file review
- `M` `packages/core/src/product-truth.ts` - Body/Training candidate, whole-file review

### 8. Accessibility Body/Training (0)

Body/training-specific accessibility artifacts.

- None

### 9. Tests Body/Training (14)

Body/training tests, including source-contract and migration tests.

- `??` `components/screens/workouts-post-workout.test.ts` - Body/Training candidate, whole-file review
- `??` `lib/adaptiveTrainingServer.test.ts` - Body/Training candidate, whole-file review
- `??` `lib/bodyCompositionAdaptiveTrainingMigration.test.ts` - Body/Training candidate, whole-file review
- `??` `lib/bodyCompositionServer.test.ts` - Body/Training candidate, whole-file review
- `??` `lib/trainingAdaptationClient.test.ts` - Body/Training candidate, whole-file review
- `??` `lib/trainingAdaptationServer.test.ts` - Body/Training candidate, whole-file review
- `??` `lib/trainingSetupDraftCache.test.ts` - Body/Training candidate, whole-file review
- `M` `lib/workoutApi.test.ts` - Body/Training candidate, whole-file review
- `??` `mobile/src/trainingSetupDraftStorage.test.ts` - Body/Training candidate, whole-file review
- `M` `mobile/src/workoutInteraction.test.ts` - Body/Training candidate, whole-file review
- `??` `packages/core/src/adaptive-training.test.ts` - Body/Training candidate, whole-file review
- `??` `packages/core/src/body-composition.test.ts` - Body/Training candidate, whole-file review
- `??` `packages/core/src/training-profile.test.ts` - Body/Training candidate, whole-file review
- `??` `packages/product-ui/src/post-workout-review.test.ts` - Body/Training candidate, whole-file review

### 10. Migrations Body/Training (1)

Body/training database migrations.

- `??` `supabase/migrations/20260731120000_body_composition_adaptive_training.sql` - Body/Training candidate, whole-file review

### 11. QA Tooling Body/Training (0)

Body/training-specific QA scripts or tooling.

- None

### 12. Documentation Body/Training (13)

Body/training-specific documentation and closure evidence.

- `??` `docs/kryvio-wow/ADAPTIVE_TRAINING_CONTRACT.md`
- `??` `docs/kryvio-wow/BODY_COMPOSITION_AND_ADAPTIVE_TRAINING_RESULTS.md`
- `??` `docs/kryvio-wow/BODY_COMPOSITION_CONTRACT.md`
- `??` `docs/kryvio-wow/evidence/body-training-2026-07-31/body-composition-schema-unavailable-390x844.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/post-workout-proposal.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/talkback-post-workout-isolated.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/talkback-post-workout.png`
- `??` `docs/kryvio-wow/evidence/v54-preview-2026-08-02/training-setup-360-font-150-reduced-motion.png`
- `??` `docs/kryvio-wow/POST_WORKOUT_PHYSICAL_E2E.md`
- `??` `docs/kryvio-wow/POST_WORKOUT_REVIEW_CONTRACT.md`
- `??` `docs/kryvio-wow/TRAINING_ADAPTATION_EVENT_CONTRACT.md`
- `??` `docs/kryvio-wow/TRAINING_ADAPTATION_PREVIEW_GOLDEN_PATH.md`
- `??` `docs/kryvio-wow/TRAINING_SETUP_CONTRACT.md`

### 13. Community (23)

Community product work excluded from this closure.

- `??` `app/api/community/blocks/route.ts`
- `??` `app/api/community/friendships/[id]/route.ts`
- `??` `app/api/community/friendships/route.ts`
- `??` `app/api/community/profile/route.ts`
- `??` `app/api/community/route.ts`
- `??` `app/api/community/search/route.ts`
- `M` `components/screens/CommunityScreen.tsx`
- `??` `docs/kryvio-wow/COMMUNITY_AND_ONBOARDING_RESULTS.md`
- `??` `docs/kryvio-wow/COMMUNITY_CONTRACT.md`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/10-community-error-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/10-community-error-390.png`
- `??` `lib/communityMigration.test.ts`
- `??` `lib/communityRouteContracts.test.ts`
- `??` `lib/communityServer.test.ts`
- `??` `lib/communityServer.ts`
- `??` `packages/core/src/community.test.ts`
- `??` `packages/core/src/community.ts`
- `??` `packages/product-ui/src/community-copy.ts`
- `??` `packages/product-ui/src/community-ui.test.ts`
- `??` `packages/product-ui/src/community.tsx`
- `??` `scripts/community-onboarding-migration-audit.mjs`
- `??` `scripts/community-onboarding-migration-audit.test.mjs`
- `??` `supabase/migrations/20260730120000_community_foundation.sql`

### 14. Onboarding (19)

Onboarding/personal-plan work excluded except the narrow committed adapter contract.

- `M` `app/api/onboarding/complete/route.ts`
- `??` `app/api/onboarding/draft/route.ts`
- `??` `docs/kryvio-wow/ONBOARDING_CONTRACT.md`
- `??` `docs/kryvio-wow/PERSONAL_PLAN_CONTRACT.md`
- `??` `lib/onboardingRouteContracts.test.ts`
- `M` `lib/onboardingServer.test.ts`
- `M` `lib/onboardingServer.ts`
- `??` `lib/personalOnboardingMigration.test.ts`
- `M` `lib/starterPlan.ts`
- `M` `packages/core/src/onboarding-resume.test.ts`
- `M` `packages/core/src/onboarding-resume.ts`
- `??` `packages/core/src/personal-plan.test.ts`
- `??` `packages/core/src/personal-plan.ts`
- `M` `packages/product-ui/src/calibration.tsx`
- `??` `packages/product-ui/src/onboarding-controls.tsx`
- `??` `packages/product-ui/src/onboarding-copy.ts`
- `??` `packages/product-ui/src/onboarding-ui.test.ts`
- `??` `packages/product-ui/src/personal-plan-review.tsx`
- `??` `supabase/migrations/20260730123000_personal_onboarding_plan.sql`

### 15. Legal / Email (26)

Legal, privacy-contact and email work excluded.

- `M` `docs/kryvio-legal/APP_PROTECTION.md`
- `??` `docs/kryvio-legal/EMAIL_AND_CONTACT_ARCHITECTURE.md`
- `??` `docs/kryvio-legal/EMAIL_FOUNDATION_RESULTS.md`
- `??` `docs/kryvio-legal/EMAIL_INFRASTRUCTURE_AUDIT.md`
- `??` `docs/kryvio-legal/EMAIL_ROUTING_AND_SENDER_PLAN.md`
- `??` `docs/kryvio-legal/EMAIL_SENDER_INVENTORY.md`
- `??` `docs/kryvio-legal/KRYVIO_OWNER_INPUT_REQUIRED.md`
- `M` `docs/kryvio-legal/LEGAL_DATA_INVENTORY.md`
- `M` `docs/kryvio-legal/LEGAL_REVIEW_CHECKLIST.md`
- `M` `docs/kryvio-legal/OPERATOR_INPUT_REQUIRED.md`
- `??` `docs/kryvio-legal/OPERATOR_STATUS.md`
- `M` `docs/kryvio-legal/PROCESSOR_INVENTORY.md`
- `M` `docs/kryvio-legal/README.md`
- `M` `docs/kryvio-legal/RELEASE_BLOCKERS.md`
- `??` `docs/kryvio-legal/RETENTION_DRAFT.md`
- `??` `docs/kryvio-legal/SUPPORT_COMMUNICATION_TEMPLATES.md`
- `??` `docs/kryvio-wow/EMAIL_INFRASTRUCTURE_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_PRIVACY_EXPORT_OPTIMIZATION_RESULTS.md`
- `??` `docs/kryvio-wow/PRIVACY_EXPORT_CONTRACT.md`
- `??` `lib/emailFoundation.test.ts`
- `M` `lib/legalConfig.test.ts`
- `M` `lib/legalConfig.ts`
- `??` `packages/core/src/contact.test.ts`
- `??` `packages/core/src/contact.ts`
- `M` `packages/core/src/legal.test.ts`
- `M` `packages/core/src/legal.ts`

### 16. Billing / Subscription (4)

Billing, membership and subscription work excluded.

- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/07-membership-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/07-membership-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/compare/07-membership-390-comparison.png`
- `M` `packages/product-ui/src/membership-premium-experience.test.ts`

### 17. Product Polish (0)

General visual/product polish outside Body/Training closure.

- None

### 18. General Evidence (141)

General release evidence not required for this closure.

- `M` `docs/kryvio-wow/ACCESSIBILITY.md`
- `??` `docs/kryvio-wow/ACCOUNT_DELETE_CONTRACT.md`
- `??` `docs/kryvio-wow/AUTH_AND_SESSION_CONTRACT.md`
- `??` `docs/kryvio-wow/AUTONOMOUS_PRODUCT_POLISH_RESULTS.md`
- `M` `docs/kryvio-wow/BASELINE_COMMANDS.md`
- `M` `docs/kryvio-wow/BRAND_SYSTEM.md`
- `M` `docs/kryvio-wow/COACH_CONTRACT.md`
- `??` `docs/kryvio-wow/COMBINED_PREVIEW_APPLY_RESULTS.md`
- `??` `docs/kryvio-wow/COMPONENT_SYSTEM.md`
- `??` `docs/kryvio-wow/CUSTOM_AUTH_DOMAIN_PLAN.md`
- `M` `docs/kryvio-wow/DATA_TRUST.md`
- `M` `docs/kryvio-wow/DESIGN_SYSTEM.md`
- `M` `docs/kryvio-wow/DOCUMENTATION_INDEX.md`
- `??` `docs/kryvio-wow/ENERGY_MODEL_CONTRACT.md`
- `??` `docs/kryvio-wow/ENVIRONMENT_ISOLATION.md`
- `M` `docs/kryvio-wow/EVIDENCE_INDEX.md`
- `??` `docs/kryvio-wow/evidence/body-training-2026-07-31/training-schema-unavailable-390x844.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/01-today-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/02-nutrition-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/03-training-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/04-recovery-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/04-recovery-390x844.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/05-coach-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/06-account-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/06b-account-detail-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/08-devices-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/09-supplements-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/11-settings-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/12-quick-add-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/13-today-360.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/14-today-412.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-coach-1280.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-nutrition-1280.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-recovery-1280.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-recovery-1280x900.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-today-1280.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/after/desktop-training-1280.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/01-today-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/02-nutrition-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/03-training-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/04-recovery-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/05-coach-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/06-account-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/08-devices-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/09-supplements-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/11-settings-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/12-quick-add-390.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/13-today-360.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/before/14-today-412.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/compare/04-recovery-390-comparison.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/compare/06-account-390-comparison.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/compare/09-supplements-390-comparison.png`
- `??` `docs/kryvio-wow/evidence/full-design-2026-07-31/compare/11-settings-390-comparison.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/adaptation-history-before-revert.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/font-130-quick-add.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/font-150-keyboard.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/landscape-quick-add.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/offline-review-queued.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/reduced-motion-quick-add.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/revert-confirmation-final.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/revert-confirmation.png`
- `??` `docs/kryvio-wow/evidence/v54-physical-2026-08-02/revert-confirmed-history.png`
- `??` `docs/kryvio-wow/evidence/v54-preview-2026-08-02/training-history-390.png`
- `??` `docs/kryvio-wow/evidence/v54-preview-2026-08-02/training-root-390.png`
- `??` `docs/kryvio-wow/EXERCISE_RESPONSE_PROFILE_CONTRACT.md`
- `M` `docs/kryvio-wow/EXPERIENCE_SYSTEM.md`
- `M` `docs/kryvio-wow/EXTERNAL_BLOCKERS.md`
- `M` `docs/kryvio-wow/FEATURE_DECISION_MATRIX.md`
- `??` `docs/kryvio-wow/FINAL_COMBINED_PREVIEW_APPLY_PREPARATION.md`
- `??` `docs/kryvio-wow/FINAL_DEVICE_SWEEP_RESULTS.md`
- `??` `docs/kryvio-wow/FINAL_INTELLIGENCE_GAP_MATRIX.md`
- `??` `docs/kryvio-wow/FINAL_MASTER_AUDIT_RESULTS.md`
- `M` `docs/kryvio-wow/FLOW_MATRIX.md`
- `??` `docs/kryvio-wow/FULL_APP_DESIGN_POLISH_RESULTS.md`
- `??` `docs/kryvio-wow/GLOBAL_LEARNING_FUTURE_GATE.md`
- `M` `docs/kryvio-wow/GOLDEN_PATH_EXECUTION_PLAN.md`
- `M` `docs/kryvio-wow/GOLDEN_PATH_RESULTS.md`
- `??` `docs/kryvio-wow/GOOGLE_OAUTH_CONTRACT.md`
- `??` `docs/kryvio-wow/GOOGLE_OAUTH_CUSTOM_DOMAIN_REVIEW.md`
- `M` `docs/kryvio-wow/I18N_TERMINOLOGY.md`
- `??` `docs/kryvio-wow/INTELLIGENCE_FEATURE_DICTIONARY.md`
- `??` `docs/kryvio-wow/KRYVIO_BOOTSTRAP_OPTIMIZATION_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_COACH_GROUNDING_CONTRACT.md`
- `D` `docs/kryvio-wow/KRYVIO_DEPENDENCY_SECURITY_REMEDIATION.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_ARCHITECTURE.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_AUDIT.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_COMMIT_PLAN.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_COMMIT_READINESS.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_CONFIRMATION_PREVIEW_E2E.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_CONFIRMATION_SECURITY_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_EVALUATION_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FAILURE_INJECTION_RESULTS.md`
- `M` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_COMMIT_READINESS.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_DEVICE_CLOSURE.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_GAP_MATRIX.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_PERFORMANCE_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_SECURITY_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FULL_TALKBACK_ACCEPTANCE.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_OFFLINE_CONFIRMATION_E2E.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_PERFORMANCE_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_PHYSICAL_E2E.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_PREVIEW_E2E.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_PRODUCTIVE_CONFIRMATION_CONTRACT.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_PROVIDER_ADVERSARIAL_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_REBUILD_PARITY_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_RUNTIME_MATERIALIZATION.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_SECURITY_REVIEW.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_TALKBACK_ACCEPTANCE.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_TWO_ACCOUNT_PHYSICAL_E2E.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_V1_COMPLETE_TECHNICAL_CLOSURE.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_V1_FINAL_TECHNICAL_CLOSURE.md`
- `??` `docs/kryvio-wow/KRYVIO_INTELLIGENCE_V1_PREVIEW_APPLY_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_KNOWLEDGE_CONTRACT.md`
- `??` `docs/kryvio-wow/KRYVIO_KNOWLEDGE_USER_SCOPE_INDEX_APPLY_RESULTS.md`
- `??` `docs/kryvio-wow/KRYVIO_PREVIEW_AUTH_HARDENING_RESULTS.md`
- `??` `docs/kryvio-wow/LIVE_DATA_AND_REFRESH_CONTRACT.md`
- `??` `docs/kryvio-wow/LOCAL_QA_CONNECTIVITY_AND_RUNTIME_RESULTS.md`
- `M` `docs/kryvio-wow/MASTER_SPEC_STATUS.md`
- `??` `docs/kryvio-wow/MODEL_AND_POLICY_REGISTRY.md`
- `M` `docs/kryvio-wow/MOTION_SYSTEM.md`
- `M` `docs/kryvio-wow/NAVIGATION_CONTRACT.md`
- `??` `docs/kryvio-wow/NIGHT_WORKBLOCK_AUDIT.md`
- `??` `docs/kryvio-wow/NIGHT_WORKBLOCK_RESULTS.md`
- `??` `docs/kryvio-wow/OUTCOME_LEARNING_CONTRACT.md`
- `??` `docs/kryvio-wow/OVERLAY_PHYSICAL_ACCEPTANCE.md`
- `??` `docs/kryvio-wow/OVERLAY_SYSTEM.md`
- `??` `docs/kryvio-wow/PERFORMANCE_SPLIT_RESULTS.md`
- `??` `docs/kryvio-wow/PERSONAL_MEMORY_CONTRACT.md`
- `M` `docs/kryvio-wow/PREMIUM_REFINEMENT.md`
- `??` `docs/kryvio-wow/PREVIEW_GOOGLE_LOGIN_PHYSICAL_E2E.md`
- `??` `docs/kryvio-wow/PREVIEW_GOOGLE_LOGIN_REPAIR.md`
- `??` `docs/kryvio-wow/PROGRESSION_DECISION_POLICY.md`
- `M` `docs/kryvio-wow/RELEASE_BLOCKERS.md`
- `M` `docs/kryvio-wow/RELEASE_SCORECARD.md`
- `M` `docs/kryvio-wow/RELEASE_TRUTH.md`
- `??` `docs/kryvio-wow/RESPONSIVE_DESIGN_CONTRACT.md`
- `M` `docs/kryvio-wow/STATUS.md`
- `M` `docs/kryvio-wow/TEST_EVIDENCE.md`
- `??` `docs/kryvio-wow/TOAST_AND_FEEDBACK_SYSTEM.md`
- `??` `docs/kryvio-wow/V54_PREVIEW_APPLY_RESULTS.md`
- `M` `docs/kryvio-wow/VISUAL_QA.md`

### 19. Package / Tooling (25)

Package manifests, locks and general build/tooling changes.

- `M` `mobile/vite.config.ts`
- `M` `next.config.mjs`
- `M` `package-lock.json`
- `M` `package.json`
- `M` `packages/product-ui/package.json` - Body/Training candidate, hunkwise only
- `M` `scripts/build-next.test.mjs`
- `??` `scripts/connect-preview-android.mjs`
- `??` `scripts/connectPreviewAndroid.test.ts`
- `??` `scripts/intelligence-v1-confirmation-preview-e2e.mjs`
- `??` `scripts/intelligence-v1-hosted-performance.mjs`
- `??` `scripts/intelligence-v1-preview-catalog.mjs`
- `??` `scripts/intelligence-v1-preview-golden-paths.mjs`
- `??` `scripts/intelligence-v1-preview-guard.mjs`
- `??` `scripts/intelligence-v1-preview-migration.mjs`
- `??` `scripts/intelligence-v1-production-history.mjs`
- `??` `scripts/intelligence-v1-remote-catalog.mjs`
- `??` `scripts/intelligenceV1ConfirmationPreviewE2E.test.ts`
- `??` `scripts/intelligenceV1PreviewGoldenPaths.test.ts`
- `??` `scripts/preview-combined-golden-paths.mjs`
- `??` `scripts/preview-qa-connect-core.mjs`
- `??` `scripts/preview-qa-connect-core.test.mjs`
- `M` `scripts/preview-schema-baseline.mjs`
- `M` `scripts/qa-route-overlay.mjs`
- `M` `scripts/qa-route-overlay.test.mjs`
- `M` `scripts/start-preview-qa.mjs`

### 20. Other / Unrelated (86)

All remaining unrelated product/source changes.

- `M` `app/api/ai/coach/route.ts`
- `M` `app/api/recipes/generate/route.ts`
- `M` `app/globals.css`
- `M` `app/layout.tsx`
- `M` `components/auth/AuthFrame.tsx`
- `M` `components/demo/DemoExperience.tsx`
- `M` `components/layout/AppShell.tsx`
- `M` `components/nutrition/PersonalCookbook.tsx`
- `M` `components/overlays/ScannerOverlay.tsx`
- `M` `components/screens/AiScreen.tsx`
- `M` `components/screens/AuthScreen.tsx`
- `M` `components/screens/HomeScreen.tsx`
- `M` `components/screens/PremiumScreen.tsx`
- `M` `lib/ai/contracts.ts`
- `??` `lib/ai/providerOutputSafety.test.ts`
- `??` `lib/ai/providerOutputSafety.ts`
- `M` `lib/ai/server.ts`
- `M` `lib/apiSecurity.test.ts`
- `M` `lib/apiSecurityCore.ts`
- `M` `lib/goldenPathContracts.test.ts`
- `??` `lib/intelligenceDependencyBoundaries.test.ts`
- `??` `lib/intelligenceMaterializationRuntime.contract.test.ts`
- `M` `lib/liveReplan.ts`
- `??` `lib/rateLimit.test.ts`
- `M` `lib/rateLimit.ts`
- `??` `lib/recipeGenerationSafety.test.ts`
- `??` `lib/recoveryServer.test.ts`
- `M` `lib/recoveryServer.ts`
- `M` `mobile/src/accountCleanup.test.ts` - Body/Training candidate, whole-file review
- `M` `mobile/src/accountCleanup.ts` - Body/Training candidate, whole-file review
- `??` `mobile/src/accountFocusRestore.test.ts`
- `??` `mobile/src/authTransaction.test.ts`
- `??` `mobile/src/authTransaction.ts`
- `M` `mobile/src/back-navigation.test.ts`
- `M` `mobile/src/back-navigation.ts`
- `??` `mobile/src/bootstrapErrorDetail.test.ts`
- `??` `mobile/src/bootstrapErrorDetail.ts`
- `M` `mobile/src/main.tsx`
- `M` `mobile/src/offline.ts` - Body/Training candidate, whole-file review
- `??` `mobile/src/performanceSplit.test.ts`
- `M` `mobile/src/platform.ts`
- `??` `mobile/src/productRefresh.test.ts`
- `??` `mobile/src/productRefresh.ts`
- `??` `mobile/src/profileTouchTargets.test.ts`
- `??` `mobile/src/qaConnectivity.test.ts`
- `??` `mobile/src/qaConnectivity.ts`
- `??` `mobile/src/trainingSetupDraftStorage.ts` - Body/Training candidate, whole-file review
- `M` `mobile/src/vite-env.d.ts`
- `M` `packages/core/src/format.ts` - Body/Training candidate, whole-file review
- `M` `packages/core/src/index.ts` - Body/Training candidate, hunkwise only
- `M` `packages/core/src/offline-queue.test.ts` - Body/Training candidate, whole-file review
- `M` `packages/core/src/offline-queue.ts` - Body/Training candidate, whole-file review
- `M` `packages/core/src/personalization.test.ts`
- `M` `packages/core/src/personalization.ts`
- `??` `packages/core/src/product-refresh.test.ts`
- `??` `packages/core/src/product-refresh.ts`
- `M` `packages/core/src/product.ts` - Body/Training candidate, whole-file review
- `M` `packages/core/src/supplements.test.ts`
- `M` `packages/core/src/supplements.ts`
- `M` `packages/product-ui/src/account-view.ts` - Body/Training candidate, whole-file review
- `M` `packages/product-ui/src/account.tsx`
- `??` `packages/product-ui/src/body-training-ui.test.ts` - Body/Training candidate, whole-file review
- `M` `packages/product-ui/src/coach-copy.ts`
- `M` `packages/product-ui/src/coach-experience.tsx`
- `M` `packages/product-ui/src/coach-integration.test.ts`
- `M` `packages/product-ui/src/coach-proposal-diff.test.ts`
- `M` `packages/product-ui/src/daily-experience.test.ts`
- `M` `packages/product-ui/src/daily-integration.test.ts`
- `M` `packages/product-ui/src/foundation.test.ts`
- `M` `packages/product-ui/src/foundation.tsx`
- `M` `packages/product-ui/src/index.ts` - Body/Training candidate, hunkwise only
- `??` `packages/product-ui/src/overlay-stack.test.ts`
- `??` `packages/product-ui/src/overlay-stack.ts`
- `M` `packages/product-ui/src/overlays.tsx`
- `M` `packages/product-ui/src/premium-refinement.test.ts`
- `M` `packages/product-ui/src/readiness-meter-view.tsx`
- `M` `packages/product-ui/src/state-composition.test.ts`
- `M` `packages/product-ui/src/state-integration.test.ts`
- `??` `packages/product-ui/src/supplements.test.ts`
- `M` `packages/product-ui/src/supplements.tsx`
- `??` `packages/product-ui/src/toast-store.ts`
- `??` `packages/product-ui/src/toast.test.ts`
- `??` `packages/product-ui/src/toast.tsx`
- `M` `packages/product-ui/src/tokens.css` - Body/Training candidate, hunkwise only
- `M` `packages/product-ui/src/tokens.test.ts`
- `??` `SECURITY.md`

### 21. Generated / Build Output (0)

Generated build output; never commit from this inventory.

- None

### 22. Private / Unsafe (1)

Secrets, local environments or private artifacts; never commit.

- `M` `.env.example`

## Integrity Checks

- Unique frozen paths: **393 / 393**
- Categorized paths: **393 / 393**
- Candidate paths found in frozen inventory: **69 / 69**
- No staging, commit, push, deployment, remote migration, account deletion or Production mutation was performed.
