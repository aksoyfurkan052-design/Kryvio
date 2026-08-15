# Production Google OAuth E2E

Status date: 2026-08-15. Test identity: one synthetic disposable Production QA account. No private owner account, payment, account deletion, or cross-environment identity was used.

## Current OAuth branding and domain review

The current Production provider start was repeated without selecting or
mutating an account:

| Check | Result |
| --- | --- |
| Production provider start | PASS - HTTP 302 to Google |
| Preview provider start | PASS - HTTP 302 to Google |
| Production/Preview OAuth clients | PASS - separate client fingerprints |
| Production callback host | Default Supabase project host |
| Preview callback host | Distinct default Supabase project host |
| Random Supabase project host user-visible | **YES** |
| Visible approved Kryvio Google brand | **NOT VERIFIED** |
| Branded Auth host | **NO** |
| Custom-domain entitlement | BLOCKED - current organization is Free |

The returned Google page contains the default Production Supabase host as the
OAuth `app_domain`. This confirms that the user-facing text cannot be repaired
by Kryvio frontend copy. A custom Auth host needs an owner-controlled domain,
a paid Supabase plan, and the Custom Domain add-on. No purchase or activation
was made.

The complete interactive account-selection and consent repeat was not claimed
in this domain review because no safe provider configuration change was made.
The earlier synthetic-account matrix remains valid historical runtime evidence.
See `GOOGLE_OAUTH_BRANDING_REPAIR.md` and
`SUPABASE_CUSTOM_AUTH_DOMAIN_PLAN.md` for the current decision.

## Replacement staging result

A source-identical Production-environment candidate was created from reviewed
`main` at `6acd5903fe93cc70463dfe1a2b9b13d6afed756e` with
`--prod --skip-domain`:

- deployment status: `READY`;
- canonical public alias: unchanged;
- Deployment Protection: enabled;
- actual protected app routes: PASS through authenticated Vercel CLI;
- Production QA/debug route graph: absent;
- exact staged callback in Production Auth: not configured;
- interactive Google chooser/consent/callback repeat: not performed and not
  claimed.

The direct provider-start evidence remains unchanged: Google receives the
default Production Supabase host and the random project-domain class remains
user-visible. The replacement deployment validates the current Web source; it
does not substitute for Google branding, a branded Auth domain, or real OAuth
E2E.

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

## Historical required repeat test

1. Confirm the replacement staged HTTPS callback is present exactly once in the Production redirect allowlist.
2. Start from the replacement staged `/login` route.
3. Select only the synthetic QA identity.
4. Confirm the external Google client and Production Supabase callback.
5. Confirm return to the same staged origin and intended internal route.
6. Confirm PKCE session creation, refresh, reload, logout, Back protection, re-login, cancellation, stale callback rejection, and external `next` rejection.
7. Retain only sanitized counts and non-private screenshots.

Public traffic promotion remains blocked until this matrix passes on source-identical staging.
