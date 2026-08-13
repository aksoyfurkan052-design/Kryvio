# Account Production Data Contract

## Screen-to-data contract

| Web area | Authoritative objects | Isolation / persistence rule |
| --- | --- | --- |
| Account | `profiles`, `settings` | authenticated account only; survives logout/re-login |
| Profile | `profiles`, body/weight history | user-generated values remain unchanged; locale only formats presentation |
| Membership | `subscriptions`, provider catalog | server entitlement is authoritative; provider identities unique per account |
| Devices | `health_providers` and scoped health records | permission, availability, freshness, and last sync remain distinct |
| Privacy export | paginated account-owned tables plus relationship operations | deterministic ordering; no 1,000-row truncation; no cross-account rows |
| Legal | `legal_document_acceptances` | account-scoped read; controlled acceptance mutation |
| Support/feedback | private storage and scoped records | no public health/photo exposure |
| Logout | provider session plus account cache/queue isolation | another account cannot receive prior account state |

## Disposable database evidence

- Account A loaded profile, settings, membership, and devices.
- A profile and locale update survived the simulated re-login boundary.
- Account B's profile remained invisible to Account A.
- Export returned 1,205 synthetic Account A meal rows in two deterministic pages with zero Account B rows and no truncation.
- Required new account-owned tables use `ON DELETE CASCADE`; two model/policy registry tables are global rather than account owned.
- No destructive account deletion was executed.

## Public release gates

The database contract is prepared, but authenticated Production browser E2E remains blocked until the exact migration is owner-approved and applied, Production Auth is configured, and a separate synthetic account-delete authorization is granted.
