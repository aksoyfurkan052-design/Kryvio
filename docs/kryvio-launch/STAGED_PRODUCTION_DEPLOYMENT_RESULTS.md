# Staged Production Deployment Results

Status date: 2026-08-15.

## Deployment identity

- Candidate type: Vercel Production build with `--skip-domain`.
- Public canonical alias: unchanged and still points to the previous deployment.
- Traffic promotion: not performed.
- Database migration: not performed in this workblock.
- Billing activation: not performed.
- Candidate source: baseline plus the first Auth configuration patch only.

The candidate is no longer source-identical to the final local review because three runtime regressions were fixed after deployment. A replacement staged candidate is required.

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

## Current blockers

1. Replacement staging must include the hydration, Body Composition date, and retry-copy fixes.
2. Google re-login must return to that same staged origin.
3. Source-identical staged golden paths and sanitized runtime logs must pass again.
4. Legal/operator/support, monitoring, backup/restore, and Account Delete gates remain external.
