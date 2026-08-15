# Public Launch Master Audit

## Current staged Production truth - 2026-08-15

This section supersedes conflicting historical status lines below.

| Gate | Current result |
| --- | --- |
| Source chain | baseline `f1102703a6234426eed71fd6e3233d5de2f437c7`; Auth, Account-regression, and launch-documentation commits pushed normally to `main` |
| Tests | clean committed chain 211/211 files, 1,163/1,163 tests PASS; broader dirty worktree 212/212 and 1,166/1,166 due one excluded untracked Mobile test file |
| Typecheck / ESLint | PASS / PASS |
| Next Production / Preview | PASS / PASS; 63 static pages; 13 graph manifests each |
| Production environment | PASS - critical matrix complete, Closed Beta, Google-only, billing disabled |
| Initial staged Google login/session | PASS |
| Logout / Back protection | PASS / PASS |
| Final staged re-login | FAIL - redirected to canonical Production root |
| Account golden path | PARTIAL PASS - profile, locale, Today, Nutrition, Recovery, Coach, Training smoke, Membership, Devices, export |
| Body Composition | staged FAIL, local fix PASS by unit tests; replacement staging required |
| Hydration | staged warning, local contract fix PASS; replacement staging required |
| Runtime logs | latest 1,000 events: 0 5xx/errors/warnings/leak indicators |
| Traffic promotion | NOT PERFORMED and NOT READY |
| Production schema/billing/delete | unchanged / disabled / not executed |

Current verdict: `PRODUCTION CONFIGURATION PASS - STAGED DEPLOYMENT REVIEW REMAINS`.

See `STAGED_PRODUCTION_DEPLOYMENT_RESULTS.md`, `PRODUCTION_ACCOUNT_GOLDEN_PATH.md`, and `PRODUCTION_TRAFFIC_PROMOTION_READINESS.md`.

Status date: 2026-08-13. This report describes the locally reviewed source candidate and read-only provider state. It is not a deployment approval, legal opinion, store submission, or claim that external owner gates are complete.

## Current Web launch foundation truth

This section supersedes any conflicting historical line later in this document.

| Gate | Current result |
| --- | --- |
| Baseline | `main` / `origin/main` at `a417d90ac7efecd17a2f4a91f36a8ee2ba3c5be9`, 0/0 before documentation closure |
| Web foundation commit | `cfc0e10` - public release surface, auth/account/security/build environment |
| Stripe Web commit | `68bd7e4` - fail-closed catalog/checkout/portal/webhook ordering |
| Production schema commit | `e7592b2` - additive migration, static test, disposable DB harness |
| Documentation commits | `39ddc22` plus the current clean-chain evidence correction |
| Full committed-chain tests | 208/208 files, 1,152/1,152 tests - PASS |
| Root / Mobile TypeScript | PASS / PASS (shared Core contract only) |
| ESLint | PASS |
| npm audit all / Production | 0 / 0 known vulnerabilities |
| npm dependency tree | PASS |
| Next Production / Preview | PASS / PASS, 63 static pages, 13 graph manifests each |
| Production public smoke | public/auth/legal/support routes PASS; bounded degraded health response against deliberately unavailable synthetic DB |
| Production internal routes | `/developer`, `/launch`, `/debug`, `/api/env-check` return 404 at runtime; QA API/debug routes absent from Production graph |
| Production schema target | confirmed Production and distinct from Preview; exact migration applied once |
| Migration | `20260813152724`, 196,117 bytes, 5,139 LF lines, SHA-256 `48C683B2BCEDE2D273B08823EC7B9EAF8BA01AB53F5ED7B3890A5335A3D29525` |
| Disposable DB | PostgreSQL 18 first apply + idempotent reapply + RLS/A-B/Stripe/quota/account/export/index matrix PASS |
| Remote apply | PASS - history 35 to 36; 73 tables; 22/22 target structures; 7/7 index plans |
| Production mutation/deployment/billing/delete | exact approved migration only / none / disabled / not executed |

The Web source and Production schema foundations are ready for the next owner gate. Public traffic remains blocked until Production Auth, Vercel environment, legal/operator/support, monitoring/backup, account-delete, first-deployment, and smoke gates are completed.

The broader dirty candidate ran 209/209 files and 1,155/1,155 tests because it also contained one explicitly excluded untracked Mobile test file with three tests. The independent `npm ci` Web commit reconstruction is the authoritative release-chain count: 208/208 and 1,152/1,152.

## Candidate identity

| Item | Result |
| --- | --- |
| Branch | `main` |
| Baseline HEAD / `origin/main` | `18f8ef78c60ef11635e884041fe2c0ca1bbc43fd` |
| Baseline ahead / behind | `0 / 0` |
| Working state | clean fresh clone at start; launch changes intentionally uncommitted |
| Node / npm | `24.16.0` / `11.13.0` |
| Production mutation | none |

