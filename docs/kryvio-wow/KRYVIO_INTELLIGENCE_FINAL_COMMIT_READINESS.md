# Kryvio Intelligence V1 - Final Commit Readiness

## Dependency security closure - 2026-08-11

**Verdict: DEPENDENCY SECURITY COMMIT PASS - LOCAL CHAIN READY FOR FINAL
OWNER PUSH REVIEW.**

The package-only security commit
`08c9e2f2746f78955f9ada1613fc3b14e6fd56b6` is appended directly to the
previous 17-commit chain. The previous commits remain unchanged and the chain
is linear with no merge commit.

| Gate | Current result |
| --- | --- |
| Full / Production dependency audit | PASS - 0 / 0 findings |
| `npm ls --all` | PASS - no invalid or extraneous packages |
| Lockfile reproducibility | PASS - byte-identical SHA-256 `2BCED2D9...E77C0` |
| Focused / full tests | PASS - 18 / 953 tests |
| Root / Mobile TypeScript | PASS / PASS |
| ESLint quiet | PASS |
| Next Production / Preview and graphs | PASS / PASS |
| Mobile and Capacitor Production / QA | PASS / PASS |
| Android Release / Debug | PASS / PASS |
| Secret, privacy, bundle, and APK scans | PASS |
| Production / deployment / push | UNCHANGED / NONE / NOT PERFORMED |

The Dirty Worktree package files were intentionally left byte-for-byte
unchanged. Their remaining local deltas must not be staged without a separate
review because they may replace the verified package graph.

Canonical dependency evidence:
[KRYVIO_DEPENDENCY_SECURITY_REMEDIATION.md](./KRYVIO_DEPENDENCY_SECURITY_REMEDIATION.md).

The earlier failing-audit section below is historical and superseded by this
closure.

## Authoritative local commit-chain status - 2026-08-10

**Verdict: NOT READY - CLEAN-CHAIN DEPENDENCY AUDIT FAILED.**

The runtime, route, and offline source closure is complete and locally
committed. This document is intentionally conservative: green compilation and
tests do not override a failing audit of the exact clean committed package
graph.

### Current chain

- Baseline HEAD: `69879ad8a7455aeb49f7be1a1860766f8a4e1dd6`.
- Source closure HEAD: `557add4f4df4b2e0f7b2584462ed6560cc0e20e7`.
- Existing nine Intelligence commits: preserved, no rewrite.
- Appended source commits:
  - `aec618c` `refactor(environment): centralize fail-closed runtime resolution`;
  - `9e0e8c9` `feat(intelligence): wire protected runtime and productive routes`;
  - `557add4` `fix(offline): connect intelligence confirmation replay`.
- The documentation commit hash is reported by Git after this document is
  committed; embedding its own hash here would be self-referential.

### Readiness matrix

| Area | Result |
|---|---|
| Neutral environment resolver | PASS |
| Usage-policy compatibility-only hunk | PASS |
| Production / unknown fail-closed | PASS |
| Explicit non-Production feature flag | PASS |
| Intelligence SCCs | PASS - 0 |
| Productive routes committed | PASS - 6 |
| Authentication / authorization / strict schema | PASS |
| Replay / conflict / concurrency | PASS |
| Offline account/environment/project binding | PASS |
| Payload integrity / bounded retry / exact-once reconnect | PASS |
| Full clean-chain tests | PASS - 185 files, 953 tests |
| Focused runtime/route/offline tests | PASS - 13 files, 90 tests |
| Focused security/privacy/isolation tests | PASS - 9 files, 30 tests |
| Root and Mobile TypeScript | PASS |
| ESLint quiet | PASS |
| Next Production / Preview | PASS / PASS |
| Production / Preview graph | PASS / PASS - 13 manifests each |
| Mobile Production / QA | PASS / PASS |
| Capacitor Production / QA | PASS / PASS |
| Android Release / Debug | PASS / PASS |
| Secret / privacy scan | PASS |
| Dependency audit | FAIL - 16 total, 6 Production |

The dependency findings are inherited from unchanged committed package files.
Production findings currently traverse `dompurify`, `mermaid`, `nanoid`,
`next`, `postcss`, and `sharp`. Resolving them requires a separately approved
package update; this workblock must not stage or edit either package manifest.

### Remaining worktree and boundaries

