# Security Public Release Audit

Status date: 2026-08-13. This covers the Web launch candidate only; no Production mutation or deployment occurred.

## Controls verified

| Control | Evidence | Status |
| --- | --- | --- |
| Environment isolation | optimized builds fail on target/ref/origin/QA/key-role mismatch | PASS |
| Auth identity | Supabase verified user; owner AAL2 contract | PASS in source; Production provider E2E open |
| Open redirect | internal allowlist; QA routes excluded | PASS |
| Entitlement authority | server subscription/invite/public-Free snapshot; no local unlock | PASS |
| CORS/origin | same-origin plus exact Capacitor origins; no credentialed wildcard | PASS |
| Request validation | method/content/size/idempotency/safe JSON helpers | PASS |
| Sensitive route limits | feedback, export, delete, checkout, and portal are DB-authoritative/fail closed | PASS in source/tests |
| Stripe webhook | raw signature; environment/livemode; service-only claim/finalize/apply; replay/provider-time/account checks | PASS in source/static/disposable DB |
| File upload | signature/pixel/size checks plus rotate/resize/JPEG re-encode/private storage | PASS |
| RLS/grants | all 22 new tables RLS enabled; service functions expose no client execution | PASS in PostgreSQL 18 dry run |
| Function hardening | resulting security definers use empty search path and qualified objects | PASS |
| Security headers | CSP, HSTS, frame denial, nosniff, referrer, permissions | PASS in Production-equivalent smoke |
| Debug/QA | QA API/debug routes absent from Production graph; internal pages runtime 404 | PASS |
| Logging/analytics | no health/body/meal values in product analytics | PASS by source review |
| Dependency audit | npm audit all/Production and dependency tree | PASS, 0 known vulnerabilities |
| Candidate secret scan | 83 Web candidate files, high-confidence patterns | PASS, 0 findings |

## Verification

- Independent committed-chain verification passed 208/208 test files and 1,152/1,152 tests. The broader dirty candidate's additional excluded Mobile test accounts for its 209/1,155 totals.
- Root TypeScript, shared Core Mobile TypeScript, and quiet ESLint passed.
- Production and Preview Next builds passed; each verified 13 graph manifests and 63 static pages.
- Migration first apply, idempotent reapply, RLS A/B isolation, Stripe ordering/replay/account conflict, quota environment isolation, high-volume export, and seven index-plan checks passed.
- `git diff --check`, Markdown links, candidate privacy scan, and commit allowlists passed.

## Remaining external risks

- The approved migration was applied once and passed remote RLS, grant, function, search-path, data-preservation, and query-plan verification. Production Auth and public runtime security E2E remain separate gates.
- Production Auth/OAuth/mail/CAPTCHA and callback E2E remain owner-controlled gates.
- Live Stripe products, webhook configuration, lifecycle E2E, tax/refund/legal configuration, and billing activation remain disabled.
- Error monitoring, alert ownership, retention, and backup restore rehearsal remain open.
- Supabase leaked-password protection requires an owner plan/cost decision.
- Destructive synthetic account-delete E2E requires separate explicit authorization.

## Verdict

`WEB SOURCE SECURITY PASS - PRODUCTION MIGRATION AND EXTERNAL OPERATIONS GATES REMAIN`
