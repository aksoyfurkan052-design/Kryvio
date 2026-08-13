# Vercel Production Environment Preflight

Read-only inspection date: 2026-08-13. Variable names and scopes were inspected; no values are documented and no environment value was changed.

## Project and push behavior

- Framework: Next.js
- Project root: repository root
- Install command: `npm install`
- Build command: `npm run build`
- Node runtime: 24.x
- Git repository link: none in the inspected Vercel project metadata
- Deploy hooks: none
- Push side-effect classification: A - Git only, subject to a final immediate recheck

## Present Production variable groups

- Supabase browser URL/key and server service-role configuration
- public app/site origins
- AI model/gateway and USDA integration configuration
- Coach review signing configuration
- Turnstile public/secret configuration
- support role address
- Stripe test-mode control

Presence does not prove correctness. Values were not printed or copied.

## Missing or owner-review-required names

- `KRYVIO_BUILD_TARGET`
- `KRYVIO_EXPECTED_SUPABASE_PROJECT_REF`
- `KRYVIO_EXPECTED_PREVIEW_PROJECT_REF`
- `KRYVIO_QA_ROUTE_OVERLAY_READY`
- `KRYVIO_RELEASE_MODE`
- `KRYVIO_STRIPE_PRODUCTION_ENABLED`
- privacy/security/billing role addresses
- legal operator/business/address/public-contact fields
- Stripe live secret, price, and webhook fields for a paid release
- optional consent-approved analytics configuration if analytics is enabled

## Fail-closed rules

- Production target must match the Production Supabase project and differ from Preview.
- Production rejects QA overlay, localhost origins, invalid release mode, client secret-shaped Supabase keys, and service-role/public-key collisions.
- Public launch requires approved legal/operator fields.
- Paid launch additionally requires release mode `paid` and the explicit Stripe Production gate.
- Billing remains disabled when any provider requirement is absent.

## Gate

Do not start a Production build or deployment until an owner reviews the complete name/scope matrix in Vercel, adds approved values, and separately authorizes deployment.
