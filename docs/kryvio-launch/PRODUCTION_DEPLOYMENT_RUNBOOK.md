# Production Deployment Runbook

This runbook is preparation only. Every Production mutation, migration, deployment, DNS/OAuth change and paid activation requires its own explicit owner approval.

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

`OWNER APPROVAL REQUIRED FOR PRODUCTION MIGRATION`

`OWNER APPROVAL REQUIRED FOR FIRST PRODUCTION DEPLOYMENT`

`OWNER APPROVAL REQUIRED FOR PUBLIC TRAFFIC PROMOTION`
