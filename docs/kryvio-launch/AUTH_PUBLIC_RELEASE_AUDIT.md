# Auth Public Release Audit

## Implemented journey

| Flow | Current contract | Release status |
| --- | --- | --- |
| Email signup | strong password pattern, optional Turnstile, confirmation redirect, resend cooldown | code PASS; Production mail QA open |
| Email login | bounded operation, generic mapped errors, session required | code PASS; Production E2E open |
| Google OAuth | Supabase PKCE callback, safe internal `next`, provider cancellation state | Preview evidence; Production client/consent/redirect gate |
| Email confirmation | dedicated confirmation route and post-auth destination | code PASS; Production template/delivery open |
| Password recovery | email request, confirmation, update-password route | code PASS; Production mail E2E open |
| Session persistence | Supabase session plus account-scoped client state | automated/Preview evidence |
| Logout | provider logout, local cleanup, queue/cache account isolation | automated/Android evidence |
| Owner security | owner account requires AAL2 except explicitly scoped enrollment path | code/contract PASS |

## Security findings

- External, protocol-relative, auth callback and unknown `next` destinations are rejected.
- Internal `/developer` and `/launch` routes are no longer accepted as post-auth destinations.
- OAuth errors/codes are mapped to safe UI messages; raw provider details are not rendered.
- Auth codes are exchanged for a session and navigation uses `replace`.
- Browser public keys are separate from service-role credentials.
- Temporary network/bootstrap errors do not automatically invalidate a valid session.

## Live configuration gates

1. Set exact Production Supabase Site URL and redirect allowlist.
2. Configure and test the separate Production Google OAuth client and consent branding.
3. Verify email confirmation, recovery and changed-email templates from real Production delivery.
4. Decide and configure Turnstile/abuse protection for public signup.
5. Enable leaked-password protection only after owner approves the required Supabase plan/cost.
6. Test token refresh, revocation, account switching and browser/mobile callback replay in Production-equivalent smoke.

## Verdict

`PARTIAL — source contract is hardened; Production provider and mail E2E remain.`
