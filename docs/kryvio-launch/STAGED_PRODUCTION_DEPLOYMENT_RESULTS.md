# Staged Production Deployment Results

Status date: 2026-08-15.

## Current replacement candidate

- Source: exact detached reconstruction of `main` at
  `6acd5903fe93cc70463dfe1a2b9b13d6afed756e`.
- Candidate type: Vercel Production-environment build created with
  `--prod --skip-domain`.
- Deployment status: `READY`.
- Generated deployment URL:
  `https://kryvio-v24-adaptive-i18n-culikbn7j.vercel.app`.
- Deployment Protection: enabled. Unauthenticated requests are redirected to
  Vercel SSO; this is not a public Kryvio response.
- Canonical public alias: unchanged and still resolves to the earlier July
  deployment.
- Traffic promotion, billing activation, migration, DNS change, and provider
  mutation: not performed.

Authenticated Vercel CLI smoke checks reached the actual protected candidate:

| Check | Result |
| --- | --- |
| `/`, `/datenschutz`, `/terms`, `/impressum` | 200 PASS |
| `/health-ai`, `/support`, `/login` | 200 PASS |
| `/debug`, `/api/env-check`, unknown route | 404 PASS |
| CSP, HSTS, frame, nosniff, referrer, permissions headers | PASS |
| Source parity with reviewed `main` | PASS |

The protected candidate closes the previous source-parity gap. It does not
close the OAuth E2E gate: its exact callback was not added to Production Auth,
and the Google/Supabase provider configuration was not mutated. No interactive
account-selection or consent PASS is claimed for this deployment.

## Historical prior candidate

## Deployment identity

- Candidate type: Vercel Production build with `--skip-domain`.
- Public canonical alias: unchanged and still points to the previous deployment.
- Traffic promotion: not performed.
- Database migration: not performed in this workblock.
- Billing activation: not performed.
- Candidate source: baseline plus the first Auth configuration patch only.

This historical candidate was no longer source-identical to the final local
review because three runtime regressions were fixed after deployment. The
replacement candidate above supersedes that source-parity blocker.

## Smoke and security

| Check | Result |
| --- | --- |
| Public/auth/legal/support routes | PASS |
| Unknown route | 404 PASS |
| `/debug`, `/developer`, `/launch`, `/api/env-check` | 404 PASS |
| Production QA/debug route graph | absent PASS |
| `robots.txt` | PASS - disallows indexing |
| CSP/HSTS/frame/nosniff/referrer/permissions headers | PASS |
| Credentialed wildcard CORS | absent PASS |
| Health endpoint | bounded `ok` response, no secret-shaped output |
| Recent runtime logs | 1,000/1,000 2xx; 140 bootstrap requests; 0 5xx/error/warning/leak indicators |

The earlier Body Composition POST 400 occurred before the most recent 1,000-event log window and is recorded separately; it is not hidden by the clean recent sample.

## Browser QA

- 49 route/viewport combinations across 320, 360, 390, 412, 768, 1024, and 1440 px.
- No horizontal overflow found.
- No visible tested interactive target below 47.5 px.
- Dashboard language and basic accessible-label spot checks passed.
- Three observed navigation runs per authenticated route:
  - Today/dashboard median wall time 823 ms, slowest 2,837 ms.
  - Profile median wall time 789 ms, slowest 880 ms.
  - Membership median wall time 862 ms, slowest 983 ms.
- These are controlled browser wall times, not claimed Web Vitals or Time to First Meaningful Content.

## Historical blockers at time of prior candidate

1. Replacement staging must include the hydration, Body Composition date, and retry-copy fixes.
2. Google re-login must return to that same staged origin.
3. Source-identical staged golden paths and sanitized runtime logs must pass again.
4. Legal/operator/support, monitoring, backup/restore, and Account Delete gates remain external.
