# Kryvio Devpost Submission Copy

> Draft for human review. The official Build Week update recommends using the developer's own voice rather than submitting AI-generated copy unchanged. Remove all `TODO` and verification notes before submission.

## Project Name

Kryvio

## Tagline

Kryvio connects nutrition, training, recovery, and body feedback to prepare and explain the user's next step.

## Category

Apps for Your Life

## Inspiration

I kept seeing the same problem in fitness apps: they collect useful information, but they separate it into nutrition, workout, and wearable dashboards. A user can know their calories, sleep, HRV, and training plan and still not know what matters today. I wanted Kryvio to reduce that interpretation work without hiding uncertainty or taking control away from the user.

## What It Does

Kryvio combines available nutrition, training, recovery, Health Connect, supplement, and body check-in data into one daily product state.

Today presents one prioritized next action. Recovery explains the current meaning, evidence, missing signals, freshness, and confidence. Morning Briefing prepares the same decision at the first meaningful open of the day. Body Check-in can add soreness or stiffness context, while conservative safety rules avoid diagnosis.

Food Scan identifies visible meal components and marks uncertainty. The user can correct portions and must confirm before a meal is saved. Barcode and food search use the same deterministic per-100-gram nutrient scaling. The Coach explains the current decision from server-built context and returns only confirmable actions.

Kryvio does not invent missing Health values, automatically apply AI changes, or claim medical certainty.

## How We Built It

The web app uses Next.js 15, React 19, and TypeScript. The Android app uses the same React product layer through Capacitor 8 and Vite, with native adapters for Health Connect, camera, barcode scanning, notifications, secure storage, deep links, and billing.

`packages/core` contains deterministic product truth, readiness, recommendation, nutrition, entitlement, safety, formatting, and trust contracts. `packages/product-ui` contains shared Today, Recovery, evidence, calibration, legal, and nutrition components. Supabase provides Postgres, Auth, Storage, and RLS. Next.js route handlers on Vercel perform authenticated server operations. Vercel AI SDK and AI Gateway provide structured AI outputs with schema validation and safe fallbacks.

## How Codex and GPT-5.6 Were Used

Codex was used throughout repository analysis, implementation review, refactoring, debugging, test generation and execution, security/privacy review, and documentation. It helped trace data across a large pre-existing codebase and align web and Android behavior around shared contracts.

The developer chose the product direction, set the one-daily-decision principle, defined safety and privacy boundaries, supplied device testing, rejected unsupported claims, and made final acceptance decisions.

**TODO VERIFIED MODEL EVIDENCE:** Add one precise paragraph describing the feature or engineering task completed with GPT-5.6, linked to the private `/feedback` session evidence. The current working copy does not expose trustworthy model metadata, so this claim must not be invented.

## Challenges

- Keeping Today, Recovery, and the Coach consistent without calculating recommendations independently in each screen.
- Handling missing, stale, denied, or partially available Health signals without showing fake zeros.
- Making Food Scan useful while treating the image and visible text as untrusted and keeping all estimates reviewable.
- Preserving account isolation across offline queues, retry storage, logout, and app restarts.
- Sharing a product truth between Next.js and Capacitor while retaining native platform capabilities.
- Distinguishing a large pre-existing project from work eligible for Build Week judging.

## Accomplishments

- A shared versioned product-truth contract used by Today and Recovery.
- A time-aware, skip-safe Morning Briefing with only real preparation steps.
- Meaning-first readiness with explicit confidence, freshness, and missing signals.
- Deterministic gram/nutrient scaling and review gates for food workflows.
- Conservative body check-in safety behavior and user-confirmed Coach actions.
- Account-scoped offline/retry storage and hardened logout behavior.
- A large automated test suite plus web, mobile, Capacitor, and Android build gates.

These are beta accomplishments, not a claim that public launch, billing, legal review, or every physical-device scenario is complete.

## What We Learned

The most useful fitness recommendation is not the one with the most metrics. It is the one that states what matters, explains why, identifies what is missing, and gives the user a reversible next action.

Technically, a language model works best here as a constrained recognizer and explanation layer. Readiness, nutrition, entitlements, quotas, safety, and state changes need deterministic contracts and testable server boundaries.

We also learned that provenance is part of product quality for a pre-existing hackathon project. Build Week claims need dated commits or timestamped sessions, not file timestamps.

## What's Next

- Restore and publish verifiable Build Week commit evidence.
- Complete the dedicated judge account and public demo video.
- Run two-account, account-deletion, and offline-replay tests with disposable QA accounts.
- Revalidate the newest APK on a physical Samsung.
- Finish Play Billing Internal Testing and restore flows.
- Apply the latest migration in preview, then complete legal/operator review before any public or paid release.

## Built With Tags

`next.js`, `react`, `typescript`, `capacitor`, `android`, `supabase`, `postgresql`, `vercel`, `vercel-ai-sdk`, `ai-gateway`, `zod`, `health-connect`, `open-food-facts`, `usda-fooddata-central`, `stripe`, `google-play-billing`, `vitest`, `eslint`, `vite`, `tailwind-css`

## Repository URL

https://github.com/aksoyfurkan052-design/Kryvio

## Demo URL

TODO_PUBLIC_YOUTUBE_URL

## Testing Instructions

Use the private judge account provided in Devpost. Open Today and review the single daily decision, then open Recovery and its Why view. Complete a synthetic Body Check-in, inspect Training, review Nutrition, test Food Scan or barcode if the provider is available, and ask the Coach why the main action was selected. Health Connect is optional and Android-only. The public `/demo` route is synthetic and non-persistent; it is orientation, not backend evidence.

Full guide: `docs/build-week/JUDGE_TEST_GUIDE.md`

## Existing Project Disclosure

Kryvio existed before OpenAI Build Week. Under the official rules, only meaningful extensions completed during the Submission Period are eligible for evaluation. This repository documents the intended boundary in `docs/build-week/BEFORE_AND_DURING_BUILD_WEEK.md`.

**Current evidence limitation:** the local checkout has an empty `.git` directory, so dated commit history must be recovered from the private remote before this disclosure is submission-ready.

## Safety and Limitations

Kryvio is for wellness and fitness purposes. It does not diagnose disease or injury and does not replace medical, nutrition, therapeutic, or other professional advice. Food and AI outputs may be inaccurate and require user review. Health availability depends on source permissions and freshness.

