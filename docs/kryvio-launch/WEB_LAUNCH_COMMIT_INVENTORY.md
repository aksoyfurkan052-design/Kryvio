# Web Launch Commit Inventory

Baseline: `main` at `18f8ef78c60ef11635e884041fe2c0ca1bbc43fd`, matching `origin/main` at inventory start. Package manifests and lockfiles are unchanged.

## Candidate classification

Each changed or untracked path is classified once. Documentation added by this workblock is represented by the folder inventory below and remains subject to the final documentation allowlist.

### 1. Public Landing / SEO

- `app/layout.tsx`
- `app/page.tsx`
- `app/error.tsx`
- `app/global-error.tsx`
- `app/not-found.tsx`
- `app/robots.ts`
- `app/sitemap.ts`
- `components/landing/LandingPage.tsx`
- `components/screens/HomeScreen.tsx`
- `lib/publicRelease.ts`

### 2. Auth Web

- `app/onboarding/page.tsx`
- `lib/auth.ts`
- `lib/serverAuth.ts`

### 3. Account / Profile / Settings

- `app/api/privacy/account/route.ts`
- `app/api/privacy/export/route.ts`
- `lib/privacyData.ts`

### 4. Membership / Entitlements

- `app/api/billing/catalog/route.ts`

### 5. Stripe Web Billing

- `app/api/stripe/checkout/route.ts`
- `app/api/stripe/portal/route.ts`
- `app/api/stripe/webhook/route.ts`
- `lib/billing/stripeCore.ts`
- `lib/stripeServer.ts`

### 6. Public Legal / Support

- No standalone source delta. Existing routes are verified by smoke tests and documented gates.

### 7. Security / Headers / CORS

- `lib/intelligenceV1Server.ts` - import/export closure required by the Web type graph

### 8. Rate Limits

- `app/api/beta/feedback/route.ts`

### 9. File Upload

- `lib/imageUpload.ts`

### 10. Health Endpoint / Monitoring

- `app/api/system/health/route.ts`
- `lib/systemHealth.ts`

### 11. Vercel / Environment

- `scripts/build-environment.mjs`

### 12. Production Migration

- `supabase/migrations/20260813152724_production_web_launch_forward.sql`
- `scripts/production-forward-db-dry-run.mjs`

### 13. Tests

- `app/api/stripe/webhook/route.test.ts`
- `lib/auth.test.ts`
- `lib/beta.test.ts`
- `lib/billing/stripeCore.test.ts`
- `lib/imageUpload.test.ts`
- `lib/privacyData.test.ts`
- `lib/productionWebForwardMigration.test.ts`
- `lib/publicRelease.test.ts`
- `lib/systemHealth.test.ts`
- `packages/core/src/beta.test.ts`
- `scripts/build-environment.test.mjs`

### 14. Documentation

- Web-scoped files under `docs/kryvio-launch/`, excluding the three Android/store-only documents named below.

### 15. Mixed / Hunkwise

- `.env.example` - Web environment contract plus pre-existing Play template block
- `app/api/app/bootstrap/route.ts` - Web public access/catalog presentation in a shared API
- `lib/beta.ts` - Web release/Stripe gate with an explicitly preserved legacy Google Play branch
- `packages/core/src/beta.ts` - shared contract required by Web public access
- `packages/core/src/contracts.ts` - shared type required by Web public access
- `lib/billing/catalog.ts` - Stripe locale presentation in a provider-shared server module

These tracked files require staged-diff review. The new Google Play Production flag identified during review was removed from the Web candidate; the legacy Google Play enablement behavior is unchanged.

### 16. Excluded Android / Store

- `.github/workflows/native-beta.yml`
- `mobile/.env.example`
- `mobile/vite.config.ts`
- `mobile/scripts/build-environment.d.mts`
- `mobile/scripts/build-environment.mjs`
- `mobile/scripts/build-environment.test.mjs`
- `docs/kryvio-launch/ANDROID_SIGNING_FINAL_READINESS.md`
- `docs/kryvio-launch/GOOGLE_PLAY_INTERNAL_TESTING_RUNBOOK.md`
- `docs/kryvio-launch/DATA_SAFETY_HEALTH_FINAL_DRAFT.md`

### 17. Unrelated

- None accepted into the Web envelope.

### 18. Private / Unsafe

- None accepted. Environment files, credentials, account exports, private screenshots, logs, and raw provider responses are excluded by policy.

### 19. Generated / Build Output

- `.next/`, `mobile/dist/`, Android build output, APK/AAB files, coverage, local screenshots, temporary PostgreSQL runtime, and ignored smoke-test output are excluded.

## Dependency closure

The candidate import graph was resolved from 34 dirty Web source roots using runtime, type-only, relative, `@/`, and `@kryvio/core` imports.

| Measure | Result |
| --- | ---: |
| Resolved modules | 143 |
| Dirty modules in closure | 34 |
| Existing HEAD modules in closure | 109 |
| Strongly connected components | 142 |
| Cyclic SCCs | 1 |
| Unresolved local imports | 0 |
| Android edges | 0 |

The only cyclic SCC is the established pair `packages/core/src/contracts.ts` and `packages/core/src/entitlements.ts`. No new cycle is introduced.

## Whole-file allowlist

All paths in categories 1-14 are whole-file eligible except the six category-15 paths. Every untracked source/test/migration/document path requires a complete content review before staging.

## Hunkwise-only allowlist

Exactly the six paths in category 15. Staged content must contain only Web/public-access/Stripe/shared-contract closure and must preserve the existing Google Play behavior.

## Exclusion list

Exactly category 16 plus all category 18/19 classes. Package manifests, package lockfiles, local environment files, provider values, binaries, and remote data are not authorized.
