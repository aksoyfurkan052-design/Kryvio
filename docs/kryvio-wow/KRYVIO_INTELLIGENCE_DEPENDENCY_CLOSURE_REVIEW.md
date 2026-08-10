# Kryvio Intelligence V1 - Dependency Closure Owner Review

## Authoritative committed closure review - 2026-08-10

This section supersedes the readiness verdicts below; all following sections
are retained as historical review evidence.

**Closure verdict: SOURCE CLOSURE PASS; PUSH READINESS BLOCKED BY DEPENDENCY
AUDIT.**

The owner-approved extraction and closure are represented by three appended
local commits:

1. `aec618c` - neutral fail-closed runtime environment resolution.
2. `9e0e8c9` - protected Intelligence runtime and six productive routes.
3. `557add4` - integrity-bound mobile confirmation and exact-once offline
   replay.

The existing nine Intelligence commits were preserved byte-for-byte. The
current source graph contains 335 parsed modules, one pre-existing unrelated
Core cycle (`contracts.ts <-> entitlements.ts`), and no SCC involving an
Intelligence module. `intelligenceRuntime.ts` now directly and transitively
depends only on the neutral environment resolver.

The route closure is authenticated and server-authoritative. User/account and
runtime environment are derived server-side; strict request schemas reject
unknown authority fields. Request and idempotency identity, stale/expired
validation, deterministic replay, payload conflicts, concurrent attempts,
redacted errors, and Production fail-closed behavior are covered by committed
contracts and tests.

The offline closure persists account, environment, Supabase project, decision
version, request ID, idempotency key, expiry, and payload-integrity metadata.
It isolates account switches, caps retries, classifies terminal failures, and
executes concurrent reconnect replay exactly once. The remaining modified
offline hunks belong to the separately deferred Training Adaptation path.

Clean-chain evidence:

- focused runtime/route/offline: 13/13 files, 90/90 tests;
- focused security/privacy/account isolation: 9/9 files, 30/30 tests;
- full clean chain: 185/185 files, 953/953 tests;
- root/mobile TypeScript and ESLint quiet: PASS;
- Next Production/Preview and both 13-manifest graphs: PASS;
- Mobile Production/QA and Capacitor Production/QA: PASS;
- Android Release/Debug: PASS;
- secret/privacy scan: PASS;
- migration hashes: exact PASS;
- dependency audit: FAIL, 16 total findings and 6 Production findings.

The audit failure is outside this approved delta because both package files are
unchanged against `origin/main` and explicitly excluded. It nevertheless
blocks an honest owner push-readiness verdict until a separately approved
dependency update and complete rebuild are reviewed.

Body UI, package manifests, broad Training/Body/Community/Onboarding work,
provider-level Coach expansion, optional QA scripts/evidence, and broad runtime
materialization remain outside this closure. No source required for the
productive Intelligence routes or confirmation replay remains outside the
committed chain.

No push, deployment, remote migration, Production mutation, account deletion,
or store/billing/domain/email/auth action was performed.

## Historical closure reviews

## Current superseding result - 2026-08-10

Owner-approved Option B has now been implemented and verified locally.

**Current verdict: DEPENDENCY GRAPH NARROWING PASS - READY FOR OWNER COMMIT
APPROVAL.**

- The former target SCC `contracts -> adaptive-training -> personalization ->
  contracts` is eliminated.
- The narrowed target graph has 0 SCCs. The complete Core graph still has one
  pre-existing, scope-external SCC: `contracts <-> entitlements`.
- Confirmation, its route, and canonical event materialization no longer reach
  the broad Adaptive Training, Training adaptation, Body Training, Body
  Composition, or Intelligence V1 server modules.
- Groups A-K satisfy their six closure gates at their documented ordered
  positions. F follows migration 1/A; J follows the selected source groups.
- External HEAD-plus-candidate simulations passed for A, ordered B/D, C, E, F,
  standalone G, pure H, and the exact Personalization I patch.
- Focused verification: 48/48 files and 325/325 tests.
- Full verification: 230/230 files and 1264/1264 tests; root/mobile TypeScript,
  ESLint, Next Production/Preview, both build graphs, Mobile Production/QA,
  Capacitor Production/QA, and Android Release/Debug all pass.
- The Body UI pair remains unchanged and excluded. Personalization remains
  approved as two whole-file candidates with exact shared hunks.
- Current review envelope after the result document: 125 whole-file, 25
  hunkwise-only, and 320 excluded paths; 470 dirty paths total; index 0.
