# Kryvio Account Delete Release Gate

Status: implementation and contract present; destructive end-to-end proof not
executed in this RC workblock.

## Current implementation

- Public deletion-information route: `/account-deletion`.
- Authenticated endpoint: `DELETE /api/privacy/account`.
- A recent session is required.
- Literal confirmation: `DELETE KRYVIO`.
- Request uses an idempotency key.
- Server explicitly removes private feedback objects, service-only billing
  purchase events, beta invite binding and the Auth user.
- Account-linked rows rely on deployed cascade/RLS contracts.
- Mobile success triggers account-scoped queue, retry, preference,
  notification, temporary-file and session cleanup.
- Export and deletion are not plan-gated.

## What is not yet proven

- one disposable account populated across every deployed account-linked table;
- reauthentication failure and subsequent successful deletion;
- exact removal from Auth, database, private storage and local mobile state;
- inability to log in after success;
- account B remaining unchanged;
- provider, support, analytics, billing-record and backup retention procedure;
- physical Android offline/error behavior during deletion;
- stable public URL entered and accepted in Play Console.

## Authorized test prerequisites

Account deletion is destructive and requires a new, explicit owner approval
for a dedicated disposable Preview account. The approval must identify only the
environment and disposable-account role; credentials remain private. Production
and the owner's account are never valid test targets.

## Required golden path

1. Reconfirm all targets are Preview and Production is different.
2. Create the disposable account through the supported invite/auth path.
3. Seed synthetic records in every account-linked domain and one private file.
4. Create an export and verify only that account's data is present.
5. Attempt deletion with stale auth; expect `reauthentication_required`.
6. Reauthenticate, enter the literal confirmation and send one idempotent
   request.
7. Verify Auth login is impossible and remote account rows/files are removed
   according to the deployed contract.
8. Verify account B is unchanged.
9. Force stop/relaunch the Samsung app; verify queues, caches, notifications,
   secure session and temporary files are cleared.
10. Replay the deletion request; verify no second destructive side effect.
11. Record provider/backups/legally retained categories and retention behavior.
12. Remove only remaining synthetic fixtures that are explicitly outside the
   account cascade.

## Failure rules

- Never report success if any server/storage cleanup step failed.
- Never auto-logout/delete because bootstrap or network failed.
- Never delete a different account from an email/client-supplied user ID.
- Never expose service-role material to the client.
- Never claim immediate deletion from provider backups without documented
  evidence.

## Release decision

| Release | Gate |
| --- | --- |
| Controlled owner QA | implementation may be inspected without deletion |
| External closed beta | requires owner/legal acceptance of this open proof or completion before invite |
| Public/paid launch | BLOCKED until the full disposable-account path passes |