- Required Intelligence runtime source outside the chain: none.
- Required productive Intelligence route outside the chain: none.
- Required Intelligence confirmation/offline source outside the chain: none.
- Remaining Intelligence-named files are historical/optional documentation,
  QA tooling/evidence, or deferred broad materialization/provider work.
- Remaining queue changes are Training Adaptation additions, not dependencies
  of the committed confirmation replay.
- Body UI and package manifests remain excluded.
- Unrelated owner changes remain untouched in the dirty worktree; the index is
  kept clean outside the exact documentation commit.

### Immutable guards

- Migration SHA-256 1:
  `18D3F2FA5A61F268F1042EBD891409CB663007FD32146FE08116D97FCB36F448`.
- Migration SHA-256 2:
  `D64FD2B5532D376F12F29021039C4BF59FBFDE9C8B6DF7D84C6BF21D8AA6E006`.
- Production unchanged: PASS.
- Remote migration: NONE.
- Deployment: NONE.
- Push: NOT PERFORMED.

The exact next owner decision is whether to authorize a package-only security
remediation and repeat the complete clean-chain regression. Until that happens,
the local commits must not be represented as ready for owner push review.

## Historical readiness records

## Current owner gate - 2026-08-10

**Verdict: DEPENDENCY GRAPH NARROWING PASS - READY FOR OWNER COMMIT
APPROVAL.**

The owner-approved Option B refactor is complete. The earlier statement below
that only G and K are closed is historical and superseded by
`KRYVIO_INTELLIGENCE_DEPENDENCY_NARROWING_RESULTS.md`.

Current verified facts:

- Branch `main`; HEAD
  `2c5d53f353eecd0b4bca0b78fb46b9f4fd0a9413`; ahead/behind 4/0.
- Index empty; no commit, push, deployment, migration application, or
  Production mutation.
- Previous target SCC eliminated; 0 SCCs in the narrowed target graph.
- One unrelated pre-existing complete-Core SCC remains:
  `contracts <-> entitlements`.
- Groups A-K are closed at their documented ordered positions.
- 48/48 focused files and 325/325 focused tests pass.
- 230/230 complete test files and 1264/1264 tests pass.
- Root/mobile TypeScript, ESLint, Next Production/Preview, Production/Preview
  graph verification, Mobile Production/QA, Capacitor Production/QA, and
  Android Release/Debug pass.
- Migration hashes remain
  `18D3F2FA5A61F268F1042EBD891409CB663007FD32146FE08116D97FCB36F448`
  and
  `D64FD2B5532D376F12F29021039C4BF59FBFDE9C8B6DF7D84C6BF21D8AA6E006`.
- Personalization is approved for whole-file review. The Body UI pair remains
  unchanged and excluded.
- Updated review envelope: 125 whole-file, 25 hunkwise-only, 320 exclusions,
  470 dirty paths total after the new result report.

This is commit-readiness evidence only. Staging and committing still require a
new explicit owner instruction.

## Historical readiness record - 2026-08-09

Stand: 2026-08-09

Final review verdict: **READY FOR OWNER COMMIT APPROVAL — OPTIONAL
FIXTURE-BACKED TALKBACK EVIDENCE REMAINS**.

This document records a read-only owner review. It does not authorize staging,
committing, pushing, deployment, migration, Production mutation, account
deletion, or store/billing activity.

## Dependency-closure status

The dependency-closure owner review completed on 2026-08-09. The existing
103 whole-file paths, 27 hunkwise-only paths, and 322 exclusions below remain
unchanged and are not transitively closed for all 11 proposed groups. Only
Privacy (`G`) and documentation (`K`) are independently closed. The recommended
next owner decision is safe import/contract narrowing; see
`KRYVIO_INTELLIGENCE_DEPENDENCY_CLOSURE_REVIEW.md`. No staging or commit is
authorized by this status note. The earlier readiness verdict retained below is
historical and is superseded for any staging decision by this closure result.

## Git baseline

- Branch: `main`
- HEAD: `2c5d53f353eecd0b4bca0b78fb46b9f4fd0a9413`
- Upstream: `origin/main`
- Ahead / behind: 4 / 0
- Tracked modified files: 136
- Untracked files with `-uall`: 316
- Staged files: 0
- Total changed files with `-uall`: 452
- Default status paths: 379 (136 tracked, 243 collapsed untracked paths)
- Stashes: 0

