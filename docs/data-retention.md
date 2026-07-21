# Kryvio Data Retention

This document describes the implemented product behavior. It is not a substitute for the final privacy notice or legal review.

## Wearable data

- Health Connect and Apple Health raw records stay on the device.
- Kryvio stores only daily summaries, source, measurement method, timezone, and freshness.
- Withdrawing wearable consent deletes stored wearable summaries, wearable-sourced body weights, device connections, and Recovery, Daily Decision, and expenditure states derived from them.
- The app remains usable with a manual check-in after wearable consent is withdrawn.

## User-entered data

- Manual check-ins, meals, workouts, profile data, and supplement routines remain until the user deletes the account or a dedicated delete action removes them.
- Account deletion removes the Supabase Auth user; account-owned rows are removed by foreign-key cascades. Private beta-feedback screenshots are removed from private storage first.

## Images and AI

- Food and Coach scan images are processed for the current request and are not stored in Supabase or Coach history.
- AI requests use the configured Gateway privacy policy. Production can require zero-data-retention providers through `AI_GATEWAY_ZERO_DATA_RETENTION=required`.

## Advertising and analytics

- Health values, meals, images, Coach text, and search content are not sent to product analytics.
- Kryvio does not use Recovery data for personalized advertising.

## User controls

- Settings provides separate personalization and wearable consent controls.
- Users can view counts and latest dates for stored Recovery categories, export their account data, or delete the entire account.
