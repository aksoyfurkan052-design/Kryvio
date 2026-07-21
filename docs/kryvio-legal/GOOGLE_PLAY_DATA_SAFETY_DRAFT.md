# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Google Play Data Safety Draft

This is form-preparation material, not a submitted or approved Play Console declaration. Re-audit the exact release AAB, SDK dependency tree, production environment, providers, and policies before submission.

## App-level answers to verify

| Play data category | Current technical behavior | Collected / temporary | Shared | Required / optional | Main purpose |
| --- | --- | --- | --- | --- | --- |
| Personal info: name, email, user ID | Account and profile data sent to Supabase/Kryvio backend | Collected for accounts | Processor classification/form answer requires review | Required for account; some profile fields optional | Account management, security, personalization |
| Health and fitness: Health info / fitness activity | User-selected Health Connect reads; derived daily summaries sent to backend | Collected only after OS permission and separate in-app consent | Processor/provider classification requires review | Optional | Recovery/readiness/trends and user-requested personalization |
| Health and fitness: body/weight/check-in | User-entered or permitted source data sent to backend | Collected | Requires processor analysis | Optional except selected onboarding inputs | Tracking, goals, conservative training adaptation |
| Photos | Meal/feedback images leave device when user explicitly submits them | Food image intended temporary; feedback screenshot retained privately | AI/storage processor classification requires review | Optional | Food analysis or support |
| App activity: app interactions | Only after optional analytics opt-in; strict metadata allowlist | Collected when opted in | PostHog/Vercel classification requires review | Optional | Analytics/product improvement |
| App activity: search/other user content | Food query may be sent to Kryvio food lookup and external food providers; Coach message sent to Kryvio/AI provider | Collected/processed for requested function | Provider classification requires review | Optional | App functionality |
| Financial info: purchase history | Product/purchase state and server-verification metadata | Collected when billing is used | Google Play/Stripe classification requires review | Optional | Subscription and fraud prevention |
| Device or other IDs | Session/account ID, provider/device connection metadata, operational trace/request IDs | Collected | Provider classification requires review | Mostly required for security/function | Security, account isolation, diagnostics |
| App info/performance | Hosting operational errors; no dedicated crash SDK found | Provider-dependent | Provider classification requires review | Required operationally | Reliability/security |

Do not mark “not collected” merely because Kryvio stores only a derived daily summary. Transmission off-device can still be collection under the form definitions. Do not mark “not shared” until Google’s service-provider exceptions and every configured recipient are reviewed for the exact production behavior.

## Security and user controls

- HTTPS/TLS endpoints; Android cleartext traffic disabled.
- Account-scoped RLS and authenticated APIs.
- Export available in Settings.
- In-app deletion plus public deletion-information URL at `/account-deletion`.
- Health access is permission-controlled and optional; separate health/wearable consent can be withdrawn.
- Analytics is optional and off until an explicit decision.
- Android backup disabled for app data.

“Encrypted in transit” must be confirmed for every production recipient and should not imply end-to-end encryption.

## Health Connect and health-app declarations

- Declared Android permissions are read-only and limited to steps, active/total calories, heart rate, sleep, resting heart rate, HRV, exercise, distance, and weight.
- The release must explain each requested type in the Health Apps declaration and user-facing permission rationale.
- Request only data needed for visible user features and preserve operation when users deny or partially grant access.
- Confirm the app category, wellness wording, privacy-policy link, and medical disclaimer against [Google Play Health Content and Services](https://support.google.com/googleplay/android-developer/answer/16679511?hl=en) and the [Health Apps declaration](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en).

## Submission checklist

1. Generate dependency report from the final release AAB.
2. Confirm active production providers and every transmitted field.
3. Complete Play Data Safety with operator/legal review.
4. Complete Health Apps declaration and permission justifications.
5. Enter stable privacy and account-deletion URLs.
6. Verify export/deletion using a Play Internal Testing build and dedicated account.
7. Confirm retention/deletion exceptions shown to users.
8. Retest whenever SDKs, AI providers, permissions, analytics, billing, or data flows change.

References: [Data Safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en), [User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en), [account deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en), and [Health Connect permission UX](https://developer.android.com/health-and-fitness/health-connect/ui/permissions).