The index was empty before and after this review. HEAD did not change.

## Four-file review scope

The accessibility delta was reconstructed against the exact pre-fix files in
the external `20260808T172227Z` closure backup. No repository file was used as
an assumed baseline because all four reviewed files are currently untracked.

| File | Baseline SHA-256 | Current SHA-256 | Delta |
|---|---|---|---:|
| `packages/product-ui/src/personalization-intelligence.tsx` | `992CCC32C07B6AB2E5D5EB7B6DD791BEB9675D819E5C70D6A1D84627F5D52808` | `533B2768A700398EF0373BC60A626C1220F95AACBF3D052DAB551B6530D563CA` | +47 / -4 |
| `packages/product-ui/src/personalization-intelligence.test.ts` | `877BE44CB3A9097C985D4DF97221FE319EFFD3D2C2833712C5BA80135D6235FC` | `0CA3CD8B11BA61D6D171D205ACE2FC497056AB8D3F286BA1B4C955AD0C7BDC2C` | +18 / -0 |
| `packages/product-ui/src/body-composition.tsx` | `090887B8D6988674665C6A1C47182A48E4062BDE44BBB7246B6F4FA9DD13DB51` | `17EC1EBF08584DE8A92C99037A1510AA0909DB856A4C797BB61D302348DA78C4` | +4 / -4 |
| `packages/product-ui/src/body-training-ui.test.ts` | `94D809FAAB2443AC98CF74E4591FC5DEF23445AA6F4B14B9CBC3DEA86C9B2B09` | `23E4B0FDB5A4DABA0207FD689A74AE2818FF2C95DF3C08882608787E6B27E299` | +2 / -0 |

No source file changed during this owner review.

## Accessibility hunk matrix

`Shared/pre-existing` identifies a shared component contract used by the hunk;
it does not make the complete file safe to stage.

| File | Hunk | Purpose | Accessibility relevance | Product logic | Shared/pre-existing | Allowlist | Reason | Required verification |
|---|---|---|---|---|---|---|---|---|
| `personalization-intelligence.tsx` | PI-1 | Import `DestructiveButton` | Distinguishes destructive confirmation | No | Shared foundation | Yes | Presentation primitive only | Focused component and foundation tests |
| `personalization-intelligence.tsx` | PI-2 | Resolve editing/forgetting item for modal presentation | Connects the mounted opener to one dialog | No | Existing memory state | Yes | Read-only lookup; no mutation or selection rule change | Personalization tests |
| `personalization-intelligence.tsx` | PI-3 | Keep Correct and Forget openers mounted | Enables deterministic focus restore and removes inline confirmation controls | No | Existing opener state | Yes | No hidden duplicate or second tab stop | Personalization and overlay tests |
| `personalization-intelligence.tsx` | PI-4a | Keep Reset opener mounted | Enables focus return to the actual opener | No | Existing reset state | Yes | Removes only the inline alert lifecycle | Personalization and overlay tests |
| `personalization-intelligence.tsx` | PI-4b | Correction `AppModal` | Dialog semantics, label, description, close, trap and restore | No | Shared `AppModal` | Yes | Existing `onCorrect` runs only from Save | Personalization and overlay tests |
| `personalization-intelligence.tsx` | PI-4c | Forget destructive `AppModal` | Explicit Cancel/Forget confirmation | No | Shared `AppModal` and destructive button | Yes | Opening/closing does not call `onForget`; confirm calls the existing callback once | Personalization and overlay tests |
| `personalization-intelligence.tsx` | PI-4d | Reset destructive `AppModal` | Explicit consequence copy and Cancel/Confirm actions | No | Shared `AppModal` and destructive button | Yes | Existing `onReset` runs only from Confirm; no account-delete path | Personalization and overlay tests |
| `personalization-intelligence.test.ts` | PIT-1 | Reset modal source contract | Guards destructive modal and persistent trigger | No | Existing source-contract style | Yes | Focused regression; semantic runtime behavior is covered by shared overlay tests and device evidence | Focused test suite |
| `personalization-intelligence.test.ts` | PIT-2 | Correction/Forget source contract | Guards modal classes/open predicates and mounted openers | No | Existing source-contract style | Yes | No formatting-only assertion was added | Focused test suite |
| `body-composition.tsx` | BC-1 | Add DE/EN/TR Close copy | Gives icon Close a distinct accessible name | No | Existing local copy map | Yes | User content and body values are untouched | Body UI and i18n contract tests |
| `body-composition.tsx` | BC-2 | Use `c.close` for modal close icon | Separates Close from footer Cancel | No | Shared `AppModal` | Yes | Both paths only close the existing editor | Body UI and overlay tests |
| `body-training-ui.test.ts` | BCT-1 | Assert Close/Cancel distinction | Prevents accessible-name regression | No | Existing source-contract style | Yes | Covers the exact presentation delta | Focused test suite |

