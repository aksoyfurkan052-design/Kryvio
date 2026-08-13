# Current Web Platform Requirements

Status date: 2026-08-13. This is a read-only platform preflight for the Kryvio Web launch foundation. No provider configuration, deployment, migration, billing activation, DNS change, or Production mutation was performed.

## Next.js and Vercel

- The repository remains on the existing Next.js 15 / React 19 stack.
- Optimized builds must receive an explicit `KRYVIO_BUILD_TARGET` and fail closed when the configured Supabase project, public origin, or QA overlay does not match that target.
- Vercel Development, Preview, and Production variables are separate scopes. Production values must be reviewed by name and scope before the first Production build; values must never be copied into documentation.
- Promotion and rollback are deployment operations and require separate owner approval. A source push is not deployment approval.
- The inspected Vercel project has no Git repository link and no deploy hook. The only repository workflow is manually dispatched native beta automation. The reviewed push side-effect class is therefore Git-only, subject to a final recheck immediately before push.

## Supabase

- Production and Preview are distinct active projects in the same EU region.
- The Supabase CLI migration history is authoritative per target; Preview's consolidated baseline must not be replayed blindly against Production.
- Production requires one additive forward migration generated from the measured Production-to-required-schema difference.
- Every exposed account-owned table must have RLS enabled and account-scoped policies.
- Service-only tables and mutation functions must not grant client execution.
- Every `SECURITY DEFINER` function must set an explicit empty `search_path` and schema-qualify object references.
- Production application of the prepared migration requires approval by exact path, version, byte count, and SHA-256.

## Supabase Auth

- The Production Site URL, redirect allowlist, Google OAuth client/branding, email confirmation and recovery delivery, PKCE return, and replay handling require owner-controlled Production verification.
- Wildcard redirects must not be used for the Production origin.
- Auth errors and callback values must not be rendered raw or logged with tokens/codes.

## Stripe Web

- Stripe webhook verification must use the raw request body and the endpoint secret.
- Event IDs are claimed idempotently and provider creation time controls out-of-order subscription updates.
- Provider customer and subscription identities are unique across accounts.
- Checkout and Portal remain fail closed unless the approved release mode and environment-specific provider gate are both enabled.
- Localized prices come from the provider catalog; no UI price is authoritative.
- Live keys, products, prices, tax settings, webhook configuration, and lifecycle E2E remain external owner gates.

## Public Web operations

- The public origin must be HTTPS and identical across app/site build inputs.
- Production must return 404 for internal QA/debug routes and must not contain a QA overlay or test clock.
- CSP, HSTS, frame denial, content-type protection, strict referrer policy, and exact-origin CORS are release gates.
- Privacy-safe health reporting may expose only bounded status fields, never configuration values or identifiers.
- Legal/operator/support copy remains a review draft until owner facts and professional review are complete.
