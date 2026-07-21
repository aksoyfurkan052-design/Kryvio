# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# App Protection and Security Posture

Kryvio cannot be made “unhackable”. The goal is layered risk reduction, account isolation, least privilege, secure failure, monitoring, and incident response. This document records code-backed controls and gaps; it is not a penetration-test report or certification.

## Implemented controls

### Web and API

- Mandatory Terms, Privacy and Health/AI acceptance is written atomically through the service-role-only `accept_legal_documents` function. The active gate cannot be committed without its matching versioned audit records.
- Authenticated server APIs use bearer validation; owner operations require MFA/AAL2 where configured.
- Shared API validation covers allowed methods, content type, payload size, origin/native CORS rules, idempotency keys, trace IDs, and rate limits for protected flows.
- AI usage quotas are server-side and event-backed; client counters cannot grant entitlement.
- Billing entitlements are server-side; Google purchase tokens are verified server-side and stored only as hashes in service-only tables.
- Supabase tables use RLS and explicit grants; sensitive mutation paths are service-only.
- Nonce-based CSP: report-only outside production, enforced in production; HSTS, `nosniff`, frame denial, referrer and permissions policies configured.
- Production blocks debug/developer/launch routes in middleware; `/api/env-check` is production-disabled by its route contract.
- Secrets and API keys are server environment values, not intentional client configuration.
- Upload/scan endpoints enforce size/content type and image signature; meal images are re-encoded and metadata-stripped before model analysis.
- Analytics is opt-in; pageview query strings and sensitive property keys are excluded.
- Privacy export recursively redacts token, credential, password, key, and provider-event fields.
- Account deletion requires recent authentication and explicit confirmation.

### Android

- `android:allowBackup="false"`, `fullBackupContent="false"`, and data-extraction rules exclude all app domains from cloud backup/device transfer.
- `usesCleartextTraffic="false"` plus network security configuration.
- Session and account-sensitive queues use the secure storage adapter; offline queues are account-bound and fail closed when secure storage is unavailable.
- Atomic logout invalidates in-memory state before asynchronous cleanup and removes queues, retries, account preferences, notifications, temporary files, and sessions.
- FileProvider is non-exported and limited to `cache/kryvio-camera/`.
- Release builds use R8 minification and resource shrinking.
- Health Connect declares read permissions only; write and unrelated medical permissions are explicitly removed.
- PKCE, transaction nonce, App Links, and strict deep-link routing are present in the auth/navigation architecture.

## Gaps and external verification

| Area | Gap | Required action |
| --- | --- | --- |
| Remote schema | Latest legal migration/RLS not applied in this pass | Apply additive migration, inspect grants, run two-account isolation and direct-write attempts |
| Penetration testing | No independent security assessment recorded | Threat-model, dependency scan, API abuse tests, authenticated penetration test before public/paid release |
| App attestation | Play Integrity/App Attest not integrated | Product/security decision; use risk-based signals, never as sole control |
| Root/tamper | No aggressive blocking | Keep non-blocking/risk-based unless threat evidence justifies change |
| Admin access | Operational roles and review cadence not documented | Enforce least privilege, MFA, access reviews, break-glass and audit trail |
| Secrets | Rotation evidence absent | Inventory owner, scope, expiry and rotation; rotate any exposed key; never log values |
| Incidents | No tested incident runbook | Define severity, containment, processor contacts, evidence retention, notification assessment and user communication |
| Backups | Restore and deletion behavior unverified | Test restore, access controls, recovery objectives, and deletion propagation |
| Logging | Provider retention/access not configured in repo | Set retention and redact payloads; alert on auth, abuse, billing and deletion failures without health content |
| Account protection | Password policy/leaked-password setting depends on Supabase console/plan | Verify dashboard settings, session revocation, recovery, OAuth, MFA, brute-force controls |
| Google Play | Purchase, pending, refund, restore, RTDN and acknowledgement not physically proven | Internal Testing E2E with server logs and two accounts |
| Device QA | No phone currently connected | Re-run install, secure-storage, logout/delete, camera, deep-link, Health and backup checks when available |

## Operational principles

- Never log Health payloads, meal images, Coach messages, body concerns, access tokens, purchase tokens, or raw prompts.
- Support never requests passwords, MFA codes, complete payment-card data, or unnecessary health details.
- Keep security contacts separate from public support; no bug-bounty promise without an operated program.
- Use account-scoped identifiers only where necessary; prefer opaque trace IDs in operational logs.
- Every sensitive write must be authenticated, authorized, size-bounded, idempotent where replay matters, and validated server-side.
- Do not rely on minification, hidden routes, client checks, or root detection as primary protection.

## Recommended verification commands/processes

- `npm audit --omit=dev` plus lockfile/dependency review.
- Full unit/type/lint/web/mobile/Capacitor/Gradle gates.
- Android release manifest/AAB inspection for permissions, backup, cleartext, exported components, secrets, and debug flags.
- RLS tests with two users plus direct Data API manipulation attempts.
- Replayed idempotency keys and concurrent quota/billing requests.
- Image signature, oversized payload, pixel bomb, prompt injection, provider timeout/failure, and malformed output tests.
- Session revoke, recent-auth delete, MFA, OAuth PKCE, and manipulated deep-link tests.