All delta hunks are allowlisted. Every baseline line outside these hunks is
excluded from the accessibility commit group. The four files must therefore
be staged hunkwise; none is whole-file allowlisted by this review.

## Contract review

### Personalization correction

- Correction opens the shared `AppModal`, whose runtime contract supplies
  `role="dialog"`, `aria-modal="true"`, labelled title/description, top-layer
  focus trap, background `inert` plus `aria-hidden`, Escape handling, unmount on
  close, scroll lock, and focus restoration.
- `CorrectionEditor` retains explicit input labels and distinct Save/Cancel
  controls.
- Opening, backdrop close, Escape, icon Close, and Cancel do not mutate data.
  Only Save calls the existing `onCorrect` callback.

### Forget and reset

- Forget and Reset use destructive modals with visually and semantically
  distinct secondary Cancel and destructive confirm controls.
- Forget does not call `onForget` before explicit confirmation.
- Reset copy distinguishes inferred patterns/exercise profiles that are reset
  from explicitly supplied facts that remain. It does not invoke account
  deletion or alter the existing reset API contract.
- The original Forget and Reset opening controls remain mounted behind the
  inert dialog layer, so focus can return to the real trigger. No duplicate
  hidden button or additional tab stop was introduced.

### Body composition

- Modal icon action: DE `Schließen`, EN `Close`, TR `Kapat`.
- Footer action: DE `Abbrechen`, EN `Cancel`, TR `İptal`.
- Both close the same editor through `setEditing(false)` and neither saves or
  mutates a body-composition value.
- Android Back, focus restore, large-text behavior, reduced motion, and the
  shared modal lifecycle remain inherited from `AppModal`.

### Logic boundary

The exact four-file delta contains no change to Product Truth, the Intelligence
Decision Engine, recommendation mapping, confidence, progression, outcome
learning, Personal Memory domain rules, account/environment scope, API or
database contracts, RLS, migrations, entitlements, billing/subscriptions,
calories/macros, body-composition calculation, Energy Model, Health logic, or
analytics payloads.

## Test review and verification

The two added tests follow the repository's existing source-contract style.
They are not standalone DOM render tests. A new semantic renderer would require
adding a DOM harness not currently installed in this package and would be
disproportionate for this review-only delta. Runtime semantics are instead
covered by the existing shared overlay/focus tests and the physical TalkBack
evidence. Fixture-backed checks for currently inactive states remain optional,
not claimed as completed physical evidence.

| Check | Result | Detail |
|---|---|---|
| Focused tests | PASS | 3 files / 20 tests; 17.4 s |
| Typecheck | PASS | `npm.cmd run typecheck`; 20.1 s |
| ESLint quiet | PASS | `npm.cmd run lint -- --quiet`; 45.9 s |
| Diff check | PASS | `git diff --check`; exit 0, only repository line-ending warnings |
| Four-file secret scan | PASS | 4 files; no email, local user path, complete project ref, JWT, private key, provider secret, UUID/account ID |
| Four-file privacy scan | PASS | No private account, health value, meal, image, token, log, or user-generated content |
| Last complete regression | PASS | 224/224 test files; 1,250/1,250 tests |
| Last dependency audit | PASS | 0 findings |
| Last target builds | PASS | Next Production/Preview, Mobile Production/QA, Capacitor Production/QA, Android release/debug |

No source changed in this review, so the complete regression, target builds,
APK creation, and physical device matrix were intentionally not repeated.
Their tested artifact identity remains unchanged.

## Physical evidence match

The source delta matches only the canonical reports listed below:

- `KRYVIO_INTELLIGENCE_FINAL_DEVICE_CLOSURE.md`
- `KRYVIO_INTELLIGENCE_FULL_TALKBACK_ACCEPTANCE.md`
- `KRYVIO_INTELLIGENCE_V1_COMPLETE_TECHNICAL_CLOSURE.md`
- the relevant hunk in `ACCESSIBILITY.md`
- the relevant hunk in `TEST_EVIDENCE.md`

