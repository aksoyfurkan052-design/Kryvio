# Kryvio V47 Subscriptions

## Positioning

- Free: evaluation with small server-controlled AI quotas.
- Pro: complete tracking, capture, planning and device synchronization.
- Ultra: adaptive interpretation across nutrition, training and recovery.

## Capability Policy

Pro includes barcode, food scan, cookbook, Health sync, supplements, workout tracking, body check-in, meal history and basic trends.

Ultra adds readiness, personal baselines, adaptive nutrition/training suggestions, evidence views, data-aware coach, weekly review and advanced insights.

No screen checks plan names directly. It checks a named capability snapshot from the bootstrap contract.

## AI Quotas

| Plan | Coach/day | Coach/month | Food scans/month |
| --- | ---: | ---: | ---: |
| Free | 3 | 90 | 5 |
| Pro | 30 | 600 | 60 |
| Ultra | 100 | 2000 | 250 |

The server is authoritative. The client displays usage but cannot alter it.

## Providers

- Web: Stripe test-mode catalog, checkout and portal.
- Android: Google Play Billing products `kryvio_pro` and `kryvio_ultra`.
- Localized price and billing period come from the provider catalog.
- Production purchase remains disabled during Closed Beta.

## Google Verification

1. Native client receives a signed Play purchase.
2. Client sends product ID, purchase token and idempotency key to Vercel.
3. Server verifies package/product/token with Google Play Developer API.
4. Server checks account conflicts and purchase state.
5. Server acknowledges an eligible purchase.
6. Subscription row is updated using service role.
7. Raw token is never exposed through Supabase Data API or bootstrap.
8. RTDN later reconciles cancellation, grace, hold and renewal events.

## External Release Blockers

- Google Play product/base-plan configuration.
- Play service-account credentials and API access.
- Internal Testing license testers.
- Final legal operator details and review.
