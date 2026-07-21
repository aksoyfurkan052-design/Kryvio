# Kryvio V47 Product Architecture

## Product Loop

`capture -> normalize -> persist -> recalculate -> rank -> explain -> confirm -> learn`

## Boundaries

### Core domain (`packages/core`)

- Locale-independent types and deterministic rules.
- Entitlements and AI quotas.
- Signal evidence, personal baselines and recommendation ranking.
- Nutrition scaling and recovery safety.
- No Supabase, Next.js, Capacitor or UI imports.

### Product UI (`packages/product-ui`)

- Shared view components and semantic design tokens.
- No direct database access.
- Receives localized copy and typed view models.
- Platform actions are callbacks, never SDK calls.

### Web application

- Next.js routing and Vercel route handlers.
- Server-side aggregation, authorization and mutation orchestration.
- Web camera/browser adapters.

### Native application

- Capacitor navigation shell and lifecycle.
- Health Connect, camera, notifications, secure storage and Play Billing adapters.
- Offline queue for deterministic mutations only.
- AI calls are never silently retried.

### Supabase

- Auth, account-isolated persistence, RLS and private storage.
- Service-only mutation for subscriptions, AI usage and billing events.

## Controller Split

- Auth controller: session, MFA and secure logout.
- Bootstrap controller: single-flight bootstrap, stale-data preservation and typed failures.
- Navigation controller: root routes, overlays, Android back and deep links.
- Sync controller: Health lifecycle, offline replay and post-sync bootstrap refresh.
- Billing controller: platform catalog, purchase, restore and entitlement refresh.
- Domain controllers: nutrition, workout, check-in, supplements and coach actions.

## Data Refresh Contract

1. Mutation is accepted with an idempotency key.
2. Server writes the domain event.
3. Only affected intelligence scopes are invalidated.
4. Deterministic calculations run once.
5. Ranked recommendations are persisted with evidence and expiry.
6. Bootstrap or refresh response returns the new snapshot.
7. UI replaces the matching slice atomically and announces a concise change.

## Compatibility

- Existing public routes remain stable.
- Existing `BootstrapPayloadV2` through V6 stay decodable.
- V7 is additive and becomes the preferred web/native contract.
- Existing recovery tables stay authoritative during migration.
