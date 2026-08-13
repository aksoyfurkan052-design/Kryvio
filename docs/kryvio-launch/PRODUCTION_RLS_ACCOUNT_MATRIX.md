# Production RLS and Account Matrix

Synthetic IDs only. No private user data and no remote mutation were used.

| Contract | Account A | Account B | Result |
| --- | --- | --- | --- |
| Legal acceptance read | sees own row | sees own row | PASS |
| Insert another user's legal acceptance | denied | denied | PASS |
| Profile read | sees own profile | hidden from A | PASS |
| Settings read/update | own account | isolated | PASS |
| Membership read | own account | isolated | PASS |
| Devices read | own account | isolated | PASS |
| Account persistence after re-login | retained | independent | PASS |
| Export history | 1,205 own rows | zero rows visible to A | PASS |
| Route quota replay | one increment | independent account scope | PASS |
| Route quota environment | Production isolated from Preview | same rule | PASS |
| Stripe provider identity reuse | first account owns identity | conflict rejected | PASS |

## Grants and function security

- New account tables have RLS enabled.
- New service-only functions expose no execute privilege to `public`, `anon`, or `authenticated`.
- All security-definer functions in the resulting schema use an empty search path.
- The migration does not grant broad client access to Stripe event storage or global model/policy registries.

## Remaining runtime gate

Repeat the non-destructive matrix after the approved Production migration using synthetic Production accounts. Account deletion remains a separate explicit owner authorization and is not part of this approval.
