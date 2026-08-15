# Public Launch Gap Matrix

## Current delta - 2026-08-15

| Area | Current result | Remaining gate |
| --- | --- | --- |
| Production environment | PASS | keep values owner-controlled and fail-closed |
| Google Auth | PARTIAL PASS | default Supabase project host remains user-visible; staged re-login must return to the same staged origin |
| Google branding | BLOCKED | accurate console branding, verified support contact, final public pages, and Google brand verification |
| Auth domain | BLOCKED BY OWNER COST DECISION | no owned domain evidenced; current Supabase Free plan has neither custom nor vanity-domain entitlement |
| Account golden path | PARTIAL PASS | retest local Body Composition and hydration fixes on replacement staging |
| Source parity | PASS | replacement protected candidate was built from exact reviewed `main` |
| Staged deployment | PASS WITH PROTECTION | candidate is `READY`; authenticated route smoke passed; canonical alias unchanged |
| Tests/builds | PASS | 212/212 files and 1,166/1,166 tests; TypeScript, ESLint, audits, and Vercel build pass |
| Legal/operator/support | BLOCKED | professional review and mailbox ownership/delivery evidence; configured brand-domain role mailboxes currently have no DNS/MX evidence |
| Monitoring/backup | BLOCKED | owner, alerts, and restore rehearsal |
| Account Delete | BLOCKED | separate destructive synthetic-account authorization |
| Traffic promotion | BLOCKED | all gates above, then separate owner approval |

The historical matrix below is retained for traceability.

| Area | Source status | External/runtime gap | Required owner evidence | Launch effect |
| --- | --- | --- | --- | --- |
| Production schema | exact additive migration applied once; remote history, 22-table structure, RLS/grants/functions, data preservation and 7/7 index plans PASS | mutating A/B browser/runtime proof waits for Production Auth synthetic identities | configure Production Auth, then run the approved synthetic smoke matrix | runtime gate; schema no longer blocks |
| Vercel environment | fail-closed build contract | live Production variables incomplete; deployed source is older | reviewed Production env presence and deploy approval | blocks public and paid |
| Auth | signup/login/PKCE/recovery source present | Production OAuth, mail and redirect E2E missing | configure exact Production providers and run E2E | blocks public |
| Legal/operator | routes and release guard present | operator facts/professional review absent | approved DE/EN/TR legal set and effective date | blocks public and paid |
| Support | role address configuration present | ownership, forwarding and response coverage unverified | delivery/reply test and named owners | blocks public and paid |
| Account deletion | hardened source and runbook | destructive disposable E2E not authorized | separate owner approval and recorded E2E | blocks public |
| Export | paginated/account-scoped source and 1,205-row disposable A/B proof PASS | Production-equivalent browser export remains after migration/Auth | synthetic Production verification after approved apply | runtime gate |
| Monitoring | privacy-safe health endpoint | uptime/error/billing alert owner absent | monitoring choice, alerts and escalation | blocks public operations |
| Backup/recovery | provider posture documented | restore rehearsal absent | backup tier and disposable restore evidence | blocks public operations |
| Stripe | hardened checkout/portal/webhook plus DB event claim/order/replay/account-conflict proof PASS | live catalog/webhook and lifecycle E2E absent | products/prices/legal/tax plus sandbox matrix | blocks paid web |
| Google Play Billing | server authority/runbook/guarded CI | products, service account, RTDN and Internal E2E absent | owner Play setup and lifecycle matrix | blocks paid Android |
| Android signing | no debug-key fallback | no owner upload key/Play App Signing | protected signing secrets and certificate review | blocks store |
| Store declarations | technical Data Safety/Health draft | owner/legal/store submission absent | final AAB audit and approved declarations | blocks store |
| Error monitoring | source errors are safe | no active provider/alerting | select free/paid posture and assign owner | blocks operational go-live |
| Supabase security | RLS/grants strong | leaked-password protection disabled; advisor/perf findings | cost decision and remediation review | risk gate |
| Data retention | draft reflects intent | automatic cleanup/verified lifecycle incomplete | approved retention schedule and implementation | legal/operations gate |
| Public URL/domain | Vercel HTTPS works | stable brand domain optional but useful | decide Vercel-only vs custom domain/mail | owner decision |

The replacement candidate closes source parity but not interactive OAuth E2E.
Its exact callback was not added to Production Auth, and no Google/Supabase
provider setting was changed.

For Google brand verification and removal of the random Supabase OAuth host, a
brand domain is no longer merely cosmetic: Google requires a verifiable owned
domain for public brand approval, and Supabase requires a custom or vanity
domain to change the Auth callback identity. See
`OAUTH_BRANDING_CURRENT_REQUIREMENTS.md`.

## Release levels

- Closed Beta: feasible after stable remote target, signed private artifact, auth/support/privacy and no P0/P1.
- Public Web: source and Production schema foundations prepared; blocked by Vercel environment, Auth, legal/support/delete/monitoring/backup and first-deployment gates.
- Paid Web: all public gates plus Stripe lifecycle, ordering, products/prices and support.
- Google Play paid: all public gates plus signing, Internal Testing, declarations and Play lifecycle.
