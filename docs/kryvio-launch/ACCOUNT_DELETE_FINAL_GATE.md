# Account Delete Final Gate

## Implemented safeguards

- authenticated user identity comes from the verified access token, never request body/email;
- recent authentication required;
- exact `DELETE KRYVIO` confirmation;
- UUID idempotency key and server-side rate limit;
- private feedback files removed before Auth deletion;
- billing event/invite cleanup is checked;
- Supabase Auth admin deletion is server-only;
- no-store response and generic errors;
- export/delete capabilities are plan-independent.

## Open concerns to prove

- complete cascade coverage for every current Production table after migration;
- behavior when Storage deletion succeeds but a later database/Auth step fails;
- active Stripe/Play subscription instructions and provider-side cancellation boundary;
- backup and legally retained data wording;
- device queue/cache/notification/session cleanup after deletion;
- retry/replay after partial failure and cross-account isolation.

## Owner-authorized disposable E2E

1. Reconfirm Preview target and distinct Production target.
2. Create a disposable synthetic account through the supported auth flow.
3. Seed synthetic records across every account domain plus one private feedback file.
4. Export and verify account-only content.
5. Confirm stale auth is rejected.
6. Reauthenticate, confirm exact text and send one idempotent delete request.
7. Verify login fails, rows/files are removed and a second account is unchanged.
8. Force stop/relaunch Android and verify all local scoped artifacts are gone.
9. Replay request and verify no second destructive side effect.
10. Record provider/backups/retention behavior and clean only authorized synthetic remnants.

## Hard stop

`ACCOUNT DELETE E2E OWNER APPROVAL REQUIRED`

No account was deleted in this workblock.