- Both approved Intelligence migration hashes remain byte-identical.

Canonical evidence:
`KRYVIO_INTELLIGENCE_DEPENDENCY_NARROWING_RESULTS.md`.

No staging, commit, push, deployment, remote migration, or Production action
was performed.

## Historical pre-narrowing review - 2026-08-09

Stand: 2026-08-09

Final verdict: **DEPENDENCY CLOSURE REVIEW COMPLETE — SAFE IMPORT NARROWING RECOMMENDED**.

This is a read-only owner review. It does not authorize staging, committing,
pushing, deployment, migration application, Production mutation, account
deletion, or store/billing activity.

## 1. Verified baseline

| Check | Result |
|---|---|
| Branch | `main` |
| HEAD | `2c5d53f353eecd0b4bca0b78fb46b9f4fd0a9413` |
| Upstream | `origin/main` |
| Ahead / behind | 4 / 0 |
| Tracked modified | 136 |
| Untracked (`-uall`) | 316 |
| Total changed | 452 |
| Staged | 0 |
| Current whole-file allowlist | 103 |
| Current hunkwise-only allowlist | 27 |
| Current exclusions | 322 |
| Proposed commit groups | 11 (`A` through `K`) |

The index was empty throughout this review. No source file, commit, branch,
remote, deployment, database, or Production environment was changed.

Creating this required review artifact adds exactly one new untracked file.
The post-review worktree therefore contains 136 tracked modifications, 317
untracked files, 453 total changed paths, and zero staged paths. The 103/27/322
allowlist figures intentionally remain tied to the verified 452-path input
baseline; this report does not silently alter that owner-reviewed allowlist.

## 2. Methodology

The dependency graph was resolved from both TypeScript programs rather than
from textual import matching alone:

- root `tsconfig` resolution for Next.js and workspace packages;
- `mobile/tsconfig.app.json` resolution for Capacitor/mobile code;
- TypeScript checker symbol ownership for root-package imports and re-exports;
- runtime imports, type-only imports, dynamic imports, tests, barrels, aliases,
  and package exports;
- schema objects used by server code, even where SQL is not a TypeScript edge;
- external `git archive HEAD` simulations for independently testable groups.

Package dependencies were counted only when a `package.json` or lockfile
change was actually required. Existing npm packages were not treated as Git
source dependencies.

## 3. Architecture boundary result

The desired direction remains:

```text
Canonical Product / Training domain
        -> Kryvio Intelligence
        -> decision, explanation, and confirmation presentation
```

The current dirty tree contains one relevant TypeScript strongly connected
component:

```text
packages/core/src/entitlements.ts
  -> packages/core/src/training-profile.ts
  -> packages/core/src/personalization.ts
  -> packages/core/src/adaptive-training.ts
  -> packages/core/src/contracts.ts
```

The shortest problematic cycle is:

```text
contracts.ts -> adaptive-training.ts -> personalization.ts -> contracts.ts
```

Most edges are type-level, but they still couple compilation, barrel exports,
and commit scope. No direct Core-to-presentation dependency or presentation-to-
domain reverse import was found. There is also a server-layer conceptual
coupling: Training materialization imports Intelligence, while Intelligence
confirmation imports Training persistence. It is not currently a literal
module cycle, but it prevents a clean independently reviewable boundary.

## 4. Per-group closure

A group is independently committable only when all six gates are `YES`.
For documentation-only group `K`, non-applicable runtime/export gates are
treated as satisfied because the files cannot alter the build graph.

| Group | Runtime closed | TypeScript closed | Tests closed | Exports closed | Build graph closed | Independent |
|---|---:|---:|---:|---:|---:|---:|
| A - canonical personal intelligence foundation | NO | NO | NO | NO | NO | NO |
| B - server-authoritative progression confirmation | NO | NO | NO | NO | NO | NO |
| C - offline confirmation queue integrity | NO | NO | NO | NO | NO | NO |
| D - outcome learning and runtime materialization | NO | NO | NO | NO | NO | NO |
| E - grounded intelligence retrieval | YES | NO | NO | NO | NO | NO |
| F - user-scoped knowledge retrieval index | NO | YES | YES | YES | NO | NO |
| G - complete paginated privacy exports | YES | YES | YES | YES | YES | YES |
| H - guarded bootstrap latency | NO | NO | NO | NO | NO | NO |
| I - personalization accessibility | NO | NO | NO | NO | NO | NO |
| J - security, Preview, and physical contract tests | NO | NO | NO | NO | NO | NO |
| K - technical closure documentation | YES | YES | YES | YES | YES | YES |

