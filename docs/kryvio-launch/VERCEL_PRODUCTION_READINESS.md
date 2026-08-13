# Vercel Production Readiness

## Read-only live audit

| Item | Current state |
| --- | --- |
| Project | existing Kryvio Next.js project |
| Source release branch | `main`; Vercel project API currently exposes no active Git link |
| Framework / build | Next.js; `npm run build`; `.next` output |
| Public stable URL | [kryvio-v24-adaptive-i18n.vercel.app](https://kryvio-v24-adaptive-i18n.vercel.app) returned HTTP 200 during audit |
| Current public behavior | Closed Beta / invite-only |
| Custom domain | none |
| Deployment protection | `all_except_custom_domains` at audit time |
| Production vs Preview data projects | distinct |
| Latest deployed source | older than current `main` and this launch candidate |
| Deployment performed here | no |

## Source posture

- Production middleware blocks `/debug`, `/developer` and `/launch`.
- QA test-clock behavior is Preview-only and requires an expected Preview project match.
- Production builds now require explicit target, Supabase project, public HTTPS origin, release mode, public key role, service key role and QA-overlay state.
- CSP, HSTS, frame denial, content-type protection, referrer policy and restricted permissions headers are configured.
- Public 404, route error and global error pages do not expose stack traces.
- `/api/system/health` reports only API/database status and timestamp, with a bounded dependency timeout and no-store response.
- Closed Beta is non-indexable; sitemap/indexing becomes active only for `public_beta` or `paid`.

## Blocking configuration gaps

1. Add and review the complete Production environment contract in Vercel.
2. Completed: Production Supabase schema upgraded through the exact owner-approved forward migration.
3. Provide professionally reviewed operator/legal values before public or paid mode.
4. Verify public support role-address delivery and ownership.
5. Configure exact Production Auth Site URL and callback allowlist.
6. Select monitoring/alert ownership; no error-monitoring provider is currently active.
7. Keep Stripe billing Production gate disabled until Web lifecycle E2E passes. Google Play is outside this Web-only block and remains unchanged.

## Local Production runtime evidence

The final local Production-equivalent smoke verified enforcing CSP/HSTS/security headers, public 200 routes, public 404 handling, internal route blocking, robots/sitemap generation and a privacy-safe degraded health response. The initially missing runtime environment correctly failed the public legal guard with 500; after adding ignored synthetic operator fields, public pages rendered. This demonstrates the intended fail-closed behavior and does not substitute for Vercel Production configuration or deployment.

## Domain decision

A custom domain is not technically required for a first closed/public web beta: the Vercel origin serves HTTPS and can host legal/auth callback URLs. A custom domain is strongly recommended for OAuth consent branding, role email, stable Play links and user trust. DNS purchase or mutation remains an owner decision.

## Deployment verdict

`BLOCKED — OWNER APPROVAL AND PRODUCTION CONFIGURATION REQUIRED`

No Production deployment, alias change or DNS mutation was performed.
