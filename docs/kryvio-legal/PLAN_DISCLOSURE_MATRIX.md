# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Free, Pro and Ultra Disclosure Matrix

This matrix is derived from `packages/core/src/entitlements.ts` and server-side quota enforcement. Store price and billing period must come from the active store catalog. Production purchases remain disabled.

| Capability | Free | Pro | Ultra |
| --- | --- | --- | --- |
| Nutrition tracking | Included | Included | Included |
| Workout tracking | Included | Included | Included |
| Barcode Scan | Only while issued credits remain | Included | Included |
| AI Food Scan | 3 per local day | 60/month (current safe policy; final value pending) | Unlimited for normal personal use; Fair Use applies |
| Coach analysis | Preview only | Rule/help surface only | 100/day, 2,000/month across the current Coach-analysis bucket |
| Cookbook | Not included by default | Included | Included |
| Device Sync | Not included by default | Included | Included |
| Supplements | Not included | Included | Included |
| Body check-in | Included | Included | Included |
| Basic trends | Not included | Up to 30 days | Up to 90 days |
| Readiness and advanced recovery | Not included | Not included | Included |
| Personal baselines | Not included | Not included | Included |
| Adaptive nutrition/training | Not included | Not included | Included |
| Recommendation evidence / Why Today | Not included | Not included | Included |
| Data-aware Coach | Not included | Not included | Included |
| Weekly report / advanced insights | Not included | Not included | Included where the implemented data coverage supports it |
| Advanced forecasts | Not included | Not included | Capability exists, but UI must not make a forecast without sufficient real model/data support |

## Product positioning

- **Free** provides a useful entry experience and limited trials; it must not be deliberately broken.
- **Pro** is the complete tracking and planning product.
- **Ultra** is the adaptive interpretation layer: Readiness, baselines, cross-domain recommendations, evidence, adaptive suggestions, and reports supported by real data.

## Required disclosures

- Usage limits come from the authenticated server snapshot, not client claims.
- The Free Food Scan allowance resets by the account-local Day Key, not at UTC midnight.
- Ultra Food Scan uses `fair_use_unlimited`: there is no normal hidden daily or monthly scan quota. Technical abuse throttling remains separate.
- The Pro value of 60 scans/month is the retained safe runtime policy and remains `PRODUCT_DECISION_REQUIRED` before paid launch.
- Prices, taxes, duration, renewal, and offers come from Google Play or the configured web billing catalog.
- Privacy, account deletion, export, support, and purchase restoration are never paywalled.
- No plan promises diagnosis, injury prevention, guaranteed results, or complete AI accuracy.
- Features without end-to-end evidence, including production billing, monthly review, certain forecasts, and real exercise clips, must not be marketed as live.
- Fair Use wording is an active runtime disclosure draft, not a completed professional legal review.