**Closed groups: 2 (`G`, `K`). Not closed: 9 (`A-F`, `H-J`).**

Key reasons:

- `A-D` cross Training, offline queue, persistence, and schema boundaries.
- `E` has usable pure runtime functions, but its types, exports, tests, and
  Coach integration depend on the missing foundation.
- `F` parses, audits, and typechecks independently, but its index targets
  `kryvio_knowledge_entries`, which does not exist in `HEAD`; it can only follow
  the main Intelligence migration.
- `H` combines latency work with materialization, body/training truth, usage
  environment, and Product Truth changes. It is not a pure performance patch.
- `I` includes fully untracked files that Git cannot stage hunkwise.
- `J` tests implementation from `A-I`; tests cannot make absent production
  dependencies closed.

## 5. Missing dependency classification

Every path below has exactly one of the seven allowed classifications.

### 5.1 REQUIRED_AND_SAFE

No newly discovered tracked path fits this class. Required unchanged symbols
are already in `HEAD`; new files necessarily fall under
`REQUIRED_WHOLE_FILE_UNTRACKED`, while changed shared files are mixed.

### 5.2 REQUIRED_BUT_MIXED

These files contain required symbols or integration hunks plus broader changes.
They require line-by-line owner review and hunkwise staging if Option A is used.

| Path | Required portion |
|---|---|
| `lib/ai/usagePolicy.ts` | fail-closed runtime usage environment |
| `packages/core/src/contracts.ts` | Intelligence/offline contracts; body/adaptive additions are mixed |
| `packages/core/src/offline-queue.ts` | operation types, terminal errors, retry semantics |
| `packages/core/src/personalization.ts` | onboarding/training types and body-composition runtime dependency |
| `packages/product-ui/src/overlays.tsx` | modal props and stack behavior |
| `packages/product-ui/src/tokens.css` | approved Intelligence/personalization presentation styles |
| `mobile/src/offline.ts` | integrity binding, replay, and error classification |
| `app/api/ai/coach/route.ts` | grounded Intelligence retrieval/response connector |
| `components/screens/AiScreen.tsx` | grounded Coach presentation connector |
| `components/screens/ProfileScreen.tsx` | personalization entry point |
| `lib/ai/contracts.ts` | grounded Coach response contracts |
| `lib/liveReplan.ts` | runtime materialization invocation |
| `lib/workoutApi.ts` | workout-finished materialization invocation only |
| `mobile/src/App.tsx` | mobile Coach/personalization integration only |
| `packages/product-ui/src/coach-copy.ts` | Intelligence Coach copy |
| `packages/product-ui/src/coach-experience.tsx` | grounded response presentation |

### 5.3 REQUIRED_WHOLE_FILE_UNTRACKED

These are brand-new files. Git cannot hunk-stage them against `HEAD`.

| Path | Why required |
|---|---|
| `lib/adaptiveTrainingServer.ts` | canonical event materialization reads an adaptive plan snapshot |
| `lib/trainingAdaptationServer.ts` | confirmation loads and persists Training adaptation events |
| `lib/bodyTrainingTruthServer.ts` | mixed bootstrap path imports body/training truth |
| `lib/bodyCompositionServer.ts` | body/training truth composition |
| `packages/core/src/adaptive-training.ts` | adaptive plan contract and runtime rules |
| `packages/core/src/training-profile.ts` | training profile contract and conversion |
| `packages/core/src/training-adaptation-event.ts` | persisted event constants and types |
| `packages/core/src/body-composition.ts` | body-composition contract used by body truth |
| `packages/product-ui/src/overlay-stack.ts` | modal stack/focus contract used by personalization |
| `supabase/migrations/20260731120000_body_composition_adaptive_training.sql` | required body/training schema prerequisite |
| `supabase/migrations/20260801234110_training_adaptation_event_runtime.sql` | required event/RPC/idempotency schema prerequisite |
| `packages/product-ui/src/body-composition.tsx` | currently listed as hunkwise, but wholly untracked |
| `packages/product-ui/src/personalization-intelligence.tsx` | currently listed as hunkwise, but wholly untracked |

### 5.4 OPTIONAL_TEST_ONLY

These are not runtime dependencies. They are required for the stated coverage,
but not for production compilation.