Verified evidence:

- Samsung SM-S931B, Android 16 / API 36, package `com.kryvio.app`.
- Version 45.2 (47), 54,652,938 bytes.
- Local and installed APK were byte-identical at SHA-256
  `B6A1F4C4DC3387FB30829EBED5011F1A021279A211DB4EA2C602C910C47D9A3F`.
- Personalization dialogs and Body Composition Close/Cancel passed after the
  fix.
- Crash / ANR / uncaught TypeError / accessibility failure: 0 / 0 / 0 / 0.
- Optional `READ_PHONE_STATE` remained denied.
- TalkBack was turned off and the device font, animation, rotation, resolution,
  and density state was restored after acceptance.

Not physically claimed because no active fixture/state existed: Community
Block without a relationship, a mutating Coach Action without an active action,
Food Review/Portion without an active review, active conflict/expired/safety
states, and Legal-detail spoken order beyond the shared contract. Their absence
is not treated as a regression and is the reason for the optional-evidence
suffix in the final verdict.

## Current worktree classification

This is a mutually exclusive primary file classification of all 452 current
`git status --porcelain=v1 -uall` files. Domain-specific tests and documents are
counted under Tests and Documentation. This classification is separate from the
hunkwise staging envelope below.

| Category | Files |
|---|---:|
| Intelligence Core | 9 |
| Progression Confirmation | 4 |
| Outcome Learning | 2 |
| Personal Memory | 5 |
| Knowledge | 1 |
| Coach Grounding | 4 |
| Offline | 5 |
| Privacy Export (pure files) | 0 |
| Bootstrap Performance | 2 |
| Accessibility | 3 |
| Migrations | 6 |
| Tests | 96 |
| QA Tooling | 17 |
| Documentation | 124 |
| Safe Evidence | 58 |
| Mixed / Hunkwise | 22 |
| Unrelated | 93 |
| Generated | 1 |
| Build Output | 0 |
| Temporary | 0 |
| Private / Unsafe | 0 |
| **Total** | **452** |

The 22 primary Mixed/Hunkwise files are:

- `.env.example`
- `app/api/app/bootstrap/route.ts`
- `app/api/privacy/export/route.ts`
- `components/providers/FitCoreProvider.tsx`
- `lib/apiSecurity.test.ts`
- `lib/apiSecurityCore.ts`
- `lib/privacyData.test.ts`
- `lib/privacyData.ts`
- `lib/privacyRoutes.contract.test.ts`
- `mobile/src/App.tsx`
- `mobile/src/api.test.ts`
- `mobile/src/api.ts`
- `mobile/src/secondary.tsx`
- `package.json`
- `packages/core/src/index.ts`
- `packages/product-ui/src/body-composition.tsx`
- `packages/product-ui/src/body-training-ui.test.ts`
- `packages/product-ui/src/foundation.tsx`
- `packages/product-ui/src/index.ts`
- `packages/product-ui/src/overlays.tsx`
- `packages/product-ui/src/personalization-intelligence.test.ts`
- `packages/product-ui/src/personalization-intelligence.tsx`

## Exact Intelligence commit review envelope

This is a fail-closed review envelope, not staging authorization. It contains
103 whole-file-eligible paths and 27 hunkwise-only paths, for 130 unique paths.
The other 322 current files are excluded. Whole-file eligibility still requires
the planned commit-group review and relevant verification immediately before
staging.

### Whole-file-eligible paths (103)