## Historical broad release audit

The following 82-point table predates the final Web migration/dry-run/commit closure. Preserve it as historical evidence; use the current section above where values conflict.

| # | Gate | Current evidence and status |
| ---: | --- | --- |
| 1 | Branch | `main` - PASS |
| 2 | HEAD | baseline remains `18f8ef78...`; no local commit - PASS |
| 3 | `origin/main` | matched baseline at clone time - PASS |
| 4 | Ahead/behind | `0/0` at baseline; final recheck required before any commit - PASS |
| 5 | Tests | 207/207 files, 1145/1145 tests - PASS |
| 6 | TypeScript | `npm run typecheck` - PASS |
| 7 | ESLint | quiet lint - PASS |
| 8 | Audit | npm audit full and production: zero known vulnerabilities - PASS |
| 9 | Web Production | optimized build and graph verification - PASS |
| 10 | Web Preview | optimized build and graph verification - PASS |
| 11 | Mobile Production | Vite build plus Capacitor Android/iOS sync - PASS with chunk/SPM warnings |
| 12 | Mobile QA | QA build plus Capacitor Android/iOS sync - PASS with same warnings |
| 13 | Android | Release APK/AAB and QA debug APK compile - PASS; release artifacts intentionally unsigned |
| 14 | Public Web URL readiness | source and local Production smoke pass; live URL still older Closed Beta - PARTIAL |
| 15 | Vercel readiness | project healthy and separated; Production env contract/deploy approval open - BLOCKED |
| 16 | Domain requirement | Vercel HTTPS origin technically sufficient; custom domain recommended, owner decision |
| 17 | Production env readiness | fail-closed source contract implemented; live variables incomplete - BLOCKED |
| 18 | Production DB readiness | RLS posture reviewed; schema is behind Preview - BLOCKED |
| 19 | Production migration gap | 22 Preview runtime tables plus related columns/functions/constraints - BLOCKED |
| 20 | Auth signup | source flow present; Production mail/captcha E2E open - PARTIAL |
| 21 | Login | source and Preview evidence present; public Production E2E open - PARTIAL |
| 22 | Google OAuth | PKCE/safe redirect present; Production OAuth owner config/E2E open - BLOCKED |
| 23 | Password recovery | source present; Production mail delivery/template E2E open - BLOCKED |
| 24 | Session persistence | automated/Preview evidence - PASS; Production E2E open |
| 25 | Logout | scoped cache/queue cleanup covered - PASS; public golden path open |
| 26 | Account page | implemented and audited - PARTIAL pending Production schema/golden path |
| 27 | Profile | implemented/localized - PARTIAL pending Production persistence E2E |
| 28 | Settings | implemented/localized - PARTIAL pending Production persistence E2E |
| 29 | Membership | central plan snapshot and provider catalog - PARTIAL; live billing disabled |
| 30 | Devices | permission/availability/freshness distinctions implemented - PARTIAL; device public E2E open |
| 31 | Privacy | public route exists; copy remains professional-review draft - BLOCKED FOR PUBLIC |
| 32 | Export | paginated/account-scoped source path - PARTIAL; high-volume Production-equivalent E2E open |
| 33 | Delete account | hardened source; owner-authorized disposable E2E not run - BLOCKED |
| 34 | Support | routes/role addresses exist; mailbox delivery/ownership unverified - BLOCKED |
| 35 | Legal links | routes return 200 locally; operator content and legal review open - BLOCKED |
| 36 | Web billing code | Stripe checkout, portal, catalog and webhook prepared - PARTIAL |
| 37 | Webhook security | raw signature, environment, event id and ownership checks - PARTIAL; ordering persistence open |
| 38 | Entitlement authority | server capability snapshot; no client/local unlock - PASS |
| 39 | Free plan | useful manual/core loop preserved - PASS in policy tests |
| 40 | Pro plan | complete tracking policy and 30-day analytics - PASS in policy tests |
| 41 | Ultra plan | adaptive/evidence/90-day policy - PASS in policy tests |
| 42 | Upgrade | modeled; real Stripe/Play E2E open - BLOCKED FOR PAID |
| 43 | Downgrade | data-preserving policy; provider E2E open - BLOCKED FOR PAID |
| 44 | Cancel | no early removal policy; provider E2E open - BLOCKED FOR PAID |
| 45 | Restore | source paths present; real Play/Stripe E2E open - BLOCKED FOR PAID |
| 46 | Refund | authoritative provider-state design; real E2E open - BLOCKED FOR PAID |
| 47 | Pending payment | does not grant premium in source - PASS; store E2E open |
| 48 | Google Play Billing readiness | Billing 9.1, server verification contracts/runbook - PARTIAL |
| 49 | Release signing | no debug fallback; current release outputs unsigned - BLOCKED |
| 50 | Play Internal Testing | guarded workflow prepared; no upload or lifecycle E2E - BLOCKED |
| 51 | Data Safety | technical draft prepared; owner/legal submission open - BLOCKED |
| 52 | Health declaration | permission/data-flow draft prepared; Play review open - BLOCKED |
| 53 | Account Delete E2E | not authorized or executed - BLOCKED |
| 54 | Legal/operator | explicit fail-closed public release guard; approved facts/review missing - BLOCKED |
| 55 | Support email | role names present; operational ownership/delivery unverified - BLOCKED |
| 56 | Security headers | enforcing Production CSP, HSTS, frame/nosniff/referrer/permissions smoke - PASS |
| 57 | CORS | exact web/Capacitor origin policy; no credentialed wildcard - PASS by source/tests |
| 58 | Rate limits | Coach/scan/search/community plus feedback, export, delete and billing coverage - PARTIAL capacity test open |
| 59 | File upload security | magic bytes, pixel/size limits, re-encoded JPEG, private bucket - PASS |
| 60 | RLS | all exposed public tables enabled; service-only grants reviewed - PASS read-only |
| 61 | Storage | private feedback/public exercise media reviewed; retention cleanup open - PARTIAL |
| 62 | Backup | provider posture reviewed; restore rehearsal and owner plan open - BLOCKED |
| 63 | Monitoring | health endpoint added; error/uptime alert owner absent - BLOCKED |
| 64 | Error pages | 404, route and global errors render without stack; local smoke - PASS |
| 65 | Performance | build sizes/timings captured; authenticated public load test not completed - PARTIAL |
| 66 | Account golden path | code/Preview evidence exists; public Production path open - BLOCKED |
| 67 | Public launch golden path | public landing/login/legal smoke passes locally; authenticated Production path open - BLOCKED |
| 68 | Security red team | targeted source/tests/read-only audits completed; full Preview campaign not rerun - PARTIAL |
| 69 | Clean release candidate | source candidate builds; release signing/Production config absent - PARTIAL |
| 70 | Source commits | none created in this workblock |
| 71 | Push | none performed |
| 72 | Production unchanged | PASS |
| 73 | Production migrations not applied | PASS |
| 74 | Deployment not performed | PASS |
| 75 | Paid billing not activated | PASS |
| 76 | Store publication not performed | PASS |
| 77 | Closed Beta status | technically viable after owner verifies current deployment/support; live site remains Closed Beta |
| 78 | Public Web status | NOT READY: Production schema, env, legal/support, auth and owner deploy gates |
| 79 | Paid Launch status | NOT READY: all public gates plus Stripe/Play/signing/provider lifecycle gates |
| 80 | Remaining owner actions | exact sequence in `OWNER_LAUNCH_ACTIONS_REQUIRED.md` |
| 81 | Remaining external gates | legal review, operator facts, provider/store setup, signing, monitoring, backup/restore |
| 82 | Final verdict | `PARTIAL PASS - PRODUCTION MIGRATION APPROVAL REQUIRED` |

