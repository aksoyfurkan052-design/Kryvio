# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Processor and External-Service Inventory

This inventory is derived from package files, environment templates, server routes, and mobile configuration. Contractual role, controller/processor classification, region, transfer basis, DPA status, and retention remain `REVIEW_REQUIRED` unless explicitly verified by the operator.

| Service | Repository-backed use | Data that may be sent | Sensitive data | Activation / evidence | Open review items |
| --- | --- | --- | --- | --- | --- |
| Supabase | Authentication, Postgres, RLS, private feedback storage | Account identity; profile; nutrition; training; check-ins; daily Health summaries; recommendations; consent; billing metadata | Yes | `@supabase/supabase-js`, server/client modules, migrations | Project region, DPA, backups, subprocessors, deletion from backups, access roles |
| Vercel Hosting / Functions | Next.js hosting, APIs, middleware | Requests, account-scoped API payloads, operational metadata | Potentially | Next.js/Vercel configuration | Region, logs, retention, DPA, transfer basis, log redaction |
| Vercel AI Gateway and configured model providers | Coach, Food Scan, recipe and meal-feedback generation | Server-selected context; transient re-encoded meal image for image analysis; structured prompt data | Potentially health/nutrition data | `lib/ai/*`; only when model env values exist; `disallowPromptTraining`; optional ZDR requirement | Exact providers/models, region, provider terms, ZDR eligibility, no-training guarantee, retention |
| Open Food Facts | Barcode and food-reference lookup | Barcode/search request, locale/country | Normally no direct account identifier | Food search/barcode server modules | API terms, license/attribution, request logging, region |
| USDA FoodData Central | Optional food-reference lookup | Food search terms and selected reference IDs | Normally no direct account identifier | Only when `USDA_FDC_API_KEY` is configured | Key ownership, API terms, request logging, attribution |
| Google Health Connect | On-device health-data source | Permissions and reads occur through Android APIs; Kryvio sends derived daily summaries to its backend | Yes | `@capgo/capacitor-health`, read permissions in Android manifest | Health Apps declaration, exact permission justification, user-facing rationale, device E2E |
| Google Play Billing | Android subscription purchase and restore | Product ID, purchase token to Kryvio server, purchase state; server-side verification metadata | Financial/account metadata | Billing Client 9.1.0 and server verification routes; production disabled | Play Console setup, service account, RTDN, acknowledgement, retention, merchant disclosures |
| Stripe | Optional web test billing | Customer/payment/subscription metadata; no card data should transit Kryvio application code | Financial/account metadata | Server dependency and webhook routes; only when env configured; production disabled | Merchant setup, DPA, live-mode review, tax, portal/cancellation, retention |
| PostHog | Optional consent-gated product analytics | Approved operational event names and minimal allowlisted metadata | Health/nutrition/check-in text explicitly excluded | `posthog-js`; no autocapture or session recording; explicit opt-in | EU hosting verification, DPA, retention, IP handling, person-profile need |
| Vercel Web Analytics | Optional consent-gated aggregate analytics | Page/event metadata | Health values and user content excluded | Rendered only after opt-in and explicit env enablement | Documentation of processing role, region, retention |
| Google OAuth | Optional sign-in | OAuth identity and authentication metadata | Account data | Supabase OAuth redirect flow | Consent screen, scopes, privacy links, project ownership |
| Apple Health / HealthKit | Compatibility path only | Selected health types and derived summaries if used on iOS | Yes | Mobile adapter has iOS branch; not physically verified | Apple entitlement/configuration, policy, device testing |

## Not found as active integrations

- No Sentry, Crashlytics, Bugsnag, OneSignal, Intercom, Zendesk, or dedicated email SDK is present in current package manifests.
- Local Capacitor notifications are used; no remote push provider is proven active.
- GitHub is a development host concern, not a proven runtime recipient. Repository-access governance remains an operator responsibility.

## AI safeguards found in code

- Server-side model selection and schema validation.
- Provider option `disallowPromptTraining: true`.
- Zero-data-retention can be required by configuration; incompatible operation must fail rather than silently relax the requirement.
- Meal images are validated/re-encoded for analysis and are not stored in meal history.
- Deterministic nutrition, readiness, and entitlement decisions are not delegated to the language model.

These controls do not replace contractual verification of every configured downstream model provider.