- `lib/adaptiveTrainingServer.test.ts`
- `lib/trainingAdaptationServer.test.ts`
- `lib/bodyTrainingTruthServer.test.ts`
- `lib/bodyCompositionServer.test.ts`
- `packages/core/src/adaptive-training.test.ts`
- `packages/core/src/training-profile.test.ts`
- `packages/core/src/training-adaptation-event.test.ts`
- `packages/core/src/body-composition.test.ts`
- `packages/product-ui/src/overlay-stack.test.ts`
- `lib/bodyCompositionAdaptiveTrainingMigration.test.ts`
- `lib/trainingAdaptationEventMigration.test.ts`
- `mobile/src/personalizationApi.test.ts`
- `lib/ai/usagePolicy.test.ts`
- `packages/core/src/offline-queue.test.ts`
- `packages/product-ui/src/coach-integration.test.ts`
- `packages/product-ui/src/personalization-intelligence.test.ts`

### 5.5 ALREADY_IN_HEAD

No staging is needed for the resolved symbols in these existing modules:

- `packages/core/src/day-key.ts`
- existing Intelligence, analytics, health, entitlement, formatting, and
  expenditure primitives exported by Core
- `lib/nativeCors.ts`
- `lib/serverAuth.ts`
- `lib/supabaseAdmin.ts`
- existing recovery and expenditure server functions
- `lib/rateLimit.ts` (`consumeRouteQuota`)
- existing starter-plan and shared foundation components

Current unrelated modifications in an `ALREADY_IN_HEAD` file are not part of
the closure merely because a candidate imports an unchanged HEAD symbol.

### 5.6 UNRELATED

- `package.json` and `package-lock.json`: current changes are QA Android scripts,
  version/security work, and transitive pins; Intelligence needs no new npm
  dependency.
- broad new contact, community, onboarding, body, and training exports in
  `packages/core/src/index.ts` and `packages/product-ui/src/index.ts` that are
  not used by the selected Intelligence symbols.
- provider-output-safety changes when the Coach connector is narrowed to only
  the reviewed grounded-retrieval hunks.

### 5.7 DEFER_GROUP

- `packages/product-ui/src/body-training-ui.test.ts`: fully untracked and
  broader than the reviewed Body accessibility delta; it inspects adaptive
  training, web/mobile Training, profile loading, plan start, and tokens.
- the Body Composition part of group `I` until the broader Body/Training UI
  receives owner review.
- Training setup routes and UI reachability not represented by direct source
  imports. They are semantic runtime prerequisites and must not be silently
  pulled into an Intelligence commit.

## 6. Direct and transitive dependency result

The direct missing source prerequisites are:

1. `lib/adaptiveTrainingServer.ts`
2. `lib/trainingAdaptationServer.ts`
3. `packages/core/src/adaptive-training.ts`
4. `packages/core/src/training-adaptation-event.ts`
5. `lib/bodyTrainingTruthServer.ts`
6. `packages/core/src/body-composition.ts`
7. `lib/bodyCompositionServer.ts`
8. `packages/core/src/training-profile.ts`
9. `packages/core/src/personalization.ts`

Required transitive integration then reaches the offline contracts and queue,
Coach connector, live-replan/workout materialization callers, overlay stack,
body/training schema prerequisites, mixed barrels, mobile entry points, and the
optional focused tests listed above. The exact Option A delta is 42 previously
unlisted paths plus four current hunkwise entries that must be promoted to
whole-file treatment.

## 7. Training dependency analysis

| File | Edge and purpose | HEAD equivalent | Whole-file assessment | Coverage |
|---|---|---|---|---|
| `packages/core/src/adaptive-training.ts` | runtime plan rules and `AdaptiveTrainingPlan`; also provides `NutritionPhase` type | No | individually coherent; graph not closed | paired Core test |
| `lib/adaptiveTrainingServer.ts` | runtime plan snapshot loading/materialization | No | individually coherent; needs schema/profile | paired server test |
| `lib/trainingAdaptationServer.ts` | runtime event persistence, load, apply error handling | No | individually coherent; needs event schema and Intelligence | paired server test |
| `packages/core/src/training-adaptation-event.ts` | runtime constants and persisted event type | No | coherent; requires adaptive plan type | paired Core test |
| `packages/core/src/training-profile.ts` | profile model and onboarding conversion | No | coherent; currently coupled to personalization | paired Core test |
| `lib/bodyTrainingTruthServer.ts` | bootstrap body/training truth | No | coherent but belongs to broader body/training scope | paired server test |
| `packages/core/src/index.ts` | public exports | Existing barrel only | mixed; select only Intelligence exports | root import/type tests |
| `packages/core/src/contracts.ts` | Product Truth and offline operation contracts | Partial | mixed; hunk review required | contract/queue tests |
| `lib/liveReplan.ts` | invokes materialization after supported outcomes | No equivalent hook | mixed integration hunk | live-replan tests |
| `lib/workoutApi.ts` | invokes materialization after workout finish | No equivalent hook | mixed with broader Training work | workout/materialization tests |

