# Kryvio Judge Test Guide

This guide is designed to explain the product in five minutes without exposing a personal account or requiring a wearable.

## Recommended Platform

### Fastest path

- Latest stable Chrome on desktop
- Existing web build: `https://kryvio-v24-adaptive-i18n.vercel.app`
- A dedicated closed-beta judge account supplied privately in Devpost testing instructions

### Native path

- Android 14 or newer with a privately supplied debug/internal-test build
- Health Connect is optional for the core judge path
- Native Health, camera, barcode, notification, app-link, and billing behavior cannot be validated in a desktop browser

The latest local Readiness and Legal/Protection APK has not been installed on the physical Samsung because the device is currently unavailable. Do not label that artifact as physically accepted.

## Account Requirements

Provide credentials privately through Devpost. Do not commit them.

The account must:

- use a synthetic name and non-personal email alias;
- have no admin or owner privileges;
- have no payment method or real subscription purchase;
- contain no real Health Connect records, meal photos, body complaints, or coach history;
- be invited through the normal beta process;
- have legal/onboarding state completed only with synthetic values;
- remain available free of charge through the judging period.

**Current status:** a dedicated synthetic Ultra beta account was created, auto-confirmed, calibrated with non-identifying values, and verified through the deployed login, legal gate, onboarding completion, starter-plan creation, and dashboard bootstrap. Credentials are stored only in the private Devpost judge field and are intentionally absent from the repository.

## Fastest Test Path

### 0. Optional 60-second orientation

Open `/demo` before signing in.

Expected: a three-step synthetic walkthrough of a daily decision, reviewable meal estimate, and workout set interaction. The page states that it uses sample data and stores nothing.

Limit: this route does not call the authenticated backend and is not persistence or AI-provider evidence.

### 1. Sign in

Use the private judge account.

Expected:

- the closed-beta gate accepts the account;
- no owner MFA or payment details are required for the judge account;
- an already completed synthetic onboarding opens Today;
- a temporary data failure does not force a second login.

If a fresh account is provided instead, the owner must first verify that invite, legal acceptance, calibration, and starter-plan creation all work in the deployed environment.

### 2. Today

Expected:

- one dominant daily decision;
- one primary action matching that decision;
- compact readiness meaning, not an unexplained zero;
- daily plan rows for nutrition, training, check-in, and supplements when available;
- missing/stale signals identify the problem and a repair action;
- `Why?` opens evidence from the same recommendation version.

Do not expect real wearable data in the judge account. An honest missing-data state is valid.

### 3. Recovery

Expected:

- meaning-first recovery state;
- the same readiness state used on Today;
- at most four prioritized drivers;
- confidence, freshness, used signals, and missing signals behind progressive disclosure;
- no medical diagnosis.

Open `Why?` and verify that recommendation title, reason, confidence band, and signal freshness remain consistent.

### 4. Body Check-in

Open the check-in from Recovery or Quick Add and choose a non-red-flag synthetic state such as mild leg soreness.

Expected:

- front/back body region selection and text alternative;
- sensation and intensity controls;
- review before save;
- a refresh of relevant daily intelligence after confirmation;
- no claim that the user has an injury.

Avoid saving chest pain, breathing difficulty, or another red-flag state during a short judge walkthrough unless the safety flow is the explicit test target.

### 5. Training

Expected:

- today's planned session or an honest empty state;
- visible reason for a real check-in-related adjustment, if one exists;
- explicit start action;
- set fields, RPE, timer, and completion controls in the session flow.

Known limitation: the latest local build does not yet have a newly recorded physical start-pause-kill-restore-finish golden path. Do not claim that full sequence in the video unless retested.

### 6. Nutrition

Expected:

- calorie and protein consumed/target/remaining values;
- macro progress without a duplicated macro summary;
- meal timeline or a useful empty state;
- quick access to Food Scan, barcode, and search.

Changing grams in a reviewed item must deterministically rescale available nutrients from its reference profile.

### 7. Food Scan

Use a non-personal test image containing a clearly visible simple meal.

Expected when AI Gateway is configured:

- real preparation/analysis state without fake percentages;
- visible components only;
- uncertainty and at most one hidden-oil/sauce question;
- editable grams;
- nutrition references where available;
- explicit confirmation before save;
- a safe error/manual fallback on provider timeout or schema failure.

If the environment returns `gateway_not_configured`, do not retry indefinitely. Use manual food search and record the provider configuration as a limitation.

### 8. Barcode

Scan or enter a known product code.

Expected:

- debounced single resolution;
- product name/source or a clear not-found/network state;
- calories, protein, carbohydrates, fat, and available micronutrients when the source provides them;
- portion/gram editing and deterministic scaling;
- review before save.

### 9. Coach

Ask: `Why is this my main action today?`

Expected when configured:

- direct answer grounded in the server-built current context;
- basis/used signals and uncertainty;
- no invented health values;
- any proposed action requires confirmation;
- safe local fallback when the provider is unavailable.

Do not use private symptoms or personal health details in the prompt.

## Known Limitations

- Invite-only beta and private account required for authenticated evaluation.
- Latest local migration has not been applied to the deployed environment.
- The deployed URL may not include the newest unpromoted local code.
- Live AI depends on configured models, quota, and provider availability.
- Health Connect is Android-only and no fake records are supplied.
- Store purchase/restore is not part of the recommended judge path.
- Newest APK lacks current physical-device acceptance.
- Git provenance and GPT-5.6 evidence remain submission blockers.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Closed-beta access denied | Confirm the judge email exists in the server-side invite list |
| Legal/calibration cannot save | Confirm the additive migration exists in the selected Supabase environment |
| Web bootstrap fails | Retry once; verify session, API origin, and Supabase configuration |
| Native CORS fails | Use the approved stable API origin and required `X-Kryvio-Timezone` header |
| Food Scan unavailable | Verify AI Gateway model configuration; use manual search as fallback |
| Barcode has incomplete nutrients | Source may not provide them; do not interpret missing values as zero |
| Health shows no data | Check Android permission and source freshness; web cannot read Health Connect |
| Android cannot reach local API | Use `http://10.0.2.2:3000` for emulator or a reachable LAN/preview URL for device |
| App is offline | Cached data should remain marked stale/offline; retry after network returns |

## Privacy Check Before Judge Access

- Verify the account has only synthetic data.
- Clear prior coach history and private images.
- Do not reuse the owner account.
- Do not grant billing, admin, or service-role privileges.
- Review notification content and screenshots before sharing.
