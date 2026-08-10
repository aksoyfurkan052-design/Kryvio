# Kryvio Intelligence V1 - Dependency Narrowing Results

## Authoritative runtime-closure result - 2026-08-10

This section supersedes every readiness claim below. The older dependency
narrowing record is retained as historical evidence.

**Current verdict: NOT READY - CLEAN-CHAIN DEPENDENCY AUDIT FAILED.**

The owner-approved runtime environment extraction, productive Intelligence
routes, and offline confirmation replay are committed locally and dependency
closed. The commit chain is not ready for push review because the clean
committed package graph currently reports known dependency vulnerabilities.
Package manifests are expressly excluded from this workblock, so no dependency
upgrade was staged or committed.

### Committed source groups

| Commit | Scope | Delta |
|---|---|---:|
| `aec618c` | `refactor(environment): centralize fail-closed runtime resolution` | 6 files, +114 / -7 |
| `9e0e8c9` | `feat(intelligence): wire protected runtime and productive routes` | 13 files, +2484 / -5 |
| `557add4` | `fix(offline): connect intelligence confirmation replay` | 11 files, +771 / -8 |

The previous nine Intelligence commits remain unchanged. These three commits
were appended; no amend, rebase, reset, or history rewrite was used.

### Environment and graph closure

- `lib/environment/runtimeEnvironment.ts` is the neutral deterministic owner
  of `UsageEnvironment` and `resolveRuntimeUsageEnvironment`.
- `VERCEL_ENV` remains authoritative. Unknown or ambiguous values resolve to
  `null`; Production never falls back to Preview.
- `lib/ai/usagePolicy.ts` contains only the reviewed compatibility import,
  re-export, and duplicate-definition removal. Quotas, abuse guards, and
  consumption semantics were not changed.
- `lib/intelligenceRuntime.ts` imports directly from the neutral module,
  remains `server-only`, rejects Production and unresolved environments, and
  requires `KRYVIO_INTELLIGENCE_V1_ENABLED=true` outside Production.
- Parsed source graph: 335 modules, one unrelated pre-existing SCC
  (`packages/core/src/contracts.ts <-> entitlements.ts`), zero Intelligence
  SCCs.
- Runtime direct dependency: `lib/environment/runtimeEnvironment.ts` only.
  Runtime transitive closure: two modules including the entry module.

### Productive route and offline closure

- Six `/api/intelligence/v1` routes are in the committed chain.
- Route contracts require authenticated server-derived identity, strict JSON,
  server-derived environment, idempotency binding, stale/expired checks,
  replay stability, payload-conflict handling, concurrency control, safe error
  mapping, and no Production runtime.
- Mobile confirmation uses account, environment, Supabase project, request,
  decision/recommendation version, expiry, and canonical integrity binding.
- Queue replay is single-flight and exact-once under concurrent reconnects.
  Retryable network/server failures remain bounded; invalid requests,
  conflicts, expiry, stale state, safety blocks, and exhausted retries become
  terminal.
- Remaining dirty queue hunks are Training Adaptation work and are not required
  by the committed Intelligence confirmation path.

### Decisive clean-chain verification

The chain was reconstructed in a separate local clone with checkout line-ending
conversion disabled. The first default Windows clone exposed two pre-existing
CSS source-text tests that assume LF; the LF-preserving clone is the decisive
canonical-content run.

| Gate | Result |
|---|---|
| Focused runtime/route/offline | PASS - 13 files, 90 tests |
| Focused security/privacy/isolation | PASS - 9 files, 30 tests |
| Build-environment contracts | PASS - 3 files, 18 tests |
| Full clean-chain suite | PASS - 185 files, 953 tests |
| Root TypeScript | PASS |
| Mobile TypeScript | PASS |
| ESLint quiet | PASS |
| Next Production / graph | PASS - 13 manifests, no QA routes |
| Next Preview / graph | PASS - 13 manifests, required QA routes present |
| Mobile Production / QA | PASS / PASS |
| Capacitor Production / QA | PASS / PASS |
| Android Release / Debug | PASS / PASS |
| Secret / privacy scan | PASS - zero high-confidence findings |
| Dependency audit (all) | FAIL - 10 moderate, 6 high |
| Dependency audit (Production) | FAIL - 2 moderate, 4 high |