- `app/api/intelligence/v1/decisions/[id]/confirm/route.ts`
- `app/api/intelligence/v1/outcomes/route.ts`
- `app/api/intelligence/v1/personalization/[id]/route.ts`
- `app/api/intelligence/v1/personalization/reset/route.ts`
- `app/api/intelligence/v1/personalization/route.ts`
- `app/api/intelligence/v1/personalization/state/route.ts`
- `docs/kryvio-wow/ACCOUNT_DELETE_CONTRACT.md`
- `docs/kryvio-wow/EXERCISE_RESPONSE_PROFILE_CONTRACT.md`
- `docs/kryvio-wow/FINAL_INTELLIGENCE_GAP_MATRIX.md`
- `docs/kryvio-wow/GLOBAL_LEARNING_FUTURE_GATE.md`
- `docs/kryvio-wow/INTELLIGENCE_FEATURE_DICTIONARY.md`
- `docs/kryvio-wow/KRYVIO_BOOTSTRAP_OPTIMIZATION_RESULTS.md`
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
- `docs/kryvio-wow/KRYVIO_PRIVACY_EXPORT_OPTIMIZATION_RESULTS.md`
- `docs/kryvio-wow/MODEL_AND_POLICY_REGISTRY.md`
- `docs/kryvio-wow/OUTCOME_LEARNING_CONTRACT.md`
- `docs/kryvio-wow/PERSONAL_MEMORY_CONTRACT.md`
- `docs/kryvio-wow/PRIVACY_EXPORT_CONTRACT.md`
- `docs/kryvio-wow/PROGRESSION_DECISION_POLICY.md`
- `lib/bootstrapPerformance.contract.test.ts`
- `lib/intelligence/server.ts`
- `lib/intelligenceCanonicalEventsServer.test.ts`
- `lib/intelligenceCanonicalEventsServer.ts`
- `lib/intelligenceConfirmationServer.test.ts`
- `lib/intelligenceConfirmationServer.ts`
- `lib/intelligenceMaterializationRuntime.contract.test.ts`
- `lib/intelligenceMaterializationServer.test.ts`
- `lib/intelligenceMaterializationServer.ts`
- `lib/intelligenceV1Privacy.contract.test.ts`
- `lib/intelligenceV1Routes.contract.test.ts`
- `lib/intelligenceV1Server.test.ts`
- `lib/intelligenceV1Server.ts`
- `mobile/src/intelligenceConfirmationIntegrity.test.ts`
- `mobile/src/intelligenceConfirmationIntegrity.ts`
- `packages/core/src/decision-engine.test.ts`
- `packages/core/src/decision-engine.ts`
- `packages/core/src/exercise-intelligence.test.ts`
- `packages/core/src/exercise-intelligence.ts`
- `packages/core/src/intelligence-contracts.ts`
- `packages/core/src/intelligence-evaluation.test.ts`
- `packages/core/src/intelligence-materialization.test.ts`
- `packages/core/src/intelligence-materialization.ts`
- `packages/core/src/intelligence-offline.test.ts`
- `packages/core/src/intelligence-offline.ts`
- `packages/core/src/intelligence-v1.test.ts`
- `packages/core/src/intelligence-v1.ts`
- `packages/core/src/knowledge-intelligence.test.ts`
- `packages/core/src/knowledge-intelligence.ts`
- `packages/core/src/model-policy-registry.test.ts`
- `packages/core/src/model-policy-registry.ts`
- `packages/core/src/outcome-learning.test.ts`
- `packages/core/src/outcome-learning.ts`
- `packages/core/src/personal-memory.test.ts`
- `packages/core/src/personal-memory.ts`
- `packages/core/src/progression-engine.test.ts`
- `packages/core/src/progression-engine.ts`
- `scripts/intelligence-knowledge-index-migration.test.mjs`
- `scripts/intelligence-knowledge-index-migration-audit.mjs`
- `scripts/intelligence-v1-confirmation-preview-e2e.mjs`
- `scripts/intelligenceV1ConfirmationPreviewE2E.test.ts`
- `scripts/intelligenceV1FinalPerformance.test.ts`
- `scripts/intelligence-v1-hosted-performance.mjs`
- `scripts/intelligence-v1-migration-audit.mjs`
- `scripts/intelligence-v1-migration-audit.test.mjs`
- `scripts/intelligence-v1-preview-catalog.mjs`
- `scripts/intelligence-v1-preview-golden-paths.mjs`
- `scripts/intelligenceV1PreviewGoldenPaths.test.ts`
- `scripts/intelligence-v1-preview-guard.mjs`
- `scripts/intelligence-v1-preview-migration.mjs`
- `scripts/intelligence-v1-production-history.mjs`
- `scripts/intelligence-v1-remote-catalog.mjs`
- `supabase/migrations/20260804212243_kryvio_intelligence_v1.sql`
- `supabase/migrations/20260808160000_kryvio_knowledge_user_scope_index.sql`

### Hunkwise-only paths (27)

