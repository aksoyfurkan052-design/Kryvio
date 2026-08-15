# OAuth Branding Current Requirements

Status date: 2026-08-15. Scope: Google OAuth, Supabase Auth, and staged
Production only. One protected staged deployment was created without alias
promotion. No domain, plan, add-on, provider, migration, billing, or public
traffic change was made in this review.

## Official current requirements

| Requirement | What it changes | Current Kryvio result |
| --- | --- | --- |
| Google Auth Platform Branding | App name, logo, support contact, homepage, Privacy, Terms, developer contacts | Configuration state could not be independently read from the console. The real OAuth start still exposes the default Supabase callback host and did not establish a visible Kryvio brand identity. |
| Google brand verification | Makes the approved app name and logo user-visible for an external production app | Not eligible for submission. Canonical legal/support pages are incomplete or drafts and no owner-verifiable brand domain is connected. |
| Google authorized domains | Requires ownership verification for domains used by branding and verification | No owned Kryvio domain is evidenced in the current Vercel account. The proposed brand domain has no authoritative DNS. |
| Supabase Google provider callback | Exact Google-to-Supabase callback URI | Production and Preview both start Google OAuth successfully and use separate clients. Both still use their default Supabase callback host. |
| Supabase Site URL and redirect allowlist | Controls Supabase-to-Kryvio return after provider authentication | Canonical Production HTTPS Site URL was previously verified. The staged same-origin return still needs a successful replacement-staging E2E. Exact Production paths must be used; no broad Production wildcard. |
| Supabase custom domain | Replaces the random project host with an owned host such as `auth.example.com` | Not available on the current Free organization. It requires a paid plan and the Custom Domain add-on. |
| Supabase vanity subdomain | Replaces the random subdomain with a chosen `*.supabase.co` name | Experimental and unavailable on the current Free organization. It requires a paid organization plan and is not equivalent to an owned Auth domain. |
| Vercel custom domain | Gives Kryvio an owner-verifiable public application domain | No custom domains are present in the linked Vercel account. The current `vercel.app` host is usable for closed-beta HTTPS but is not an owner-controlled top private domain for Google brand verification. |

## Zero-additional-cost work

The following work itself has no new provider charge:

- prepare accurate Google Branding fields;
- keep scopes limited to identity (`openid`, email, profile);
- keep Production and Preview Google clients separate;
- verify exact callback and app-return URLs;
- use the existing owned Kryvio logo asset;
- preserve PKCE, state, nonce, replay protection, and the system browser;
- document rollback and perform source/security regression.

This work cannot make the random Supabase project host disappear by itself.
Supabase documents that without a custom or vanity domain users see the project
host during Google sign-in.

## Work that needs ownership, verification, or cost

- Google brand verification needs accurate public pages on a domain the owner
  can verify in Google Search Console.
- A fully branded Supabase callback needs an already-owned subdomain and the
  Supabase Custom Domain capability.
- The current Supabase organization is Free. Official pricing currently lists
  Pro from USD 25/month and Custom Domains as a paid-plan add-on at USD 10 per
  domain per month. The minimum provider baseline is therefore USD 35/month
  before domain registration or usage overages.
- A vanity subdomain avoids the separate Custom Domain add-on but still needs a
  paid plan, remains under `supabase.co`, and is currently experimental.

No purchase or paid-plan activation is authorized by this document.

## Primary official sources

- [Supabase Google Login](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Supabase Custom Domains and vanity subdomains](https://supabase.com/docs/guides/platform/custom-domains)
- [Supabase Custom Domain usage and pricing](https://supabase.com/docs/guides/platform/manage-your-usage/custom-domains)
- [Supabase Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- [Supabase pricing](https://supabase.com/pricing)
- [Google Auth Platform branding](https://support.google.com/cloud/answer/15549049)
- [Google OAuth verification requirements](https://support.google.com/cloud/answer/13464321)
- [Google app homepage requirements](https://support.google.com/cloud/answer/13807376)
- [Vercel environment variables](https://vercel.com/docs/environment-variables)
- [Vercel staged Production deployment with `--skip-domain`](https://vercel.com/docs/cli/deploy)
