# Billing Architecture Final

## Product contract

- Free is a usable daily tracking loop, including three server-counted Food Scans per local day.
- Pro is the complete tracking/planning product with 30-day analytics and a centrally configured Food Scan allowance. The current 60/month value is still marked as a product decision requiring final approval.
- Ultra is the adaptive intelligence/concierge layer with 90-day analytics and `fair_use_unlimited` Food Scans for normal personal use.

Prices are never hardcoded into product UI. Web uses Stripe catalog formatting; Android uses Google Play `ProductDetails` localized prices.

## Web / Stripe

1. Authenticated catalog retrieves configured recurring prices from Stripe.
2. Checkout requires an idempotency key, account rate limit and server plan/price mapping.
3. Customer and subscription metadata bind the provider object to the Kryvio user.
4. Webhook verifies raw-body signature, environment/livemode, unique event ID, one subscription item, configured unique price and user/customer consistency.
5. Server writes authoritative subscription state; the client refreshes capabilities.
6. Billing Portal provides manage/cancel behavior when configured.

Production checkout requires all three gates: `KRYVIO_RELEASE_MODE=paid`, Production billing enable flag, and valid live provider configuration.

## Android / Google Play

1. Native Billing Client 9.1.0 queries `kryvio_pro` and `kryvio_ultra` products/base plans.
2. Native flow supplies an obfuscated account identifier.
3. Purchase token and product ID go to Kryvio API; the app never unlocks a plan locally.
4. Backend checks token ownership, calls Android Publisher API, maps lifecycle state, acknowledges entitled initial subscriptions and stores only a token hash.
5. Restore re-verifies each current purchase server-side.
6. RTDN identity and message ID are verified/deduplicated; the server fetches current authoritative purchase state.

## Current limitations

- No live Stripe products/prices/webhook are configured.
- No Play product/base-plan/Internal Testing matrix is completed.
- Stripe out-of-order event ordering needs a persisted provider event timestamp/version before paid launch.
- Tax, invoice/receipt, refund and customer-support operations require provider/operator review.
- Production schema lacks current billing/runtime objects.

## Gate

`PAID BILLING DISABLED — OWNER PROVIDER, PRODUCT, LEGAL AND E2E APPROVAL REQUIRED`