The audit findings are pre-existing relative to this workblock: there is no
`package.json` or `package-lock.json` delta between `origin/main` and the local
chain. Current affected Production nodes are `dompurify`, `mermaid`, `nanoid`,
`next`, `postcss`, and `sharp`. Their remediation requires a separate owner
approval because package files are explicitly excluded here.

Non-blocking build warnings remain: one unused Intelligence runtime import in
`lib/intelligenceV1Server.ts`, a Vite chunk above 500 kB, Capacitor iOS SPM
compatibility notices, and Android dependency deprecation/unchecked warnings.

### Immutable guards and exclusions

- Migration 1 SHA-256:
  `18D3F2FA5A61F268F1042EBD891409CB663007FD32146FE08116D97FCB36F448`.
- Migration 2 SHA-256:
  `D64FD2B5532D376F12F29021039C4BF59FBFDE9C8B6DF7D84C6BF21D8AA6E006`.
- Body UI files remain excluded and unchanged by these commits.
- `package.json` and `package-lock.json` remain excluded and uncommitted.
- No remote migration, deployment, Production mutation, push, account delete,
  billing, store, domain, email, or auth action was performed.

## Historical dependency-narrowing record

Stand: 2026-08-10

Final verdict: **DEPENDENCY GRAPH NARROWING PASS - READY FOR OWNER COMMIT APPROVAL**.

This report covers the owner-approved Option B source refactor only. It does
not authorize staging, committing, pushing, deployment, migration application,
Production mutation, account deletion, or store/billing/domain/auth activity.

## 1. Baseline and final repository state

| Check | Baseline | Final |
|---|---:|---:|
| Branch | `main` | `main` |
| HEAD | `2c5d53f353eecd0b4bca0b78fb46b9f4fd0a9413` | unchanged |
| Ahead / behind | 4 / 0 | 4 / 0 |
| Tracked modified | 136 | 136 |
| Untracked | 317 | 334 after this report |
| Total changed | 453 | 470 after this report |
| Staged | 0 | 0 |

The narrowing work changed 41 implementation/test paths: 16 new files and 25
existing dirty paths. This report is the only additional path created after
the source refactor. `package.json` and `package-lock.json` were not edited by
this workblock.

## 2. Architecture result

### Previous relevant SCC

```text
contracts.ts
  -> adaptive-training.ts
  -> personalization.ts
  -> contracts.ts
```

The cycle coupled canonical contracts, onboarding conversion, the complete
Training engine, and Intelligence compilation.

### New dependency direction

```text
training-contracts.ts        nutrition-phase.ts
          |                         |
          +----> adaptive-plan-contract.ts
                         |
                         +----> training-adaptation-event.ts
                         +----> Intelligence snapshot consumers

training-profile.ts
          ^
          |
training-profile-adapter.ts <---- personalization.ts
```

The current Core graph contains 49 modules and one SCC in total:
`contracts.ts <-> entitlements.ts`. That SCC is pre-existing, unrelated to the
approved Training/Intelligence split, and outside this owner scope. The target
module set has **0 SCCs**.

### Relevant current edges

| Source | Direct relevant dependencies |
|---|---|
| `adaptive-plan-contract.ts` | `nutrition-phase.ts`, `training-contracts.ts` |
| `adaptive-training.ts` | neutral plan/phase/contracts plus `training-profile.ts` |
| `training-profile.ts` | `training-contracts.ts` |
| `training-profile-adapter.ts` | `personalization.ts`, `training-profile.ts`, `training-contracts.ts` |
| `training-adaptation-event.ts` | `adaptive-plan-contract.ts`, `nutrition-phase.ts` |
| `exercise-intelligence.ts` | `nutrition-phase.ts` |
| `intelligence-materialization.ts` | `exercise-intelligence.ts`, `nutrition-phase.ts` |

### Removed broad edges

