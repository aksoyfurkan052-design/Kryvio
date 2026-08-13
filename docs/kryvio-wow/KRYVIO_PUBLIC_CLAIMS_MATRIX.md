# Kryvio Public Claims Matrix

Status date: 2026-08-13

This matrix governs Devpost copy, screenshots, captions, video narration and
public repository language. It does not authorize publication.

## Classification

- **VERIFIED**: directly supported by the frozen RC1 source and recorded tests.
- **QUALIFIED**: demonstrated within a stated environment or dependency.
- **HYPOTHESIS**: product or market thesis that has not been measured.
- **REMOVE**: unsupported, misleading or inappropriate for a wellness product.

## Approved claims

| Claim | Class | Public-safe wording | Evidence or boundary |
| --- | --- | --- | --- |
| Kryvio runs on responsive web and Android | VERIFIED | `Responsive web and Android application` | Next, mobile, Capacitor and Android builds passed for RC1. |
| Kryvio supports English, German and Turkish system copy | VERIFIED | `Available in English, German and Turkish` | Locale and regression coverage in the RC1 test suite. User/provider content is not automatically translated. |
| Today presents one prioritized next action | VERIFIED | `Kryvio turns the current Product Truth into one clear next action` | Canonical bootstrap and shared view models; five demo rehearsals returned one stable Today recommendation. |
| Training adaptation is server-authoritative | VERIFIED | `Training changes are proposed by server-authoritative rules` | Preview progression evidence and security checks. |
| Training changes require confirmation and can be reverted | VERIFIED | `Preview, confirm and undo a bounded training change` | Synthetic Preview path: 55 kg to 57.5 kg, then exact revert and replay checks. |
| Offline writes are durable and account-bound | VERIFIED | `Supported offline changes replay exactly once and stay account-bound` | Existing mutating-offline replay and two-account evidence. Do not generalize to every write. |
| Kryvio has more than 1,000 automated tests | VERIFIED | `1,085 automated tests across 200 test files` | Frozen RC1 command evidence. |
| Dependency audit is clear | VERIFIED | `No known npm dependency vulnerabilities at the RC1 audit` | `npm audit` result at RC1; this is time-bounded, not a security guarantee. |
| Kryvio was physically smoke-tested on Samsung | VERIFIED | `Core Android navigation, Back, locale, cached offline start and reconnect were smoke-tested on Samsung` | Existing RC1 physical matrix. Do not call it a complete device certification. |
| Food Scan analyzes a meal image | QUALIFIED | `In Preview, Food Scan identified visible components for user review before saving` | Fresh configured-provider capture passed with the repository synthetic meal scene. Provider availability, image quality and quota apply; publication license still needs owner verification. |
| Coach starts from canonical daily context | VERIFIED | `Coach shows the same current decision and readiness used by Today` | Fresh Coach-home capture matches Today. |
| Health Connect is supported | QUALIFIED | `Optional Android Health Connect reads permitted signals and reports missing or stale data` | Requires compatible Android device, permission and source data. Do not imply a live wearable connection in demo media. |
| Readiness is personalized | QUALIFIED | `Readiness can use a personal baseline after sufficient valid data` | Synthetic Preview fixture used nine baseline days. No medical or universal accuracy claim. |
| Kryvio learns from outcomes | QUALIFIED | `Confirmed outcomes can inform bounded future progression decisions` | Exercise-response and adaptation contracts; avoid promising improved outcomes. |
| Kryvio is closed-beta ready | QUALIFIED | `The RC1 technical core passed; distribution, legal, signing and store gates remain` | Local and Preview evidence only. Not a public-launch claim. |

## Hypotheses

These statements may appear only as product hypotheses, never as measured
results:

- Kryvio can reduce daily decision effort.
- A single cross-domain action may improve adherence.
- Reversible adaptation may increase trust and retention.
- Users may pay for an adaptive intelligence layer.
- The addressable fitness/wellness market may support the product.

## Removed claims

Do not publish any of the following:

- guaranteed body transformation, performance or retention;
- medically accurate readiness or injury prevention;
- `always correct`, `impossible to hack` or equivalent security absolutes;
- autonomous plan changes without confirmation;
- live Health Connect data when no live device/source is shown;
- public-launch, store-ready or Production-ready status;
- legal, GDPR or Google Play compliance as a completed certification;
- `Built with GPT-5.6` or `Kryvio uses GPT-5.6` without exact model evidence;
- any claim that the current Coach generated answer is grounded or consistent;
  fresh provider runs contradicted canonical workout and HRV state;
- unlimited usage without the visible Fair Use and provider dependency context.

## Canonical public positioning

**Hook:** You track everything. Kryvio tells you what to do next.

**Value proposition:** Kryvio removes the guesswork from getting in shape by
turning training, nutrition, recovery and health data into one clear, adaptive
next action.

This is product positioning, not a promise of health or performance outcomes.
