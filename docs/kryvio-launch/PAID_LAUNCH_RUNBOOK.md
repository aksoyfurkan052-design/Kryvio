# Paid Launch Runbook

## Preconditions

- public web release, Production migration, Auth, support, legal/operator and account-delete gates complete;
- approved Pro/Ultra product policy, prices, tax/refund/cancellation wording;
- Stripe test matrix and Play Internal Testing matrix complete;
- monitoring, webhook alerting, backup/restore and incident owners assigned;
- signed artifacts and store declarations approved.

## Web sequence

1. Create Stripe live products/prices under owner approval.
2. Configure live webhook endpoint/secret and exact Production price IDs.
3. Verify live-mode environment isolation while Production enable remains disabled.
4. Run authorized low-risk owner purchase/refund only after legal/support approval.
5. Verify webhook signature, ordering, idempotency, entitlement, portal, cancel, grace/expiry and receipt/support.
6. Enable `paid` release and Stripe Production gate in one reviewed change window.

## Android sequence

1. Complete signed AAB/Internal Testing runbook.
2. Configure products/base plans/offers, service account and RTDN.
3. Pass purchase lifecycle, restore, account conflict, refund and reinstall.
4. Approve Data Safety/Health/legal/store content.
5. Enable Google billing Production gate only for the approved release.
6. Promote track only after separate owner approval.

## Rollback / disable

- Disable provider Production gate first; existing server entitlements remain authoritative.
- Roll back Vercel only to a schema-compatible deployment.
- Do not delete subscriptions or user data during incident response.
- Reconcile provider state server-side after outage; never trust local cached plan claims.

## Hard stops

No live product creation, billing activation, store upload/promotion, purchase, refund or deployment occurred in this workblock.
