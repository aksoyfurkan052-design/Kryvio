# Production Environment and Auth Configuration Results

Status date: 2026-08-15. This is the current configuration truth for the staged Production Web review. It does not authorize traffic promotion, another deployment, billing activation, DNS changes, account deletion, or any database mutation.

## Result

| Gate | Result |
| --- | --- |
| Vercel Production project | PASS - expected project and framework |
| Production/Preview Supabase separation | PASS - distinct targets, references withheld |
| Critical Production variables | PASS - 15/15 present and non-empty |
| Build target and release mode | PASS - Production / Closed Beta |
| Public Auth mode | PASS - `google_only` |
| Billing gate | PASS - disabled and fail-closed |
| Service credential placement | PASS - server-only; no client exposure found |
| Production Google provider | PASS - enabled with a separate Production client |
| Production Site URL | PASS - canonical HTTPS origin |
| Redirect allowlist shape | PASS by provider inspection - narrow HTTPS entries, no localhost or wildcard |
| Staged OAuth return | FAIL - the 2026-08-15 re-login fell back to the canonical Site URL instead of the requested staged callback |
| Custom SMTP | NOT CONFIGURED - email login/recovery UI is intentionally unavailable in Google-only mode |

No secret values, account addresses, OAuth codes, tokens, or full project references are recorded here.

## Source changes

- Central `google_only` / `email_and_google` Auth mode resolver.
- Production builds now require an explicit valid Auth mode.
- Login and registration hide email/password controls in Google-only mode.
- Recovery and password-update routes explain that those flows are unavailable instead of suggesting non-working email delivery.
- DE/EN/TR copy is resolved centrally.
- First client render now uses an English hydration baseline and applies the persisted locale in one post-hydration commit.

## Runtime finding

The Google request carried the staged callback origin, but the completed provider flow landed on the canonical Production origin. Operationally, the staged redirect is not effective even though the inspected allowlist is narrow. This must be corrected and physically repeated before traffic promotion.

## External gates

- Re-verify the exact staged callback entry in Production Supabase Auth immediately before the next E2E.
- Repeat Google login, callback, session persistence, logout, Back protection, and re-login on a replacement staged candidate.
- Professional legal/operator review, role-mailbox verification, monitoring ownership, and backup/restore rehearsal remain open.
- Account Delete E2E still requires separate destructive authorization.