Why the files are present:

- Confirmation needs the exact plan/event version it applies; a plain UI type
  is insufficient.
- Materialization needs server-authoritative profile and Training outcome data.
- `NutritionPhase` is only a type for exercise-intelligence/materialization,
  but currently lives in the broad adaptive-training module.
- `AdaptiveTrainingPlan` is a type and validation boundary needed at runtime by
  server persistence.

The implementation preserves confirmation and safety boundaries:

- permanent changes require user confirmation;
- pain/warning guards remain explicit;
- no diagnosis or medical treatment claim is introduced;
- calorie targets are not changed by Training adaptation;
- server operations are account-, environment-, version-, and idempotency-
  scoped.

The listed Training source files are individually reviewable and content-safe,
but the **Training group is not closure-safe** because of the type cycle,
schema prerequisites, mixed callers, and incomplete standalone reachability.

## 8. Body Composition whole-file review

Git state: both files are entirely untracked.

| File | Lines | SHA-256 | Review |
|---|---:|---|---|
| `packages/product-ui/src/body-composition.tsx` | 182 | `17EC1EBF08584DE8A92C99037A1510AA0909DB856A4C797BB61D302348DA78C4` | coherent presentation; no direct API, billing, secret, photo inference, diagnosis, or automatic target mutation |
| `packages/product-ui/src/body-training-ui.test.ts` | 87 | `23E4B0FDB5A4DABA0207FD689A74AE2818FF2C95DF3C08882608787E6B27E299` | broader cross-feature Training/body test, not limited to the reviewed accessibility change |

Result: **NOT_SAFE_FOR_WHOLE_FILE_APPROVAL** as a pair. The source is safe in
isolation, but its associated test expands into unreviewed Body/Training UI.
Git cannot use an external backup to turn either untracked file into a hunkwise
candidate. Defer this part of group `I`; keep the tested local fix uncommitted.

## 9. Personalization whole-file review

Git state: both files are entirely untracked.

| File | Lines | SHA-256 |
|---|---:|---|
| `packages/product-ui/src/personalization-intelligence.tsx` | 495 | `533B2768A700398EF0373BC60A626C1220F95AACBF3D052DAB551B6530D563CA` |
| `packages/product-ui/src/personalization-intelligence.test.ts` | 77 | `0CA3CD8B11BA61D6D171D205ACE2FC497056AB8D3F286BA1B4C955AD0C7BDC2C` |

Result: **WHOLE_FILE_SAFE** for the complete Intelligence presentation scope,
subject to owner approval of the full files. The pair coherently covers the
personalization toggle, correction/forget/reset/export controls, evidence,
exercise profiles, server-confirmed progression apply/replay/revert, stable
request IDs, DE/EN/TR copy, and accessible modal behavior. It contains no API
contract implementation, schema, billing, secret, or private fixture.

The pair depends on the overlay stack, shared overlays, CSS, and integration
hunks. It is not hunkwise-stageable merely because an external backup can show
the accessibility delta.

## 10. Barrel audit

`packages/core/src/index.ts` currently mixes Intelligence exports with new
body, contact, community, personal-plan, Training, and product-refresh exports.
Only the symbols owned by the approved Intelligence declarations are required.

`packages/product-ui/src/index.ts` currently mixes personalization with
onboarding, community, body, Training, toast, post-workout, and overlay exports.
Only the approved Intelligence/personalization exports are required.

TypeScript checker symbol ownership was used to map root imports to their
declaration files and avoid treating every barrel export as a dependency.
Narrowing selected export hunks is behavior-preserving. Switching callers to
new package subpaths is not assumed safe because that would create a new public
package contract requiring separate review.

## 11. Package and lockfile audit

No new npm dependency is required. React, Next.js, Zod, icon libraries,
Supabase, Node crypto/performance, and the test stack already exist in `HEAD`.

- `package.json`: current changes are unrelated QA Android scripts and version
  or security work. Classification: `UNRELATED`.
- `package-lock.json`: current changes are unrelated Next/security transitive
  updates. Classification: `UNRELATED`.