- `adaptive-training.ts -> personalization.ts`
- `training-profile.ts -> personalization.ts`
- `exercise-intelligence.ts -> adaptive-training.ts`
- `intelligence-materialization.ts -> adaptive-training.ts`
- `training-adaptation-event.ts -> adaptive-training.ts`
- `intelligenceConfirmationServer.ts -> adaptiveTrainingServer.ts`
- `intelligenceConfirmationServer.ts -> trainingAdaptationServer.ts`
- `intelligenceCanonicalEventsServer.ts -> adaptiveTrainingServer.ts`
- confirmation route `-> intelligenceV1Server.ts`
- mobile `api.ts` ownership of the complete confirmation builder

Compatibility re-exports preserve existing callers without reintroducing the
target cycle.

## 3. Extracted ownership boundaries

### Neutral Core contracts

- `packages/core/src/training-contracts.ts`: canonical equipment, experience,
  movement, and muscle-priority types.
- `packages/core/src/nutrition-phase.ts`: canonical `NutritionPhase` owner.
- `packages/core/src/adaptive-plan-contract.ts`: minimal plan/session/exercise
  snapshot and invariant parser.
- `packages/core/src/training-profile-adapter.ts`: onboarding conversion only;
  canonical Training Profile ownership remains in `training-profile.ts`.

### Server adapters

- `lib/adaptiveTrainingPlanSnapshot.ts`: server-only minimal snapshot adapter.
- `lib/trainingAdaptationPersistence.ts`: account/environment/idempotency-bound
  load, persist, replay identity, conflict classification, and safe errors.
- `lib/intelligenceCanonicalHash.ts`: deterministic canonical hashing without
  importing the broad Intelligence server.
- `lib/intelligenceRuntime.ts`: Production fail-closed runtime ownership.
- `lib/bootstrapPerformance.ts`: timing/serialization helpers only.

### Mobile adapter

- `mobile/src/intelligenceConfirmationApi.ts`: account- and environment-bound
  confirmation envelope, integrity hash, and offline queue handoff.

## 4. Server closure proof

| Entry | Closure size | Broad modules reached |
|---|---:|---|
| `lib/intelligenceConfirmationServer.ts` | 7 | none |
| `lib/intelligenceCanonicalEventsServer.ts` | 4 | none |
| confirmation API route | 19 | none |

The checked broad modules were:

- `lib/adaptiveTrainingServer.ts`
- `lib/trainingAdaptationServer.ts`
- `lib/bodyTrainingTruthServer.ts`
- `lib/bodyCompositionServer.ts`
- `lib/intelligenceV1Server.ts`

Confirmation now consumes only the minimal plan snapshot, canonical event
adapter, canonical hash, usage environment, and persistence adapter.

## 5. Barrel and bootstrap boundaries

- `packages/core/src/index.ts` uses explicit Intelligence/neutral contract
  exports rather than a broad adaptive-training wildcard.
- `packages/product-ui/src/index.ts` explicitly exports the approved
  Personalization surface rather than wildcard-coupling the package.
- The pure bootstrap candidate contains parallel independent reads, bounded
  timing, and server-timing serialization only.
- Body/Training truth expansion and materialization payload expansion remain
  separate hunkwise product work and are not part of the pure performance
  candidate.

## 6. Personalization and Body scope

The owner-approved whole files are:

- `packages/product-ui/src/personalization-intelligence.tsx`
- `packages/product-ui/src/personalization-intelligence.test.ts`

Their exact external simulation also includes only the required shared
`AppModal`, token, and package-export hunks.

The following pair remains explicitly deferred and excluded:

- `packages/product-ui/src/body-composition.tsx`
  - SHA-256 `17EC1EBF08584DE8A92C99037A1510AA0909DB856A4C797BB61D302348DA78C4`
- `packages/product-ui/src/body-training-ui.test.ts`
  - SHA-256 `23E4B0FDB5A4DABA0207FD689A74AE2818FF2C95DF3C08882608787E6B27E299`

Those hashes match the pre-narrowing owner-review state. Neither file was
edited, copied into a candidate group, or made stageable.

## 7. Group closure

`Independent` means independently reviewable and committable at the declared
place in the ordered series. A bare-HEAD simulation is recorded separately.

