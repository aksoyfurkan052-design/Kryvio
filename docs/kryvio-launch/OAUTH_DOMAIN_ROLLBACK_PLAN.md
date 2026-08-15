# OAuth Domain Rollback Plan

Status date: 2026-08-15. This plan is non-destructive and has not been
executed because no custom domain was activated.

## Preconditions

- Preserve the default Supabase project callback until branded-domain E2E has
  passed and the migration window is closed.
- Preserve the previous Vercel environment snapshot outside Git.
- Preserve the prior Google Production OAuth client callback list.
- Never alter Preview while rolling back Production.
- Never change database identity, migration history, users, or subscriptions.

## Rollback sequence

1. Stop new staged testing; do not promote a failing deployment.
2. Restore the prior Production `NEXT_PUBLIC_SUPABASE_URL` and expected-host
   configuration in Vercel.
3. Build a staged Production candidate with `--skip-domain` and verify the
   default Supabase host is used consistently.
4. Make the old default Supabase callback the effective Google callback while
   retaining the new callback until active sessions are assessed.
5. Verify canonical Site URL and exact Kryvio app redirect paths.
6. Verify login, callback, PKCE, refresh, logout, re-login, cancellation,
   replay protection, and external-`next` rejection.
7. Remove/deactivate the Supabase custom domain only through the official
   Supabase process after the default flow is proven.
8. Remove only the DNS records created for the Auth subdomain; leave Web,
   mail, and unrelated records unchanged.
9. Revoke the new Google callback after the migration window closes.

## Session behavior

Existing sessions may require explicit re-login if browser storage or token
issuer/host assumptions changed. Never merge identities or copy tokens between
hosts. A re-login requirement is acceptable; duplicate or cross-environment
identity is not.

## Rollback acceptance

- Production login returns through the default Production Supabase host.
- Preview remains distinct.
- No account, row, object, entitlement, or migration changed.
- No token/code appears in logs.
- The prior canonical deployment remains available until traffic promotion is
  separately approved.

