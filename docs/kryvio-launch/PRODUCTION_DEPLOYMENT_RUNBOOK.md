# Production Deployment Runbook

This runbook is preparation only. Every Production mutation, migration, deployment, DNS/OAuth change and paid activation requires its own explicit owner approval.

Current schema status: version `20260813152724` was applied and remotely verified on 2026-08-13. This does not authorize the environment, Auth, deployment, traffic, billing, DNS, or account-delete steps below.

## 1. Preflight

1. Freeze an exact reviewed commit and record branch, full SHA, clean worktree and dependency lock hash.
2. Confirm the CLI, Vercel project, Supabase host, Auth project and public origin all resolve to Production and are distinct from Preview.
3. Confirm legal operator values and support/privacy/security/billing mailboxes have owner and professional approval.
4. Confirm Production billing flags remain disabled and no unapproved price/product mapping is present.
5. Run tests, typecheck, lint, audits, Production/Preview builds, mobile builds, Capacitor sync and Android release build.
6. Scan the candidate for secrets, QA credentials, full private project references, logs, screenshots, APK/AAB and environment files.

## 2. Backup and recovery gate

1. Confirm provider backup coverage and retention with the owner.
2. Take a schema-only export and record current migration history read-only.
3. Verify the owner can restore database and required private Storage objects in a disposable environment.
4. Assign an incident commander and establish a change window.

## 3. Environment configuration

1. Add the variables from `PRODUCTION_ENVIRONMENT_MATRIX.md` to the Production scope only.
2. Review names/presence without printing values.
3. Confirm Production refs are not Preview refs; QA overlay/test clock/instrumentation are disabled.
4. Confirm public HTTPS app/site origins match, Auth redirects are exact and server secrets are not client-prefixed.
5. Keep Stripe/Google Production enable flags disabled.

## 4. Schema migration

1. Generate and owner-review one additive forward migration from current Production to the required app contract.
2. Complete disposable database dry run and two-account RLS tests.
3. Record canonical LF hash, object diff, conflict prechecks and forward-fix plan.
4. Obtain separate explicit owner approval naming the exact migration and hash.
5. Apply only that migration to Production; stop on any target/hash/history mismatch.
6. Verify remote history, tables, constraints, indexes, grants, RLS, functions, triggers and application contracts.

## 5. Build and deploy

1. Build with `KRYVIO_BUILD_TARGET=production`, `VERCEL_ENV=production`, the expected Production ref, approved release mode and QA overlay disabled.
2. Verify the Production graph omits QA/debug diagnostics and internal routes are middleware-blocked.
3. Create a Vercel deployment without promoting traffic.
4. Obtain explicit owner approval before assigning the Production alias.
5. Promote only the reviewed SHA and record deployment ID/time.

## 6. Production smoke

- Landing, signup, login, Google OAuth, confirmation and password recovery.
- Onboarding, Today, Nutrition, Training, Recovery, Coach, Account, Membership, Devices and Settings.
- Privacy, Terms, Imprint, Health/AI, Support, export and logout.
- 404/global error, offline/reconnect, expired session and dependency outage.
- `/api/system/health` returns healthy/degraded without secrets.
- Internal routes return 404; CSP/security headers enforce; no Preview markers or QA requests.
- Account Delete is tested only after its separate owner approval.

## 7. Rollback

1. Disable public/paid release gates and billing entry points first.
2. Roll back Vercel only to a schema-compatible deployment.
3. Do not rewrite migration history or run destructive rollback SQL under pressure.
4. Use a separately reviewed forward fix for schema defects.
5. Reconcile provider billing state server-side after outages; never grant from cached client claims.
6. Preserve incident evidence without Health, meal, body, token or payment payloads.

## Approval stops

`PRODUCTION MIGRATION COMPLETE`

`OWNER APPROVAL REQUIRED FOR FIRST PRODUCTION DEPLOYMENT`

`OWNER APPROVAL REQUIRED FOR PUBLIC TRAFFIC PROMOTION`

## Next Web-only owner package

### A. Vercel Production environment checklist

1. Review `PRODUCTION_ENVIRONMENT_MATRIX.md` by variable name and scope without printing values.
2. Confirm the Supabase URL/Auth host, expected project class, site/app origins, release mode, server-only keys, and disabled billing flags are Production-specific and not Preview.
3. Confirm no secret uses a `NEXT_PUBLIC_*` or `VITE_*` prefix and QA overlay/test-clock/instrumentation flags are absent or disabled.
4. Stop for owner review before saving any Production value.

### B. Production Auth checklist

1. Review exact Site URL and redirect allowlist for Web and approved Capacitor callbacks.
2. Configure the separate Production Google OAuth client and verified consent branding only after owner approval.
3. Verify mail sender, confirmation, recovery, expiry, CAPTCHA/abuse posture, and leaked-password protection.
4. Prepare disposable synthetic Production A/B identities outside Git; account deletion remains separately gated.

### C. First non-promoted deployment checklist

1. Reconfirm a clean reviewed commit, Production build target, environment presence, migration version, graph exclusions, and rollback compatibility.
2. Create a Vercel Production deployment without assigning or promoting the public alias.
3. Record deployment ID, source SHA, build result, graph result, and security headers without exposing environment values.
4. Stop for explicit owner traffic-promotion approval.

### D. Production smoke matrix

- Public/auth/legal/support routes, signup/login/Google/recovery/session/logout.
- Onboarding, Today, Nutrition, Training, Recovery, Coach, Account, Membership, Devices, Settings, export, offline/error handling.
- A/B account and environment isolation with approved synthetic identities.
- Health endpoint, CSP/security headers, internal-route 404s, logs without secrets or health data.
- No account delete, payment, DNS, or store action without its own approval.

### E. Rollback matrix

- Build failure: retain current alias and record evidence.
- Runtime failure before promotion: discard the non-promoted deployment.
- Runtime failure after a later approved promotion: restore only a schema-compatible prior deployment and disable public/paid gates first.
- Schema defect: no history rewrite or destructive rollback; prepare a separately reviewed forward fix.
- Auth/provider outage: preserve session safety, disable affected entry points, and avoid local entitlement or account workarounds.
