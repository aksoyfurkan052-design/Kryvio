# Kryvio Build Week Repository Audit

Audit time: 2026-07-21 12:44 CEST  
Scope: local working copy only  
Auditor: Codex, with human release decisions reserved to the project owner

## Executive Result

The codebase is a substantial closed-beta product rather than a hackathon prototype. It contains working web and Capacitor applications, shared domain and product-UI packages, 34 ordered Supabase migrations, 50+ API route handlers, Android Health Connect integration, structured AI flows, and a large automated test suite.

Submission readiness is nevertheless blocked by provenance and access evidence:

1. The outer working directory has an empty `.git` directory. Git reports that neither the outer nor nested application directory is a repository.
2. Branch, remote, commit history, tracked/untracked state, and Build Week commit boundaries cannot be proven from this checkout.
3. GitHub CLI is not installed, and unauthenticated remote inspection did not return private-repository evidence.
4. GPT-5.6 model use is not independently visible in repository or task metadata available to this audit.
5. Private judge credentials, repository invitations, the `/feedback` Session ID, and a public YouTube URL are not present.

No Git history was modified, reconstructed, or backdated.

## Official Submission Boundary

The official rules define the Submission Period as **July 13, 2026 at 9:00 AM PT through July 21, 2026 at 5:00 PM PT**. Existing projects are eligible only for meaningful extensions made after the start, with clear dated evidence.

