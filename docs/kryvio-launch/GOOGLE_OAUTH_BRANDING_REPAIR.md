# Google OAuth Branding Repair

Status date: 2026-08-15. This report contains no project reference, OAuth client
identifier, secret, token, account identity, or private screenshot.

## Reproduced user-facing problem

| Check | Result |
| --- | --- |
| Random Supabase project domain shown | **YES** |
| Default Supabase callback host in the Google request | **YES** |
| `Kryvio` established as visible Google app identity | **NOT VERIFIED** |
| Official Kryvio logo established in the Google surface | **NOT VERIFIED** |
| Unverified-app warning observed | **NO in the unauthenticated start; full consent repeat pending** |
| Branded callback host | **NO** |

The direct Production OAuth start returns HTTP 302 to Google. The returned
Google page contains the default Supabase host as `app_domain`. The word
`Kryvio` occurs only through the Kryvio application return URL in this
read-only capture; that is not evidence of approved Google branding.

## Environment guard

- Branch and remote are aligned on `main` at the baseline commit recorded in
  Git; the index is clean.
- Production Vercel uses a Production Supabase URL that matches its expected
  Production project identity.
- Preview uses a distinct Supabase project and expected Preview identity.
- Production and Preview Google provider starts both return HTTP 302 to Google.
- The OAuth client fingerprints are different; client values are withheld.
- Both callbacks currently belong to the default Supabase-host class.
- Production remains `closed_beta`, `google_only`, and billing-disabled.

## Root cause

`DEFAULT SUPABASE AUTH CALLBACK IS USER-VISIBLE`

Google receives the provider callback at the default Supabase project host.
Google therefore has a legitimate reason to show that host in the account
chooser. Frontend copy, CSS, or the final Kryvio application return URL cannot
replace it.

## Free branding phase

Target Google configuration:

- app name `Kryvio`;
- official owned Kryvio logo;
- a verified support-capable mailbox;
- public homepage, Privacy, and Terms on a verified owned domain;
- verified developer contact;
- only `openid`, email, and profile identity scopes;
- separate Production and Preview Web OAuth clients;
- exact default Production Supabase callback while no custom domain is active.

The configuration must remain a draft until the public/legal/domain gates are
real. Google states that external production apps need brand verification for
the app name/logo to be displayed. Kryvio is not ready to submit that review.

## Current blockers

1. The canonical deployment is older than the current source. `/support`,
   `/health-ai`, and `/terms` are not available there, while the legacy Terms
   route is available.
2. Privacy, Terms, and Imprint content is explicitly versioned as draft and
   requires professional review.
3. No owner-verifiable custom domain is connected to Vercel.
4. The proposed Kryvio brand domain has no authoritative DNS or MX state; role
   mailboxes on that domain are therefore not currently verified as
   support-capable.
5. Production Supabase is in a Free organization. Custom and vanity domains
   are entitlement-blocked.
6. The Google Auth Platform console state was not safely mutated in this pass.

## Repair decision

Google Branding should be completed first after the public-domain and legal
inputs are accurate. Full removal of the random Supabase project host then
requires one of these controlled options:

1. **Preferred public-launch option:** owned brand domain plus Supabase Custom
   Domain, for example `auth.<owned-domain>`.
2. **Interim option:** Supabase vanity subdomain on a paid plan. It remains an
   experimental `supabase.co` host and is not the preferred paid-launch
   identity.

No fake proxy, embedded WebView, screenshot edit, or frontend workaround is
acceptable.

## Verification completed

- A clean detached reconstruction of reviewed `main` produced a Vercel
  Production-environment deployment with status `READY`.
- The deployment is protected by Vercel SSO and was not assigned the canonical
  public alias.
- Authenticated route smoke checks passed for the Web, legal, disclosure,
  support, and login routes; QA/debug routes remained 404.
- The direct Production and Preview provider starts still return HTTP 302 to
  separate Google OAuth clients.
- The Production Google request still identifies the default Supabase host as
  `app_domain`; the visible random host is therefore not removed.
- Auth-focused tests passed: 6 files and 32 tests.
- Full tests passed: 212 files and 1,166 tests.
- TypeScript, ESLint, dependency audits, package-tree validation, and the
  Vercel Production-environment build passed.
- No Google, Supabase Auth, DNS, canonical Vercel alias, billing, database, or
  legal-publication mutation was performed.

The local Production build could not reconstruct the provider-sensitive
server environment because Vercel correctly withholds a sensitive server key
from local pulls. The clean Vercel build used the provider-managed Production
environment and passed; this is recorded as an environment-access boundary,
not a source-build failure.

## Configuration backup state

A redacted external baseline was captured for the environment classes,
provider-start behavior, client separation, callback-host class, public route
status, plan class, and domain-entitlement result. It contains no secrets.
No configuration was mutated, so no rollback execution was necessary.