No package or lockfile hunk belongs in the Intelligence closure.

## 12. Migration review

| Artifact | Result |
|---|---|
| Canonical main migration | `supabase/migrations/20260804212243_kryvio_intelligence_v1.sql` |
| Main migration SHA-256 | `18D3F2FA5A61F268F1042EBD891409CB663007FD32146FE08116D97FCB36F448` - PASS |
| Prompt path `20260808120000_kryvio_intelligence_v1.sql` | MISSING; not the canonical repository path |
| Knowledge index migration | `supabase/migrations/20260808160000_kryvio_knowledge_user_scope_index.sql` |
| Knowledge index SHA-256 | `D64FD2B5532D376F12F29021039C4BF59FBFDE9C8B6DF7D84C6BF21D8AA6E006` - PASS |

The main migration audit found 46,038 bytes, nine expected tables, five
expected functions, and zero policy violations. The index audit found 323
bytes and zero policy violations.

Group `F` passed SQL audit, focused test, and TypeScript in an external
`HEAD + F` reconstruction. It is nevertheless **not independently closed**:
`kryvio_knowledge_entries` does not exist in `HEAD` and is created only by the
main Intelligence migration. `F` may follow `A`; it may not precede it.
No remote action was performed.

## 13. Build simulations and test evidence

| Scope | Result |
|---|---|
| Current dirty tree focused Intelligence/connector tests | 47/47 files, 363/363 tests PASS |
| Current dirty tree full suite | 224/224 files, 1,250/1,250 tests PASS |
| Root TypeScript | PASS |
| Mobile TypeScript | PASS |
| External `HEAD + F` focused test | 1/1 PASS |
| External `HEAD + F` migration audit | PASS |
| External `HEAD + F` TypeScript | PASS |
| External `HEAD + G` focused tests | 2/2 files, 10/10 PASS |
| External `HEAD + G` TypeScript | PASS |

The full dirty tree being green proves the combined workspace, not any proposed
commit group. External simulations establish that `G` is independently closed
and that `F` compiles/tests but still lacks its target table in `HEAD`.
Reconstructing `A-E`, `H-J` without the newly identified whole and mixed files
would intentionally produce an incomplete graph, so no false pass is claimed.

## 14. Security and privacy review

The raw Option A dependency delta was scanned for secrets, private paths, real
emails, tokens, project URLs/refs, Health values, user fixtures, screenshots,
logs, Production-only configuration, service-role values, and medical claims.

| Finding | Count |
|---|---:|
| Secret values | 0 |
| Real email addresses | 0 |
| Project URLs or full refs | 0 |
| Private filesystem paths | 0 |
| Sensitive log payloads | 0 |
| Health/user fixture values | 0 |
| Private screenshots | 0 |
| Medical claims | 0 |

One password-pattern hit in `mobile/src/App.tsx` was a localized form label and
ordinary variable, not a credential. SQL `service_role` matches are role names
and grants, not keys. Diagnosis matches are negative safety assertions or
diagnostic identifiers, not medical claims. Production remained unchanged.

## 15. Owner strategies

Exactly one of the following three strategies requires a new owner decision.

### Option A - Expand allowlist

Approve the full reviewed closure. This is technically possible but not
recommended until the Body/Training pair receives broader owner review and the
Core cycle is accepted or separately resolved.

**New whole-file paths (23):**

1. `lib/adaptiveTrainingServer.ts`
2. `lib/adaptiveTrainingServer.test.ts`
3. `lib/trainingAdaptationServer.ts`
4. `lib/trainingAdaptationServer.test.ts`
5. `lib/bodyTrainingTruthServer.ts`
6. `lib/bodyTrainingTruthServer.test.ts`
7. `lib/bodyCompositionServer.ts`
8. `lib/bodyCompositionServer.test.ts`
9. `packages/core/src/adaptive-training.ts`
10. `packages/core/src/adaptive-training.test.ts`
11. `packages/core/src/training-profile.ts`
12. `packages/core/src/training-profile.test.ts`
13. `packages/core/src/training-adaptation-event.ts`
14. `packages/core/src/training-adaptation-event.test.ts`
15. `packages/core/src/body-composition.ts`
16. `packages/core/src/body-composition.test.ts`
17. `packages/product-ui/src/overlay-stack.ts`
18. `packages/product-ui/src/overlay-stack.test.ts`
19. `supabase/migrations/20260731120000_body_composition_adaptive_training.sql`
20. `supabase/migrations/20260801234110_training_adaptation_event_runtime.sql`
21. `lib/bodyCompositionAdaptiveTrainingMigration.test.ts`
22. `lib/trainingAdaptationEventMigration.test.ts`
23. `mobile/src/personalizationApi.test.ts`