- `app/api/app/bootstrap/route.ts`
- `app/api/privacy/export/route.ts`
- `docs/kryvio-wow/ACCESSIBILITY.md`
- `docs/kryvio-wow/DOCUMENTATION_INDEX.md`
- `docs/kryvio-wow/EVIDENCE_INDEX.md`
- `docs/kryvio-wow/EXTERNAL_BLOCKERS.md`
- `docs/kryvio-wow/MASTER_SPEC_STATUS.md`
- `docs/kryvio-wow/RELEASE_BLOCKERS.md`
- `docs/kryvio-wow/RELEASE_SCORECARD.md`
- `docs/kryvio-wow/STATUS.md`
- `docs/kryvio-wow/TEST_EVIDENCE.md`
- `lib/apiSecurity.test.ts`
- `lib/apiSecurityCore.ts`
- `lib/privacyData.test.ts`
- `lib/privacyData.ts`
- `lib/privacyRoutes.contract.test.ts`
- `mobile/src/api.test.ts`
- `mobile/src/api.ts`
- `mobile/src/secondary.tsx`
- `package.json`
- `package-lock.json`
- `packages/core/src/index.ts`
- `packages/product-ui/src/body-composition.tsx`
- `packages/product-ui/src/body-training-ui.test.ts`
- `packages/product-ui/src/index.ts`
- `packages/product-ui/src/personalization-intelligence.test.ts`
- `packages/product-ui/src/personalization-intelligence.tsx`

For these 27 paths, only an explicitly reviewed hunk may enter a later commit.
Presence in this list does not mean every path currently has an approved hunk.
In particular, historical status/index wording must not be staged wholesale.

## Exact exclusions and evidence allowlist

Excluded:

- all 322 changed files outside the 130-path envelope;
- every non-reviewed hunk in the 27 hunkwise-only paths;
- Community, Onboarding, legal/email, general visual polish, billing, unrelated
  training, and unrelated product changes;
- `.env` files, credentials, complete project refs, APK/AAB/keystore artifacts,
  raw logs, UI dumps, build outputs, temporary files, and private evidence;
- the 58 privacy-safe PNG evidence files currently in the worktree. They remain
  documented historical evidence but are not required for this Intelligence
  commit and are not automatically allowlisted.

Exact textual evidence allowlist for the accessibility closure:

- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FINAL_DEVICE_CLOSURE.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_FULL_TALKBACK_ACCEPTANCE.md`
- `docs/kryvio-wow/KRYVIO_INTELLIGENCE_V1_COMPLETE_TECHNICAL_CLOSURE.md`
- only the relevant Intelligence/TalkBack hunk in
  `docs/kryvio-wow/ACCESSIBILITY.md`
- only the relevant final test/artifact hunk in
  `docs/kryvio-wow/TEST_EVIDENCE.md`

The APK hash is evidence metadata only. The APK itself is excluded.

## Proposed reviewable commit groups

1. `feat(intelligence): add server-authoritative progression confirmation`
2. `fix(offline): bind Intelligence confirmation queue integrity`
3. `perf(privacy): paginate complete account exports`
4. `perf(bootstrap): reduce guarded Preview bootstrap latency`
5. `perf(schema): add user-scoped knowledge retrieval index`
6. `test(intelligence): cover confirmation security and hosted Preview paths`
7. `fix(a11y): correct personalization dialogs and close semantics`
8. `docs(intelligence): record complete technical closure`

The accessibility group may contain only the twelve approved delta hunks in the
four reviewed files. Documentation and unrelated product hunks must not be
mixed into it.

## Final safety state

- Product logic unchanged: **PASS**
- Decision logic unchanged: **PASS**
- API/schema/RLS/migration unchanged by accessibility delta: **PASS**
- Entitlements/billing/subscriptions unchanged: **PASS**
- Secret/privacy scan: **PASS**
- Production unchanged: **PASS**
- Git index empty: **PASS**
- Commit created: **NO**
- Push performed: **NO**
- Deployment performed: **NO**
- Migration performed: **NO**
- Account deletion performed: **NO**
- Store/billing action performed: **NO**

## Final verdict

**READY FOR OWNER COMMIT APPROVAL — OPTIONAL FIXTURE-BACKED TALKBACK EVIDENCE
REMAINS**

The reviewed presentation delta is commit-safe only under the exact hunk and
path boundaries above. Optional fixture-backed TalkBack evidence remains for
states that were not active during the physical acceptance run; no such state
is represented as a physical PASS.
