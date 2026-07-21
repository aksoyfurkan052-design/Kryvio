# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Account Deletion Contract

Public information route: `/account-deletion`. Authenticated endpoint: `DELETE /api/privacy/account`.

## User flow

1. User opens Privacy/Data controls in Settings or the public deletion instructions.
2. Authenticated deletion requires a session whose last sign-in is no more than 15 minutes old.
3. User explicitly enters `DELETE KRYVIO`.
4. Client sends an authenticated, idempotency-keyed DELETE request.
5. Server removes private feedback screenshots, service-only billing events, matching beta invite bindings, and the Supabase Auth user.
6. Auth-user deletion cascades only rows whose deployed foreign keys are correctly configured with `ON DELETE CASCADE`.
7. Mobile invokes atomic logout cleanup: invalidate memory, stop refresh, clear queues/retries/account preferences, cancel briefing and supplement notifications, clear temporary files, remote sign-out where possible, then local sign-out.
8. Web signs out and returns to the public app.

## Included by current export/deletion design

- Auth identity and account-linked profile/settings/calibration.
- Nutrition, scan structure, meals, recipes, training, workouts, check-ins, Health summaries/connections, recovery/intelligence, Coach structures, supplements, social/beta data, legal acceptances, and subscription rows when schema foreign keys cascade correctly.
- Private feedback file objects through explicit storage removal.
- Billing purchase events and invite bindings through explicit service-role removal.
- Account-scoped mobile queues, retries, briefing receipt, onboarding drafts, sync timestamps, reminders, temporary files, and local session through atomic cleanup.

## Not proven by this endpoint

- Deletion from database backups, Vercel/Supabase/provider logs, AI provider transient systems, PostHog/Vercel Analytics, support email, Google Play, Stripe, or legally required finance records.
- Deletion of data in a table missing an appropriate account foreign key or absent from the deployed migration set.
- Immediate deletion from an offline device that never receives the successful server response.

These require processor procedures, retention decisions, and E2E evidence.

## Failure behavior

- Invalid confirmation: reject without deletion.
- Session not recent: return `reauthentication_required`; do not silently delete.
- Missing service configuration or database/storage failure: return a generic failure; do not report success.
- Temporary data/bootstrap failure must not force account deletion or automatic logout.

## Google Play preparation

The public URL provides deletion information without requiring the installed app. Final Play Console submission must use a stable public URL, identify the app/developer, explain the deletion process and retained categories, and be tested in production-like hosting. See [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en).

## Required E2E proof before release

- Dedicated QA account with records in every account-linked table and a private feedback image.
- Recent-auth failure then successful reauthentication/deletion.
- Auth login impossible after successful deletion.
- Two-account isolation: account B remains unchanged.
- Export before deletion, expected remote deletion, storage deletion, local queue/secure-storage cleanup, and notification cancellation.
- Documented provider/backups/support retention outcomes.