**Current hunkwise entries that must be promoted to whole-file (4):**

1. `packages/product-ui/src/body-composition.tsx`
2. `packages/product-ui/src/body-training-ui.test.ts`
3. `packages/product-ui/src/personalization-intelligence.tsx`
4. `packages/product-ui/src/personalization-intelligence.test.ts`

The Body pair is not currently recommended for whole-file approval. Promotion
is listed here only to make Option A's true Git semantics explicit.

**New hunkwise paths (19):**

1. `lib/ai/usagePolicy.ts`
2. `lib/ai/usagePolicy.test.ts`
3. `packages/core/src/contracts.ts`
4. `packages/core/src/offline-queue.ts`
5. `packages/core/src/offline-queue.test.ts`
6. `packages/core/src/personalization.ts`
7. `packages/product-ui/src/overlays.tsx`
8. `packages/product-ui/src/tokens.css`
9. `mobile/src/offline.ts`
10. `app/api/ai/coach/route.ts`
11. `components/screens/AiScreen.tsx`
12. `components/screens/ProfileScreen.tsx`
13. `lib/ai/contracts.ts`
14. `lib/liveReplan.ts`
15. `lib/workoutApi.ts`
16. `mobile/src/App.tsx`
17. `packages/product-ui/src/coach-copy.ts`
18. `packages/product-ui/src/coach-experience.tsx`
19. `packages/product-ui/src/coach-integration.test.ts`

Path-to-proof mapping:

| Dependency set | Why Option A needs it | Direct proof |
|---|---|---|
| `adaptiveTrainingServer*`, `adaptive-training*`, `training-profile*` | resolve and validate the canonical adaptive plan snapshot | their paired server/Core tests |
| `trainingAdaptationServer*`, `training-adaptation-event*` | persist, reload, replay, and scope confirmed adaptation events | paired server/Core tests and event migration test |
| `bodyTrainingTruthServer*`, `bodyCompositionServer*`, `body-composition*` | satisfy the current mixed bootstrap body/training truth imports | paired server/Core tests and body schema migration test |
| `overlay-stack*`, `overlays.tsx`, `tokens.css` | provide focus-safe modal behavior used by the approved personalization UI | overlay and personalization component tests |
| the two prerequisite SQL migrations and audit tests | provide body/profile/event tables, RPCs, uniqueness, grants, and RLS expected by server code | migration contract tests |
| `usagePolicy*` | resolve an account/environment-safe runtime policy | paired policy test |
| `contracts.ts`, `offline-queue*`, `mobile/src/offline.ts`, `mobile/src/personalizationApi.test.ts` | compile and enforce confirmation queue identity, terminal errors, and replay behavior | Core queue, mobile API, and integrity tests |
| Coach route/contracts/screens/copy/experience files | expose the grounded canonical decision without creating a second model | Coach integration and route contract tests |
| `liveReplan.ts`, `workoutApi.ts` | invoke materialization after supported real outcomes | live-replan, workout, and materialization tests |
| `ProfileScreen.tsx`, `mobile/src/App.tsx`, personalization files | make the reviewed personalization controls reachable on web/mobile | personalization, profile, mobile navigation, and accessibility tests |

The 1,250-test full suite is the regression gate. Additional commit groups
would be needed for Training profile/schema, runtime materialization, Coach
integration, shared offline contracts, overlay infrastructure, and the mixed
bootstrap connector.

Revised raw totals:

- whole-file: **130** (`103 + 23 + 4 promotions`);
- hunkwise: **42** (`27 - 4 promotions + 19`);
- total allowlisted: **172**;
- excluded: **280** (`452 - 172`).

### Option B - Narrow dependency graph

Recommended. Implement only after a separate owner authorization because these
are source changes, not review-only actions.

1. Move or re-export `NutritionPhase` from a neutral contract module; update
   exercise-intelligence/materialization while preserving the public export.
2. Split canonical Training profile types from the onboarding adapter so Core
   contracts do not depend on `personalization.ts`.
3. Extract the minimal `AdaptiveTrainingPlan` snapshot contract/parser from
   `adaptiveTrainingServer.ts`, independent of onboarding/body modules.
