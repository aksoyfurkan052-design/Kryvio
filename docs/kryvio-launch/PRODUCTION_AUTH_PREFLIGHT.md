# Production Auth Preflight

## Current result - 2026-08-15

This section supersedes the historical preflight below.

- Production Google provider and separate Production client: enabled and verified.
- Site URL and narrow HTTPS redirect allowlist: configured; no localhost or wildcard.
- Public UI: Google-only; email login, registration, recovery, and update-password controls fail closed.
- Initial staged login/session/reload: PASS with one synthetic account.
- Logout and browser Back protection: PASS.
- Final re-login: FAIL because the requested staged callback fell back to the canonical Production root.
- Custom SMTP: absent by design for this Google-only release posture.
- Public traffic: blocked pending same-origin callback repeat on source-identical replacement staging.

See `PRODUCTION_GOOGLE_OAUTH_E2E.md`.

Status: source contract reviewed; owner-controlled Production provider verification remains open. No Auth configuration was changed.

## Source readiness

| Flow | Source status |
| --- | --- |
| Email registration | implemented with validation, generic errors, optional CAPTCHA and safe redirect |
| Email login | implemented with bounded errors and session requirement |
| Google OAuth | PKCE callback and safe internal `next` handling implemented |
| Email confirmation | callback route present |
| Password recovery | request and password-update flow present |
| Session persistence | covered by automated/Preview evidence |
| Logout/account switch | account cache and queue isolation covered |
| Callback replay | nonce/code handling covered by existing contract tests |

## Owner-controlled Production checks

1. Verify the exact Production Supabase Site URL.
2. Verify a narrow HTTPS redirect allowlist for login, confirmation, recovery, and application return routes.
3. Verify the separate Production Google OAuth Web client, consent branding, redirect URI, and authorized origin.
4. Verify confirmation, recovery, changed-email, and invitation templates.
5. Send and receive confirmation/recovery mail through the intended Production sender; verify bounce and abuse handling.
6. Decide and configure CAPTCHA/rate-limit posture for public registration.
7. Test PKCE, nonce consumption, old-callback replay rejection, browser cancellation, Android-style callback compatibility, session refresh, logout, and re-login.
8. Verify no Production session can be accepted by Preview and vice versa.

## Current status

The local source and Preview evidence are suitable for the foundation commit. Production Auth is not approved for public traffic until the checks above are completed without printing tokens, codes, full project references, or private test account data.
