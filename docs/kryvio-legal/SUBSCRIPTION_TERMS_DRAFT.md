# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Subscription Terms Draft

Runtime route: `/subscription-terms`. Production purchases remain disabled.

## Required disclosure contract

- Show product name, localized store price, currency, billing period, tax treatment as returned by the active billing catalog.
- Explain automatic renewal, renewal timing, cancellation path, continued access until period end, payment failure, pending state, grace period, and restoration only where the store/provider supports them.
- Disclose trial or introductory offer only when returned by the store catalog; include eligibility and post-offer price.
- Explain upgrade/downgrade timing and which stored data remains available after downgrade. Do not delete account data merely because a paid capability becomes unavailable.
- Explain that Google Play purchases are managed through Google Play and web purchases through the configured web billing provider. Do not route Android digital-subscription purchases around Play Billing.
- Provide visible purchase cancellation, failure, pending, verification, entitlement-delay, restore, no-purchase, offline, and account-conflict states.
- Keep “Restore purchases” and account/privacy functions available without a subscription.
- Refunds follow the applicable store/provider and mandatory law; do not promise unsupported in-app refund control.
- Price/service changes require transparent notice and the applicable store/consumer process.
- Withdrawal/cancellation rights, immediate digital performance, and Austrian/EU consumer wording are `LEGAL_REVIEW_REQUIRED`.

## Current technical truth

- Android catalog products are intended as `kryvio_pro` and `kryvio_ultra`; final Play Console configuration is not verified.
- Server verification, token hashing, acknowledgement flow foundations, RTDN endpoint, entitlement synchronization, and restore endpoint exist.
- Stripe exists only as an optional server-side test path.
- Store prices are not hardcoded by the billing catalog.
- Production purchases are gated off during the closed beta.
- Physical Internal Testing purchase/restore/cancel/grace-period evidence is not complete.

## Plan value

Pro is the full tracking/planning layer; Ultra is the adaptive interpretation layer. Exact capability and usage-policy truth is in `PLAN_DISCLOSURE_MATRIX.md`. Ultra Food Scan is unlimited for normal personal use under the separately disclosed Fair Use draft; it has no hidden regular daily or monthly scan quota. Do not market unavailable monthly reports, unsupported forecasts, clips, or broader "unlimited AI" claims.
