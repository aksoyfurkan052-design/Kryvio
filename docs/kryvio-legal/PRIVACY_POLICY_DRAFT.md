# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Privacy Policy Draft

The localized runtime policy is at `/datenschutz` and in the offline mobile legal reader. This document records the required review structure and technical facts; it is not a final privacy notice.

## 1. Controller and privacy contact

Load the controller from public legal configuration. `privacy@kryvio.app` is a role-address placeholder whose forwarding and owner must be verified. Do not publish a private address that has not been approved for public disclosure.

## 2. Scope and terminology

Cover web, Android, account APIs, closed-beta feedback, connected Health data, billing foundations, and support. Distinguish anonymous, pseudonymous, account-linked, health, inferred, temporary, and local-only processing. Kryvio does not currently claim anonymization.

## 3. Account and authentication

Process email, account ID, configured OAuth identity, locale, time zone, MFA/session metadata, and profile display data for sign-in, security, and account separation. Passwords and access/refresh tokens are not included in product analytics or privacy exports.

## 4. Profile, body, goals, and onboarding

Explain age gate, body inputs, weight and goal data, activity/training preferences, dietary pattern, allergies, equipment, routine, target calculations, and starter-plan generation. Exact legal basis: `REVIEW_REQUIRED`.

## 5. Nutrition, barcode, food databases, and images

Meals, food references, portions, macros/micros, barcode, source/quality, recipes, corrections, and confirmed scan results are account-linked. Open Food Facts and optional USDA requests are external lookups. Selected meal images are validated and re-encoded for analysis and are not retained as photos in Kryvio history; infrastructure/provider transient retention must still be verified.

## 6. Training and body check-in

Plans, exercises, sets, reps, weight, RPE/RIR, notes, PRs, body regions, soreness, stiffness, pain, fatigue, intensity, comments, and conservative safety dispositions support tracking and confirmed adjustments. These data may be health-related. Kryvio does not diagnose.

## 7. Health Connect and other Health sources

Android declares read permissions only for the listed supported types. Permission is requested by the OS and separate in-app health/wearable consent is withdrawable. Kryvio sends derived daily summaries, source, freshness, and diagnostics to the account backend; raw continuous wearable records are not intended to be stored server-side. Consent withdrawal invokes deletion of wearable-derived records. Exact scope and deletion must be E2E verified.

## 8. Recovery, Readiness, Intelligence, and automated processing

Describe deterministic readiness ranges, confidence, coverage, baselines, recommendations, evidence, daily decisions, weekly reviews, and proposed plan adjustments. Missing values are not fabricated. Recommendations support wellness/fitness decisions and require confirmation for changes. Explain meaningful logic and user controls without exposing security-sensitive implementation details. Legal classification and Article 22 analysis: `REVIEW_REQUIRED`.

## 9. Coach and AI providers

Server-built context may contain account nutrition, training, recovery, and goal data needed for the requested feature. Model output explains structured, precomputed facts and may be inaccurate. Model/provider list is configuration-dependent. Code requests no prompt training and can require zero-data-retention, but contractual availability for each provider must be verified before use.

## 10. Supplements and notifications

Routine names, user-entered amounts/units, time, and taken/skipped status are account-linked; reminders are scheduled locally. No dosing or medical recommendation is implied. Notification content should avoid unnecessary health details on the lock screen.

## 11. Support and feedback

Closed-beta feedback may include category, message, platform/version/route/locale, account ID, and optional private screenshot. Users must be told not to send passwords, full payment data, or unnecessary sensitive health details. Support retention and email provider are unresolved.

## 12. Product analytics

Analytics starts only after a separate opt-in. PostHog has autocapture/session recording disabled. Vercel Analytics is rendered only after consent. Pageview URLs exclude query strings. A strict property allowlist excludes health, body, nutrition, image, search, prompt, check-in, and free-text values. Provider region, retention, DPA, and IP handling remain `REVIEW_REQUIRED`.

## 13. Crash reporting and operational logs

No dedicated Sentry/Crashlytics/Bugsnag SDK was found. Hosting/server logs and service-only rate/usage events still exist. They must not receive health payloads, images, Coach text, access tokens, or secrets. Platform log retention is unresolved.

## 14. Billing

Google Play or optional Stripe may process purchase and subscription data. Kryvio stores product/plan/status and server-verification metadata; raw purchase tokens are service-only and excluded from export. Production billing is disabled. Financial/legal retention and provider-controller roles need review.

## 15. Hosting, database, recipients, regions, and transfers

Use `PROCESSOR_INVENTORY.md` and the runtime active-provider list. Supabase and Vercel are core. Optional AI Gateway/model providers, PostHog, Vercel Analytics, Stripe, USDA, and Google Play depend on configuration. Do not state region, adequacy, SCC, DPA, or subprocessor conclusions until verified.

## 16. Retention and deletion

Do not publish invented periods. Current account deletion removes the Auth user, cascade-linked account rows, private feedback files, billing events, and invite bindings. Provider logs, backups, support email, and statutory billing records require separate procedures. See `RETENTION_SCHEDULE.md`.

## 17. Security and data minimization

Describe access controls, RLS, authenticated APIs, encrypted transport, server-only secrets, Android secure storage, backup/cleartext restrictions, image validation, rate limits, idempotency, and least-privilege intent without guaranteeing absolute security.

## 18. User choices and rights

Users can edit data, withdraw optional analytics/health/wearable choices, revoke OS permissions, export account data, and request/delete the account. Identity verification may be required. Explain access, rectification, erasure, restriction, portability, objection, withdrawal, and complaint rights only in legally reviewed form. Official Austrian guidance: [data subject rights](https://dsb.gv.at/rechte-pflichten/ihre-rechte-als-betroffene-person) and [complaint procedure](https://dsb.gv.at/eingabe-an-die-dsb/beschwerde).

## 19. Minors, changes, and version

Closed beta is intended for adults aged 18+. Material document changes are versioned and can trigger renewed acceptance. The runtime draft exposes its version and publication date.