## Local Production smoke

With ignored synthetic Production configuration, `/`, auth entry, Privacy, Imprint, Terms and Support returned 200; an unknown route returned 404; `/developer` and `/launch` returned 404; Production CSP was enforcing; `/api/system/health` returned a bounded 503 degraded response because the synthetic database was intentionally unavailable. Browser console was clean except the deliberate 404 navigation. Responsive captures exist in ignored `output/playwright/` for 320, 360, 390, 412, tablet and desktop widths.

## Build artifacts

| Artifact | Bytes | SHA-256 | Classification |
| --- | ---: | --- | --- |
| Release APK | 46,198,273 | `11B705B2751141648C703765B9E673909B8AF1C130885A642ACB9E767D74479E` | unsigned; not install/store ready |
| Release AAB | 35,809,158 | `F5784E1FC5E208E96AD8421DEDFF1FD77C126DBEDA36B18AB554A6C81FCC7299` | unsigned; not upload ready |
| QA debug APK | 54,534,219 | `49BC2796A9E0C411B7FFE2B90DC7E5B4DDF66857F1A9B73061A5370B36700F3F` | debug-signed synthetic QA origin; do not distribute |

## Current blocking truth

The Web source and Production schema now pass clean-chain source, build, static SQL, PostgreSQL 18 apply/reapply, exact remote apply, history, RLS, grants, functions, data preservation, application-catalog, and index-plan gates. Public Web remains blocked because the live Vercel environment is not configured for the new fail-closed contract, Production Auth and mail are unverified, legal/operator/support controls are unverified, monitoring/restore ownership is open, account deletion lacks separately authorized synthetic E2E, and no Production deployment has been approved. Paid Web additionally remains blocked on live Stripe commercial configuration and lifecycle E2E.