- [Official Rules](https://openai.devpost.com/rules)
- [Build Week overview](https://openai.com/build-week/)

## Repository Location and Metadata

| Item | Finding |
| --- | --- |
| Outer directory | `C:\Users\aksoy\Downloads\kryvio-v24-adaptive-i18n` |
| Application directory | `C:\Users\aksoy\Downloads\kryvio-v24-adaptive-i18n\kryvio-v24-adaptive-i18n` |
| Outer `.git` | Directory exists but contains no Git metadata |
| Nested `.git` | Not present |
| `git status` | FAIL: not a Git repository |
| Branch | BLOCKED |
| Remote | BLOCKED |
| Commit history | BLOCKED |
| Tracked/untracked files | BLOCKED |
| Intended repository URL | `https://github.com/aksoyfurkan052-design/Kryvio` |
| Repository visibility/access | Not verified locally |

The app directory is the operational project root for npm commands. The outer directory should not be uploaded wholesale because it contains a populated `.env.local` and tool-specific folders.

## Stack

| Area | Implementation |
| --- | --- |
| Language | TypeScript, SQL, Kotlin/Java/Gradle generated/native Android layers |
| Web | Next.js 15.5.19 App Router, React 19.1 |
| Mobile | Capacitor 8.4, Vite 8, React 19 |
| Shared domain | npm workspace `packages/core` |
| Shared UI | npm workspace `packages/product-ui` |
| Styling | Tailwind CSS, shared CSS tokens, component CSS |
| Backend | Next.js route handlers on Vercel |
| Database/Auth/Storage | Supabase Postgres, Auth, Storage, RLS |
| AI | Vercel AI SDK 6, AI Gateway, Zod structured output |
| Food sources | Local Kryvio references, Open Food Facts, USDA FoodData Central when configured |
| Health | Android Health Connect via `@capgo/capacitor-health` |
| Barcode | ML Kit Capacitor plugin on Android; ZXing browser support on web |
| Billing | Stripe server routes in test mode; Google Play verification/restore/RTDN contracts |
| Analytics | Consent-gated PostHog and optional Vercel Analytics with property allowlisting |
| Tests | Vitest, TypeScript, ESLint, Next build, Vite build, Capacitor sync, Gradle |
| CI | Manual `native-beta.yml` workflow for Android/iOS beta artifacts |

## Project Inventory

| Area | File count observed | Notes |
| --- | ---: | --- |
| `app` | 103 | Pages and route handlers |
| `components` | 47 | Web screens, providers, overlays, demo, UI |
| `lib` | 127 | API, auth, AI, nutrition, intelligence, privacy, storage helpers |
| `packages` | 95 | Shared core and product UI, including tests |
| `mobile/src` | 39 | Capacitor shell, native adapters, secure storage, retry and tests |
| `supabase/migrations` | 34 | Ordered migrations through legal/privacy protection |
| `docs` | 73 before this pass | Product, audit, legal, QA, and release evidence |

Large remaining maintenance hotspots are documented in `docs/kryvio-wow/RELEASE_BLOCKERS.md`, especially `mobile/src/App.tsx`, `components/providers/FitCoreProvider.tsx`, and incomplete web/native presentation parity.

## Architecture and Data Flow

1. Supabase Auth creates the session; server route handlers verify bearer tokens and, where required, MFA assurance.
2. `/api/app/bootstrap` returns `BootstrapPayloadV8`, whose `truth` field is the canonical daily state.
3. Shared core modules calculate deterministic readiness, nutrition, recommendations, entitlements, safety, and trust metadata.
4. Shared product-UI view models render Today, Recovery, evidence, readiness, legal, calibration, and nutrition components.
5. Check-in, meal, workout, Health sync, and supplement events trigger bounded intelligence refreshes rather than independent UI calculations.
6. AI receives server-built context and structured schemas. Nutrients, readiness, quotas, and state changes are not delegated to the language model.
7. Android platform adapters own camera, barcode, Health Connect, notifications, encrypted storage, app links, and billing bridges.

## Feature Truth

| Feature | Code status | Evidence status | Submission wording |
| --- | --- | --- | --- |
| Today daily decision | Implemented on web/mobile shared truth | Automated and prior Samsung evidence documented | May be shown with current data or honest missing-data state |
| Morning Briefing | Implemented with per-day receipts and skip | Automated and prior Samsung evidence documented | May be shown; do not claim new daily analysis when no refresh occurred |
| Recovery/readiness | Deterministic, confidence/freshness aware | Automated; newest meter APK not physically rechecked | May be shown; disclose current device-evidence boundary |
| Body Check-in | Implemented with safety rules | Automated; prior device flow exists | May be shown with synthetic judge data |
| Nutrition and meal logging | Implemented | Automated contracts; authenticated end-to-end still has open scenarios | Describe as beta, not error-free |
| Food Scan | Structured AI recognition and manual confirmation | Provider-dependent; real full save/reload path remains open | Show only if configured and successful during recording |
| Barcode | Product resolution and deterministic gram scaling | Prior device evidence; full persist path remains open | Show a known product and disclose source dependency |
| Workout tracking | Plans/sessions/sets/RPE/restore code exists | Full physical start-restore-finish golden path remains open | Do not claim complete session resilience until revalidated |
| Coach | Server context, safe fallback, confirmable actions | Text response and photo fallback previously observed; apply/reload action open | Show explanation; avoid claiming autonomous changes |
| Health Connect | Read permissions and per-signal diagnostics | Prior Samsung evidence; current device unavailable | Android-only and device/source dependent |
| Supplements | Routines, reminders, logs | Automated; notification cleanup physical QA open | May show routine UI; do not claim medical guidance |
| Billing | Server contracts and test-mode gates | Store purchase/restore not proven | Do not show as a working purchase flow |
| Legal/privacy | Local implementation and migration | Migration not applied remotely; legal review pending | Describe as implemented draft controls, not legal compliance |

## Commands

Run from the application directory on Windows:

| Purpose | Command |
| --- | --- |
| Install | `npm.cmd ci` |
| Web development | `npm.cmd run dev` |
| Unit/integration tests | `npm.cmd test` |
| Typecheck | `npm.cmd run typecheck` |
| Lint | `npm.cmd run lint -- --quiet` |
| Web build | `npm.cmd run build` |
| Mobile build | `npm.cmd run build --workspace mobile` |
| Capacitor sync | `npm.cmd run sync --workspace mobile` |
| Android debug | `mobile\android\gradlew.bat -p mobile\android assembleDebug` |
| Production dependency audit | `npm.cmd audit --omit=dev` |

There is no dedicated formatter, browser E2E, or repository-wide link-check script in `package.json`. Component and integration tests are implemented within the Vitest suite.

## Environment

The safe variable inventory is in `.env.example`. The main groups are:

- Supabase public browser/mobile configuration
- Supabase server-only service role
- site and API origins
- optional PostHog/Vercel analytics
- Turnstile and signing secrets
- Vercel AI Gateway models/fallbacks and optional key
- USDA food data
- Stripe test-mode products and webhook
- Google Play Internal Testing and RTDN
- public legal/operator configuration

The outer `.env.local` contains configured credentials and must never enter the repository. Values were not copied into this report.

## Build and Deployment

- Vercel uses `npm ci`, `npm run build`, and `.next`.
- The Android app is `com.kryvio.app`; cleartext traffic and backups are disabled.
- Android declares read-only Health Connect permissions for supported signals.
- The CI workflow can build beta artifacts and conditionally upload drafts, but CI status cannot be inspected without repository access.
- No deployment, production promotion, store release, or live migration was performed in this pass.

## Demo Options

1. `/demo` is a synthetic, non-persistent 60-second product explanation. It is useful for orientation but is not backend evidence.
2. The closed-beta app requires a private, non-admin judge account for a real test path.
3. Health Connect must be demonstrated on a compatible Android device; it is not required for the web judge path.

## Risks and Missing Evidence

### Submission blockers

- Recover or reclone Git history and produce commit evidence within the official period.
- Verify at least one material GPT-5.6 contribution with timestamped Codex evidence.
- Obtain the primary `/feedback` Session ID.
- Share the private repository with both required judging addresses.
- Provide private judge credentials or another unrestricted test path through the judging period.
- Record and publish a public YouTube video under three minutes with audio.

### Technical/demo risks

- Closed-beta invite and legal gates make a fresh judge account non-trivial.
- Live AI requires provider configuration and quota availability.
- Latest local migration is not deployed.
- Newest Android builds are not physically installed because the test phone is unavailable.
- 543 local image/video artifacts and many UI XML/log files may contain private device or account data and must remain excluded.
- One legacy debug APK exists under `artifacts` and must not be committed.

### Release risks unrelated to hackathon submission

- Two-account isolation and destructive delete require dedicated QA accounts.
- Play Billing purchase/restore remains unverified.
- Final operator information and professional legal review are missing.
- Public and paid release remain no-go according to `docs/kryvio-wow/RELEASE_BLOCKERS.md`.

## Audit Conclusion

The product is technically substantial and locally testable, but the local checkout cannot prove the exact work eligible for Build Week judging. Repository provenance must be restored before submission. The generated submission copy must also be reviewed in the developer's own voice, as recommended by the official Devpost update.