| Group | Runtime | TypeScript | Tests | Exports | Build graph | Independent | Ordering |
|---|---:|---:|---:|---:|---:|---:|---|
| A - canonical foundation | YES | YES | YES | YES | YES | YES | first |
| B - progression confirmation | YES | YES | YES | YES | YES | YES | after A |
| C - offline confirmation | YES | YES | YES | YES | YES | YES | after A/B |
| D - outcomes/materialization | YES | YES | YES | YES | YES | YES | after A |
| E - grounded retrieval | YES | YES | YES | YES | YES | YES | after A |
| F - knowledge index | YES | YES | YES | YES | YES | YES | after migration 1/A |
| G - privacy export | YES | YES | YES | YES | YES | YES | standalone |
| H - pure bootstrap performance | YES | YES | YES | YES | YES | YES | standalone |
| I - Personalization UI | YES | YES | YES | YES | YES | YES | exact shared hunks included |
| J - safety/contract tests | YES | YES | YES | YES | YES | YES | after source groups |
| K - closure documentation | YES | YES | YES | YES | YES | YES | last |

The broad runtime-materialization source-contract test that asserts Body and
Training product expansion is excluded from Group J and remains with that
future integration scope. Group J contains only tests for the selected source
groups; it no longer makes absent broad files commit prerequisites.

## 8. External HEAD plus candidate simulations

All simulations were created outside the dirty worktree from `git archive
HEAD`. No stash or index operation was used.

| Scope | Result | TypeScript/build graph |
|---|---|---|
| HEAD + A | 7/7 files, 42/42 tests | root TypeScript PASS |
| HEAD + A + B + D | 11/11 files, 66/66 tests | root TypeScript PASS |
| ordered C | 4/4 files, 35/35 tests | root and mobile TypeScript PASS |
| ordered E | 3/3 files, 41/41 tests | root TypeScript PASS |
| ordered F | 1/1 file, 1/1 test; audit PASS | PGlite first/second apply and index checks PASS |
| HEAD + G | 2/2 files, 10/10 tests | root TypeScript PASS |
| HEAD + pure H | 1/1 file, 3/3 tests | root TypeScript PASS |
| HEAD + I exact patch | 1/1 file, 7/7 tests | root TypeScript PASS |

Simulation roots retained locally under the OS temp directory include:

- `kryvio-intelligence-narrowing-sim-20260810-105020`
- `kryvio-narrow-g-20260810-110713`
- `kryvio-narrow-h-20260810-110820`
- `kryvio-narrow-i-20260810-110957`

## 9. Verification matrix

| Check | Command | Result |
|---|---|---|
| Focused corridor | `npm.cmd test -- --reporter=dot <48 files>` | 48/48 files, 325/325 tests PASS |
| Full suite | `npm.cmd test -- --reporter=dot` | 230/230 files, 1264/1264 tests PASS |
| Root TypeScript | `npm.cmd run typecheck` | PASS |
| Mobile TypeScript | `npx.cmd tsc -b mobile/tsconfig.json --pretty false` | PASS |
| ESLint | `npm.cmd run lint -- --quiet` | PASS |
| Next Production | `npm.cmd run build:production:vercel` | PASS; 13 manifests |
| Next Preview | `npm.cmd run build:preview:vercel` | PASS; 13 manifests |
| Production graph | build wrapper verification | PASS |
| Preview graph | build wrapper verification | PASS |
| Mobile Production | `npm.cmd run build --workspace mobile` | PASS; 419 modules |
| Mobile QA | `npm.cmd run build:qa --workspace mobile` | PASS; 424 modules |
| Capacitor Production | `npm.cmd run sync --workspace mobile` | PASS |
| Capacitor QA | `npm.cmd run sync:qa --workspace mobile` | PASS |
| Android Release | `gradlew.bat assembleRelease --no-daemon` | PASS; 401 tasks |
| Android Debug | `gradlew.bat assembleDebug --no-daemon` | PASS; 309 tasks |
| Diff check | `git diff --check` | PASS; line-ending notices only |

The direct local Production wrapper correctly failed closed with
`vercel_environment_mismatch` while the shell was Preview-bound. The
authoritative Vercel environment wrapper then built Production successfully
without deployment. Android initially required process-local `JAVA_HOME` and
`ANDROID_HOME`; no repository configuration was changed.

Non-blocking existing warnings:

