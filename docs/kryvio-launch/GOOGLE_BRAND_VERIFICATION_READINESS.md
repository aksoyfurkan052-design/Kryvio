# Google Brand Verification Readiness

Status date: 2026-08-15.

## Decision

`NOT READY TO SUBMIT GOOGLE BRAND VERIFICATION`

## Readiness matrix

| Requirement | Status | Evidence / gap |
| --- | --- | --- |
| Distinct app name | READY AS TARGET | `Kryvio` is the approved product name in source. Console publication is not verified. |
| Owned logo | READY AS ASSET | Kryvio PNG assets exist in 192 px and 512 px variants. Upload/publication is not verified. |
| User support email | BLOCKED | The configured role-address domain has no authoritative DNS/MX evidence. A real deliverable mailbox must be verified before it is shown to users. |
| Developer contact | OWNER VERIFICATION REQUIRED | Must be current, monitored, and permitted for Google notices. |
| Homepage | PUBLIC BUT NOT VERIFICATION-READY | Canonical homepage returns 200 and identifies Kryvio, but it runs an older deployment and is hosted on a shared `vercel.app` domain. |
| Privacy | PUBLIC BUT DRAFT | Canonical route returns 200 and contains review-required copy. |
| Terms | PUBLIC BUT DRAFT | Legacy canonical route returns 200 and contains review-required copy; the newer route is absent on canonical. |
| Imprint/operator | PUBLIC BUT DRAFT | Canonical route returns 200 and still requires professional/operator review. |
| Health/AI disclosure | MISSING ON CANONICAL | Present on the staged candidate, absent on canonical. |
| Support | MISSING ON CANONICAL | Present on the staged candidate, absent on canonical. |
| Authorized domain ownership | BLOCKED | No owned Kryvio domain is connected or verified in the current inventory. |
| Search Console ownership | BLOCKED | Requires an owned top private domain. |
| Scopes | PARTIAL EVIDENCE | Actual provider request contains email/profile. `openid` Data Access configuration requires console verification. No sensitive/restricted scope was observed. |
| External production audience | CONSOLE VERIFICATION REQUIRED | Do not infer publication state from a successful OAuth start. |

## Why submission is prohibited now

Google requires accurate branding, public legal links, and ownership of the
authorized domains used for verification. The current legal text explicitly
contains unresolved review requirements, and the public application host is a
shared Vercel subdomain. Submitting these as final would overstate the current
operator/legal status.

## Exact readiness sequence

1. Owner acquires or identifies an already-owned Kryvio brand domain.
2. Verify DNS and Search Console ownership.
3. Publish the source-identical canonical Web build only under the existing
   traffic/deployment gate.
4. Complete professional legal/operator review and publish final effective
   versions.
5. Verify a real support mailbox and developer contact.
6. Set Google Branding to Kryvio, upload the owned logo, and confirm only
   identity scopes.
7. Submit brand verification and record the real Google state; do not claim
   approval until Google reports approval.
8. Repeat account chooser and consent-screen E2E with a synthetic account.