4. Split confirmation persistence/load/error handling from broad
   `trainingAdaptationServer.ts`; leave post-workout materialization in the
   Training-owned group.
5. Select only Intelligence exports in both package barrels. Do not introduce
   new package subpaths without explicit public-contract review.
6. Split group `H` into pure parallel bootstrap/timing changes and defer body,
   adaptive, and materialization additions.
7. Treat Personalization UI as a whole-file feature and defer the Body A11y
   pair.
8. Preserve behavior and compatibility re-exports; do not duplicate types or
   delete required imports merely to satisfy Git scope.

Risk: contract movement can break public imports or serialization if done
carelessly. Required proof: zero relevant SCCs; Core barrel/type tests;
focused 363 tests; full 1,250 tests; root/mobile TypeScript; route/server/queue
tests; and external `HEAD + group` simulations for every proposed commit.

### Option C - Defer blocked groups

Commit only groups already proven self-contained:

- `G - perf(privacy): paginate complete account exports`
- `K - docs(intelligence): record complete technical closure`

Defer `A-F` and `H-J`. In particular, do not include the knowledge index before
the main schema, Training dependency expansion, Body whole-file pair, offline
confirmation, bootstrap materialization, or tests that target absent code.

## 16. Exact owner approval delta

No allowlist is changed by this review. A future owner instruction must choose
one of the three options above:

- Option A: explicitly approve 23 new whole files, four promotions, and 19 new
  hunkwise paths, including the stated Body/Training risk;
- Option B: authorize the eight narrowly scoped dependency-boundary changes
  and a new closure/test review afterward;
- Option C: authorize only groups `G` and `K`, leaving all blocked work local.

The recommended approval is **Option B** because it resolves the real Core
cycle, separates bootstrap performance from product expansion, and avoids
granting a broad Body/Training allowlist solely to close Intelligence commits.

## 17. Final report and residual risk

1. Git baseline: verified at the HEAD and counts above.
2. Index state: empty.
3. Current whole-file paths: 103.
4. Current hunkwise paths: 27.
5. Current exclusions: 322.
6. Proposed groups: 11.
7. Dependency-closed groups: 2 (`G`, `K`).
8. Not dependency-closed: 9 (`A-F`, `H-J`).
9. Missing direct dependencies: nine source prerequisites listed in section 6.
10. Missing transitive dependencies: offline, Coach, runtime callers, overlays,
    schema prerequisites, barrels, mobile integration, and tests.
11. Training files required: adaptive plan/profile/event server and Core files.
12. Training files safe: individually coherent source and paired tests; no
    whole Training group approval follows from that fact.
13. Training files mixed: contracts, personalization, barrels, bootstrap,
    live-replan, workout API, and mobile integration.
14. Body Composition Git state: two fully untracked files.
15. Body Composition whole-file safe: **NO** as a pair.
16. Personalization Git state: two fully untracked files.
17. Personalization whole-file safe: **YES**, subject to full-file approval.
18. Barrel coupling: broad exports create false closure and should be narrowed.
19. Package dependencies: no additions required.
20. Lockfile: no Intelligence hunk required.
21. Migration group independently closed: **NO**; index requires main schema.
22. Privacy group independently closed: **YES**.
23. Bootstrap group independently closed: **NO**.
24. Knowledge group independently closed: **NO**.
25. Offline group independently closed: **NO**.
26. Confirmation group independently closed: **NO**.
27. Accessibility group independently closed: **NO**.
28. Option A exact paths: section 15.
29. Option B exact changes: section 15.
30. Option C exact deferrals: section 15.
31. Recommended option: **B - Narrow dependency graph**.
32. Proposed raw whole-file total after Option A: 130.
33. Proposed raw hunkwise total after Option A: 42.
34. Proposed exclusions after Option A: 280.
35. Secret scan: PASS, zero secret values.
36. Privacy scan: PASS, zero private data artifacts.
37. Production unchanged: PASS.
38. Git index empty: PASS.
39. Commit created: NO.
40. Push performed: NO.
41. Final verdict: **DEPENDENCY CLOSURE REVIEW COMPLETE — SAFE IMPORT
    NARROWING RECOMMENDED**.

Residual risks are the unresolved Core SCC, schema ordering, server-domain
coupling, mixed bootstrap scope, and unreviewed Body/Training UI pair. No group
may be marked closed based solely on the currently green combined dirty tree.

## Hard stop

Stop for owner decision. Do not stage, commit, push, deploy, apply migrations,
modify Production, or rewrite implementation under this review authorization.