- Capacitor reports that the MLKit barcode plugin has no Swift Package file.
- Gradle reports `flatDir` and Gradle 9 deprecation warnings.

## 10. Security, privacy, and migration guards

Sixteen new contract/adapter/test files were scanned for JWTs, private keys,
provider secrets, service-role material, e-mail addresses, complete Supabase
project URLs, local user paths, dynamic code execution, and console logging.
All categories returned zero findings.

The focused and full suites verify account/environment binding, authorization,
idempotency, replay conflict handling, offline queue integrity, and fail-closed
Production runtime behavior. No health values, user content, medical claims,
or analytics/log payloads were added by the narrowing.

| Guard | Result |
|---|---|
| Migration 1 | `18D3F2FA5A61F268F1042EBD891409CB663007FD32146FE08116D97FCB36F448` - PASS |
| Migration 2 | `D64FD2B5532D376F12F29021039C4BF59FBFDE9C8B6DF7D84C6BF21D8AA6E006` - PASS |
| Production mutation | none |
| Remote migration | none |
| Deployment | none |
| Git index | empty |

## 11. Updated commit-review envelope

This is a review envelope, not staging authorization.

| Classification | Count |
|---|---:|
| Whole-file candidates | 125 |
| Hunkwise-only candidates | 25 |
| Exclusions | 320 |
| Total dirty paths after this report | 470 |

The counts are derived from the previous 103/27/322 input envelope plus these
explicit changes:

- add the closure review and this result document as Group K whole files;
- add 15 new neutral/adapter/test paths as whole files;
- keep `training-profile-adapter.ts` with the deferred broad Training split;
- promote the two owner-approved Personalization files to whole-file status;
- keep both Body UI files excluded;
- exclude `package.json` and `package-lock.json` from this workblock;
- add exact hunks for Core Product Truth contracts and shared UI overlay/token
  prerequisites;
- include the Training adaptation event contract, its test, its already
  reviewed migration, and migration test as true Confirmation prerequisites;
- defer the broad runtime-materialization integration test with its product
  expansion sources.

Broad files no longer pulled into the Intelligence closure:

- `lib/adaptiveTrainingServer.ts` and test
- `lib/trainingAdaptationServer.ts` and test
- `lib/bodyTrainingTruthServer.ts` and test
- `lib/bodyCompositionServer.ts` and test
- `packages/core/src/adaptive-training.ts` and test
- `packages/core/src/training-profile.ts` and test
- `packages/core/src/body-composition.ts` and test
- `supabase/migrations/20260731120000_body_composition_adaptive_training.sql`

True prerequisites that remain:

- neutral plan/phase/training contracts;
- `packages/core/src/training-adaptation-event.ts`;
- `supabase/migrations/20260801234110_training_adaptation_event_runtime.sql`;
- migration 1 followed by migration 2;
- exact shared contract/export/queue/UI hunks documented above.

## 12. Source paths changed by this narrowing

The 41 implementation/test paths are:

```text
app/api/app/bootstrap/route.ts
app/api/intelligence/v1/decisions/[id]/confirm/route.ts
lib/adaptiveTrainingPlanSnapshot.test.ts
lib/adaptiveTrainingPlanSnapshot.ts
lib/adaptiveTrainingServer.ts
lib/bootstrapPerformance.contract.test.ts
lib/bootstrapPerformance.ts
lib/intelligenceCanonicalEventsServer.test.ts
lib/intelligenceCanonicalEventsServer.ts
lib/intelligenceCanonicalHash.test.ts
lib/intelligenceCanonicalHash.ts
lib/intelligenceConfirmationServer.test.ts
lib/intelligenceConfirmationServer.ts
lib/intelligenceDependencyBoundaries.test.ts
lib/intelligenceMaterializationRuntime.contract.test.ts
lib/intelligenceRuntime.test.ts
lib/intelligenceRuntime.ts
lib/intelligenceV1Routes.contract.test.ts
lib/intelligenceV1Server.ts
lib/trainingAdaptationPersistence.test.ts
lib/trainingAdaptationPersistence.ts
lib/trainingAdaptationServer.ts
mobile/src/api.ts
mobile/src/intelligenceConfirmationApi.test.ts
mobile/src/intelligenceConfirmationApi.ts
mobile/src/secondary.tsx
packages/core/src/adaptive-plan-contract.ts
packages/core/src/adaptive-training.test.ts
packages/core/src/adaptive-training.ts
packages/core/src/contracts.ts
packages/core/src/exercise-intelligence.ts
packages/core/src/index.ts
packages/core/src/intelligence-materialization.ts
packages/core/src/nutrition-phase.ts
packages/core/src/product-truth.ts
packages/core/src/training-adaptation-event.ts
packages/core/src/training-contracts.ts
packages/core/src/training-profile-adapter.ts
packages/core/src/training-profile.test.ts
packages/core/src/training-profile.ts
packages/product-ui/src/index.ts
```

