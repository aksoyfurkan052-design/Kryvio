# Kryvio V47 Repository Audit

Audit date: 2026-07-17

## Baseline

- Web: Next.js 15 App Router, React 19, TypeScript 5.8.
- Native: Capacitor 8 with a locally bundled Vite/React application.
- Data and auth: Supabase Auth, Postgres, RLS and Storage.
- Hosting and server APIs: Vercel Functions through Next.js route handlers.
- AI: Vercel AI SDK/Gateway with Zod validation and deterministic fallbacks.
- Billing: Stripe server routes exist for web test mode. Google Play Billing is not yet connected.
- Shared packages: `@kryvio/core` and `@kryvio/product-ui`.
- State: web `FitCoreProvider`; native bootstrap/local state plus platform adapters and offline queue.
- Localization: DE/EN/TR with English as the required fallback. A number of direct strings and legacy encoding defects remain.
- Analytics: Vercel Analytics and privacy-filtered product events. Health values, food text and coach text must never be event properties.

Verified baseline before V47 changes:

- 49 Vitest files, 200 tests passing.
- Root TypeScript check passing.
- ESLint passing with `--quiet`.
- Next production build passing.
- Mobile Vite build passing; largest JavaScript chunk below 500 KB.

The downloaded workspace is not a valid Git checkout. File-level changes therefore cannot be protected by Git status or committed from this copy.

## Architecture Findings

### Strengths

- Recovery calculation is deterministic and separated from AI wording.
- Health ingestion stores daily summaries rather than raw Health Connect records.
- Critical server routes use authenticated Supabase sessions and shared request guards.
- Existing models cover recovery ranges, data freshness, nutrition, health diagnostics, onboarding, supplements and analytics.
- Root web navigation already matches Today, Nutrition, Training, Recovery and Coach.
- Meal, workout, check-in and health workflows already have server APIs.
- RLS exists for current public-domain tables and critical subscription writes are server-only.

### Structural Debt

- `mobile/src/App.tsx` and `components/providers/FitCoreProvider.tsx` are large orchestration modules.
- Web and native still contain parallel screen logic and duplicated copy.
- Capabilities describe only a small subset of actual product behavior.
- AI limits are defined inconsistently in AI server code, rewards and database defaults.
- Weekly review is a simple count summary rather than an evidence-backed domain object.
- Recommendation prioritization is embedded in daily-decision construction.
- No Play Billing client or server verification exists.
- Billing-provider state is Stripe-specific in the current subscription model.
- Hardcoded surface colors and compatibility aliases remain in screen CSS.
- Direct locale branching and mojibake strings remain in app-shell and native code.

## Feature Inventory

| Feature | Current source | Tier today | Persistence | Main states | Tests | V47 blocker |
| --- | --- | --- | --- | --- | --- | --- |
| Daily Decision | recovery/check-in/meals/workouts | signed-in | `daily_decisions` | ready, missing data, safety stop | recovery/daily decision tests | ranking is not reusable |
| Recovery | Health summaries + check-in | Ultra UI | `recovery_daily_states` | range, confidence, stale, missing | recovery tests | baseline entity not persisted |
| Health Connect | native plugin | Pro/Ultra | daily summaries + device status | granted, partial, denied, stale, error | health adapter tests | physical-device QA required |
| Nutrition tracking | meal APIs | signed-in | `meals` | loaded, empty, offline, error | nutrition/meal tests | native parity incomplete |
| Barcode | Open Food Facts + local matches | gated | confirmed meal | scan, freeze, review, not found | barcode/food tests | camera E2E required |
| AI Food Scan | AI Gateway + reconciliation | gated | confirmed result only | image quality, analyze, clarify, review | AI/food tests | provider credentials/cost |
| Cookbook | recipe catalog/API | Pro | recipes/favorites | preview, locked, detail | recipe tests | final asset audit |
| Training plans | workout APIs | signed-in | `workout_templates` | list, edit, duplicate, favorite | workout tests | native view depth |
| Workout session | workout APIs/offline queue | signed-in | `workouts` | active, paused, completed | training/API tests | restore E2E required |
| Body check-in | recovery check-in | Pro target | `daily_checkins` | select, detail, safety, result | safety/body map tests | account/device E2E |
| Coach | server context + AI Gateway | Ultra target | messages/proposals | briefing, answer, fallback, proposal | AI/coach tests | shared native home |
| Supplements | supplement APIs + local notifications | Pro | routines/logs | planned, taken, skipped | supplement tests | notification E2E |
| Analytics | aggregated API | basic/Ultra depth | derived | 7d/30d/90d, partial, empty | analytics tests | weekly intelligence model |
| Legal gate | local copy + acceptance API | all | `legal_acceptances` | required, accepted, mismatch | legal route/build | final operator review |
| Stripe | server checkout/webhook/portal | web test only | `subscriptions`, events | locked/test/error | route/build coverage | production intentionally locked |
| Play Billing | none | Android test target | none | unavailable | none | console products + service account |

## Security and Privacy

- API secrets remain server-only.
- Health raw records stay on-device; server receives daily summaries.
- Food images are processed transiently and must not be persisted or logged.
- Subscription and AI-usage mutation is server-only.
- New intelligence and billing tables must use explicit grants plus RLS; RLS alone is not sufficient.
- Purchase tokens must never be exposed through the Data API or returned by bootstrap.
- Production payments remain locked until legal and store configuration is complete.

## Primary Risks

1. A full rewrite of native screens would regress working Health and camera flows. V47 migrates incrementally.
2. Persisted recommendation rows can become stale. Every row therefore needs inputs, version and expiry metadata.
3. Google Play receipts cannot be trusted on-device. Vercel must verify and acknowledge them.
4. Sparse Health data can create misleading insights. Missing evidence must reduce confidence rather than introduce default values.
5. Monolithic provider extraction has high blast radius. Controllers are introduced behind existing APIs before UI ownership moves.
