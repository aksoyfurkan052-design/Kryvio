# Production Google OAuth E2E

Status date: 2026-08-15. Test identity: one synthetic disposable Production QA account. No private owner account, payment, account deletion, or cross-environment identity was used.

## Matrix

| Step | Result | Evidence |
| --- | --- | --- |
| Google CTA | PASS | Only Google is offered in Production `google_only` mode |
| Account chooser | PASS | Separate Production Google client opened |
| Initial consent/callback | PASS on the earlier staged session | Synthetic account returned and created a valid session |
| Session persistence | PASS | Authenticated state survived a new tab and reload |
| Logout | PASS | Session ended and login screen returned |
| Browser Back after logout | PASS | No private page content was restored |
| Re-login account chooser | PASS | The approved non-owner synthetic account was selectable |
| Re-login callback destination | FAIL | Provider flow returned to the canonical Production root, not the requested staged callback |
| Cross-environment session | PASS by target checks | Production and Preview references remain distinct |
| Token/code exposure | PASS | No indicator found in the sanitized 1,000-event runtime log scan |

## Root cause classification

`PRODUCTION AUTH REDIRECT EFFECTIVENESS FAILURE`

The client generated a staged same-origin callback. Supabase/Google completed authentication, but the final browser destination fell back to the canonical Production Site URL. The exact provider-side reason was not mutated or guessed. The effective redirect must be re-verified in Production Supabase Auth and repeated on the replacement staged build.

## Required repeat test

1. Confirm the replacement staged HTTPS callback is present exactly once in the Production redirect allowlist.
2. Start from the replacement staged `/login` route.
3. Select only the synthetic QA identity.
4. Confirm the external Google client and Production Supabase callback.
5. Confirm return to the same staged origin and intended internal route.
6. Confirm PKCE session creation, refresh, reload, logout, Back protection, re-login, cancellation, stale callback rejection, and external `next` rejection.
7. Retain only sanitized counts and non-private screenshots.

Public traffic promotion remains blocked until this matrix passes on source-identical staging.