## 13. Required 54-point closure report

| # | Item | Result |
|---:|---|---|
| 1 | Baseline HEAD | `2c5d53f353eecd0b4bca0b78fb46b9f4fd0a9413` |
| 2 | Final HEAD | unchanged |
| 3 | Source files changed | 41 implementation/test paths |
| 4 | New neutral contract files | 4 Core files; 5 server/mobile adapters plus tests |
| 5 | Removed dependency edges | listed in section 2 |
| 6 | Remaining dependency edges | neutral DAG listed in section 2 |
| 7 | Previous SCC | contracts -> adaptive-training -> personalization -> contracts |
| 8 | New SCC count | 0 target SCC; 1 unrelated pre-existing SCC total |
| 9 | NutritionPhase owner | `nutrition-phase.ts` |
| 10 | TrainingProfile owner | `training-profile.ts`; conversion in adapter |
| 11 | AdaptivePlan snapshot owner | `adaptive-plan-contract.ts` |
| 12 | Confirmation persistence adapter | `trainingAdaptationPersistence.ts` |
| 13 | Materialization boundary | canonical event plus minimal snapshot adapter |
| 14 | Core barrel | explicit narrow exports |
| 15 | Product UI barrel | explicit Personalization exports |
| 16 | Bootstrap split | pure performance hunk isolated |
| 17 | Body deferred | PASS; two files unchanged and excluded |
| 18 | Personalization whole-file status | owner-approved and externally verified |
| 19 | Group A closure | PASS |
| 20 | Group B closure | PASS after A |
| 21 | Group C closure | PASS after A/B |
| 22 | Group D closure | PASS after A |
| 23 | Group E closure | PASS after A |
| 24 | Group F ordering | PASS after migration 1/A |
| 25 | Group G closure | PASS standalone |
| 26 | Group H closure | PASS pure-performance only |
| 27 | Group I closure | PASS exact UI/shared patch |
| 28 | Group J closure | PASS after source groups; broad integration test deferred |
| 29 | Group K closure | PASS |
| 30 | External simulations | PASS; section 8 |
| 31 | Focused tests | 48/48 files, 325/325 tests |
| 32 | Full tests | 230/230 files, 1264/1264 tests |
| 33 | Root TypeScript | PASS |
| 34 | Mobile TypeScript | PASS |
| 35 | Next Production | PASS |
| 36 | Next Preview | PASS |
| 37 | Production graph | PASS; 13 manifests |
| 38 | Mobile Production | PASS |
| 39 | Mobile QA | PASS |
| 40 | Android Release | PASS |
| 41 | Android Debug | PASS |
| 42 | Secret scan | PASS; zero findings in 16 new files |
| 43 | Privacy scan | PASS |
| 44 | Migration 1 hash | PASS |
| 45 | Migration 2 hash | PASS |
| 46 | New whole-file count | 125 |
| 47 | New hunkwise count | 25 |
| 48 | New exclusion count | 320 |
| 49 | Production unchanged | PASS |
| 50 | Git index empty | PASS |
| 51 | Commit created | NO |
| 52 | Push performed | NO |
| 53 | Deployment performed | NO |
| 54 | Final verdict | DEPENDENCY GRAPH NARROWING PASS - READY FOR OWNER COMMIT APPROVAL |

## 14. Hard stop

No staging, commit, push, deployment, migration application, Production
mutation, account deletion, or new feature phase follows this report. The next
action requires a separate owner commit-scope review and approval.
