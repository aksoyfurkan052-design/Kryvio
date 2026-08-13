# Kryvio

Kryvio is a connected fitness system that combines nutrition, training, recovery, health data, and body check-ins to prepare, adapt, and explain the user's day.

- **Build Week track:** Apps for Your Life
- **Product stage:** Invite-only closed beta
- **Web demo:** [kryvio-v24-adaptive-i18n.vercel.app](https://kryvio-v24-adaptive-i18n.vercel.app)
- **Submission evidence:** [docs/build-week](docs/build-week/REPOSITORY_AUDIT.md)

> The deployed URL is an existing closed-beta build. This repository contains newer local work that has not been promoted as part of this submission-preparation pass.

> Production schema status: the exact owner-approved additive Web migration `20260813152724` was applied and remotely verified on 2026-08-13. No Web deployment, traffic promotion, Auth configuration, billing activation, DNS change, or account deletion was performed. See [Production migration results](docs/kryvio-launch/PRODUCTION_MIGRATION_APPLY_RESULTS.md).

## Problem

Fitness products often present nutrition, training, recovery, and wearable data as separate dashboards. Users still have to decide which number matters, whether the data is current, and what to do next.

## Solution

Kryvio turns available signals into one explainable daily decision. Today prioritizes the next action, Recovery explains the current state and missing evidence, Body Check-in adds subjective context, and food or workout updates can trigger a deterministic replan. AI is used for constrained recognition and language, while readiness, nutrient totals, quotas, safety rules, and plan changes remain deterministic and user-confirmed.

## Key Features

- **One Daily Decision:** Today presents one prioritized action with its reason, freshness, and an evidence view rather than a wall of unrelated metrics.
- **Morning Briefing:** A time-aware, dismissible briefing uses the same product-truth snapshot as Today and Recovery. It does not fabricate preparation steps or delay access with fake progress.
- **Recovery and readiness:** Sleep, HRV, resting heart rate, check-in data, and missing signals are shown with confidence and freshness. Missing data widens uncertainty instead of becoming a zero.
- **Nutrition tracking:** Meals, calorie and protein remainder, macro progress, micronutrient availability, recipes, and meal history share deterministic nutrient scaling.
- **Reviewable Food Scan:** The image flow identifies visible components, exposes uncertainty, asks at most one relevant hidden-ingredient question, and requires confirmation before saving.
- **Barcode lookup:** Product data is reconciled from configured food sources, scaled from per-100-gram references, and reviewed before a meal is created.
- **Body Check-in:** Users can record soreness, stiffness, fatigue, or pain by body region. Safety rules avoid diagnosis and suppress normal training optimization for configured red-flag states.
- **Training:** Plans, sessions, sets, RPE, timers, restore behavior, and controlled completion are represented in the current application, with adaptive changes remaining confirmable.
- **Action Coach:** The Coach starts from server-built context, and persistent actions require explicit user approval. A fresh generated-answer grounding mismatch remains a public-release gate, so no answer-consistency claim is approved yet.
- **Android Health Connect:** Android reads permitted sleep, HRV, resting heart rate, steps, active energy, weight, and exercise signals with per-signal diagnostics.
- **Supplements and reminders:** User-defined routines support local reminders and taken/skipped logs without dosage recommendations.
- **Privacy and account controls:** Versioned legal acceptance, consent controls, export, account deletion, analytics minimization, account-scoped queues, and secure mobile storage are implemented locally; legal review and destructive multi-account QA remain release gates.

## Architecture

| Layer | Implementation |
| --- | --- |
| Web | Next.js 15 App Router, React 19, TypeScript |
| Shared domain | `packages/core` for product truth, readiness, intelligence, entitlements, formatting, safety, and contracts |
| Shared product UI | `packages/product-ui` for Today, Recovery, evidence, calibration, legal, nutrition, and design-system components |
| Mobile | Capacitor 8, Vite, React, Android native adapters |
| Backend | Next.js route handlers on Vercel |
| Database and auth | Supabase Postgres, Auth, Storage, RLS, service-only mutations |
| AI | Vercel AI SDK and AI Gateway with structured Zod outputs and safe fallbacks |
| Health | Android Health Connect through `@capgo/capacitor-health` |
| Food data | Kryvio references, Open Food Facts, and USDA FoodData Central when configured |
| Billing | Stripe test-mode routes and Google Play Billing verification contracts; production purchasing is disabled |
| Testing | Vitest, TypeScript, ESLint, Next build, Vite mobile build, Capacitor sync, and Android Gradle build |

The canonical daily state is `BootstrapPayloadV8.truth`. UI components consume shared view models rather than recalculating readiness or recommendation priority.

## Build Week Disclosure

Kryvio existed before OpenAI Build Week. The official rules state that a pre-existing project is evaluated only on meaningful extensions made during the submission period, which ran from **July 13, 2026 at 9:00 AM PT** to **July 21, 2026 at 5:00 PM PT**.

The original working copy did not contain usable Git metadata. For submission preparation, the previously empty private GitHub repository was cloned into a clean sibling directory and populated only with the reviewed source snapshot. The resulting publication commit establishes when that snapshot was published, but it does not reconstruct earlier development history or prove which pre-existing changes were made during the official Build Week window. No file timestamp is presented as a substitute for commit history.

- [Before and during Build Week](docs/build-week/BEFORE_AND_DURING_BUILD_WEEK.md)
- [Commit evidence status](docs/build-week/COMMIT_EVIDENCE.md)
- [Official Build Week rules](https://openai.devpost.com/rules)

## How Codex and GPT-5.6 Were Used

Codex accelerated repository analysis, implementation review, test execution, privacy and secret auditing, documentation, and refactoring across the existing codebase. Product direction, safety boundaries, release decisions, acceptance of changes, and final claims remained human-controlled.

The Build Week rules require verifiable use of GPT-5.6. This working copy does **not** expose trustworthy model metadata for earlier Codex sessions, so the public submission must not claim a specific GPT-5.6 contribution until the developer verifies it using the primary Codex `/feedback` session evidence. See [GPT-5.6 and Codex usage](docs/build-week/GPT_5_6_AND_CODEX_USAGE.md).

## Prerequisites

- Node.js 24 (the CI workflow uses Node 24)
- npm
- A dedicated Supabase project for local or judge testing
- Android Studio with JDK 21 for Android builds
- Optional provider credentials for AI Gateway, USDA, Turnstile, Stripe test mode, or Google Play Internal Testing

## Setup

```powershell
git clone https://github.com/aksoyfurkan052-design/Kryvio.git
cd Kryvio
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000).

Populate only the values needed for the flow being tested. The app is closed-beta and expects a compatible Supabase schema. For local development, apply `supabase/schema.sql` and the ordered files in `supabase/migrations/` only to an isolated development or preview project. The separately approved Production migration is documented in the launch results; this setup command is not authorization for any additional live migration.

### Android

Create `mobile/.env.local` with the mobile variables documented in `.env.example`, then run:

```powershell
npm.cmd run build --workspace mobile
npm.cmd run sync --workspace mobile
npm.cmd run android --workspace mobile
```

For a local debug APK:

```powershell
mobile\android\gradlew.bat -p mobile\android assembleDebug
```

Health Connect is Android-only. A web browser cannot validate native permissions or device records.

## Environment Variables

The safe template is [.env.example](.env.example). It documents purpose and defaults without real credentials.

| Group | Required for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_*` | Web authentication and browser data access |
| `VITE_SUPABASE_*` | Capacitor authentication and data access |
| `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_URL`, `KRYVIO_API_URL` | Web/mobile routing and API origin |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only privileged operations |
| `AI_GATEWAY_*` | Live Coach and Food Scan AI instead of safe fallback |
| `USDA_FDC_API_KEY` | USDA food reference enrichment |
| `STRIPE_*` | Stripe test-mode catalog and webhook flows |
| `GOOGLE_PLAY_*` | Play Billing Internal Testing and RTDN verification |
| `KRYVIO_LEGAL_*` | Public operator information and release gate |
| `NEXT_PUBLIC_POSTHOG_*` | Optional consent-gated product analytics |

Never expose service-role, provider, signing, webhook, billing, or Turnstile secrets through `NEXT_PUBLIC_*` or `VITE_*` variables.

## Testing

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint -- --quiet
npm.cmd run build
npm.cmd run build --workspace mobile
npm.cmd run sync --workspace mobile
mobile\android\gradlew.bat -p mobile\android assembleDebug
npm.cmd audit --omit=dev
```

Current command evidence is recorded in [FINAL_TEST_EVIDENCE.md](docs/build-week/FINAL_TEST_EVIDENCE.md). Device-specific or authenticated claims are kept separate from automated tests.

## Demo Instructions

The fastest non-authenticated overview is `/demo`. It is explicitly synthetic, non-persistent, and intended only to explain the product flow; it is not evidence that backend persistence or AI providers are available.

For judging the working system, use the private test account supplied through Devpost testing instructions and follow [JUDGE_TEST_GUIDE.md](docs/build-week/JUDGE_TEST_GUIDE.md). Do not put credentials in this repository.

The reviewed RC1 submission package is indexed in
[Kryvio documentation](docs/kryvio-wow/DOCUMENTATION_INDEX.md). Key publication
documents are the [final submission draft](docs/kryvio-wow/DEVPOST_SUBMISSION_FINAL.md),
[public claims matrix](docs/kryvio-wow/KRYVIO_PUBLIC_CLAIMS_MATRIX.md),
[rules check](docs/kryvio-wow/KRYVIO_DEVPOST_RULES_CHECK.md) and
[media manifest](docs/kryvio-wow/KRYVIO_DEVPOST_MEDIA_MANIFEST.md). These files
prepare owner review; they do not represent a public upload or Devpost edit.

## Limitations

- This is an invite-only closed beta, not a public production release. The Production schema is prepared, but the Vercel environment, Auth, legal/support, monitoring/backup, account-delete, deployment, and smoke gates remain open.
- The isolated Preview fixture and canonical demo path pass, but this does not
  authorize a Production deployment or public launch.
- Health Connect and native notification behavior require a compatible Android device.
- Live Coach and Food Scan require configured AI Gateway models and quotas; otherwise the product returns an explicit safe fallback.
- Play Billing purchases, restore, pending transactions, and grace-period behavior still require Internal Testing evidence.
- Destructive account deletion and two-account isolation require dedicated disposable QA accounts.
- Historical Git evidence from before the publication snapshot is unavailable, so commit-based Build Week attribution remains blocked for earlier work.
- A synthetic non-owner judge account exists in isolated Preview and its
  credentials remain outside Git; they still need to be supplied privately in
  authorized testing instructions.
- Eight public-safe screenshot candidates, a thumbnail and silent video drafts
  exist outside Git; owner narration/approval and a public YouTube demo remain
  open.
- Fresh Coach provider answers contradicted canonical workout/HRV state, so no
  generated-answer claim is approved for public media.
- Repository reviewer access, a `/feedback` Session ID, verified GPT-5.6
  evidence and confirmation that any post-deadline update is permitted remain
  Devpost gates.

## Safety

Kryvio is a wellness and fitness product, not a medical service. It does not diagnose disease or injury, does not guarantee that training is safe, and does not replace medical, therapeutic, nutrition, or other professional advice. AI food recognition and estimated portions must be reviewed by the user. No coach action or meal is applied automatically.

## License

All rights reserved. Access is provided solely for authorized closed-beta use, hackathon judging, and testing.
