# Current Platform Requirements

Status date: 2026-08-13. Sources below are the current official provider documentation reviewed for this workblock. This is an engineering checklist, not legal advice.

## Vercel

- Environment variables are scoped independently to Development, Preview and Production. Kryvio must set each target explicitly and must not rely on cross-environment fallback.
- Deployment Protection is useful for Preview, but the public Production origin must be reachable for normal users and store callbacks.
- Rollback is an application rollback only. Database compatibility must be preserved or repaired separately.

Sources: [Environment variables](https://vercel.com/docs/environment-variables), [Deployment Protection](https://vercel.com/docs/deployment-protection).

## Supabase

- Production requires intentional project separation, RLS on exposed tables, least-privilege grants, secure `SECURITY DEFINER` functions, backups and an owner-tested restore plan.
- Auth Site URL and redirect allowlist must use exact Production URLs. Preview wildcard patterns must not become broad Production redirects.
- Leaked-password protection is a paid-plan feature. It is currently disabled and is therefore an owner/cost decision, not a completed security control.
- Supabase backups do not replace a tested application and Storage recovery procedure.

Sources: [Production checklist](https://supabase.com/docs/guides/deployment/going-into-prod), [Product security](https://supabase.com/docs/guides/security/product-security), [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [Password security](https://supabase.com/docs/guides/auth/password-security), [Backups](https://supabase.com/docs/guides/platform/backups).

## Google OAuth

- Redirect URIs must match exactly. OAuth state/PKCE must bind the initiating browser session to the callback.
- Client secrets remain server/provider configuration and never enter the browser bundle or repository.
- The Production consent screen, OAuth client and redirect domain need a separate owner-controlled review.

Source: [Google OAuth 2.0 web-server flow](https://developers.google.com/identity/protocols/oauth2/web-server).

## Google Play Billing

- Android digital subscriptions use Play Billing. The app sends the purchase token and product identifier to a secure backend; the client does not grant entitlements.
- Pending purchases do not grant access. Initial subscriptions must be acknowledged after verification.
- Real-time developer notifications are change signals only. The backend retrieves authoritative purchase state and deduplicates notification IDs.
- Internal Testing must cover purchase, pending, cancel, grace, expiry, refund, restore, upgrade, downgrade and account conflict before Production activation.

Sources: [Integrate Play Billing](https://developer.android.com/google/play/billing/integrate), [Security](https://developer.android.com/google/play/billing/security), [RTDN reference](https://developer.android.com/google/play/billing/rtdn-reference), [Subscription lifecycle](https://developer.android.com/google/play/billing/lifecycle).

## Health Connect and Play declarations

- Every requested Health permission needs a user-visible purpose and corresponding declaration. Kryvio's current Android manifest requests optional read-only fitness signals.
- Google Play Data Safety is required outside internal-only distribution, including closed/open testing and Production.
- Store declarations must reflect the exact final AAB and real data flows, including processor transmission.

Sources: [Publish Health Connect apps](https://developer.android.com/health-and-fitness/health-connect/publish?hl=en), [Health data types](https://developer.android.com/health-and-fitness/health-connect/data-types?hl=en), [Play Data Safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en), [Internal Testing](https://support.google.com/googleplay/android-developer/answer/9845334?hl=en).

## Stripe

- Webhook signatures must be verified against the raw request body.
- Event IDs must be stored for idempotency. Subscription state and price mapping remain server authoritative.
- Live events, live keys and Production checkout remain locked until operator, product, price, tax, refund and legal gates are approved.

Sources: [Stripe webhooks](https://docs.stripe.com/webhooks), [Stripe subscriptions](https://docs.stripe.com/billing/subscriptions/overview), [Entitlements](https://docs.stripe.com/billing/entitlements).

## Cost and owner gates

No paid service was purchased or upgraded. Potential cost decisions include Supabase paid security/backup capabilities, a custom domain/mail service, error monitoring, Google Play enrollment and payment-provider fees. Each requires owner review before activation.
