# Public Launch Gap Matrix

| Area | Source status | External/runtime gap | Required owner evidence | Launch effect |
| --- | --- | --- | --- | --- |
| Production schema | exact additive migration, static audit, PostgreSQL 18 apply/reapply, RLS/A-B/export/index evidence PASS | migration not applied to Production | exact owner approval by path/version/hash/bytes, then controlled apply/verification | blocks public and paid |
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

## Release levels

- Closed Beta: feasible after stable remote target, signed private artifact, auth/support/privacy and no P0/P1.
- Public Web: source foundation prepared; blocked by Production migration apply, env, auth, legal/support/delete/monitoring/backup gates.
- Paid Web: all public gates plus Stripe lifecycle, ordering, products/prices and support.
- Google Play paid: all public gates plus signing, Internal Testing, declarations and Play lifecycle.
