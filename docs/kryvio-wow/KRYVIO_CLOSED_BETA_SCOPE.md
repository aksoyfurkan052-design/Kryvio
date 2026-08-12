# Kryvio Closed Beta Scope

Status: technical RC passed; external distribution and operational gates remain.

## Purpose

The closed beta validates whether Kryvio's daily decision loop is useful and
trustworthy for adults who already track training and nutrition. It is not a
public launch, medical study, store billing launch or promise of continuous
service.

## Included product scope

- invite-only adult onboarding;
- Today, Morning Briefing and canonical evidence;
- manual nutrition, food search, barcode and configured Food Scan;
- training plans, workout logging, durable session restore and bounded
  progression proposals;
- Recovery, optional Health Connect reads and Body Check-in;
- supplements, standard reports and account data controls;
- Coach explanations and confirm-first reversible actions;
- DE, EN and TR system copy;
- responsive web and Android QA distribution.

## Explicit exclusions

- public paid checkout;
- medical diagnosis, treatment or injury-prevention claims;
- guaranteed Health/device coverage;
- Production demo seeds or Test Clock;
- public owner/admin account access;
- automated permanent plan changes without confirmation;
- public store promotion before Internal Testing;
- iOS as a release gate for this beta.

## Participants and accounts

- Adults only under the current product assumption.
- Every participant receives an ordinary server-bound beta account.
- Owner access is separate from participant/judge access.
- Demo/judge accounts use synthetic data and no payment method.
- Two-account isolation remains a mandatory regression gate.
- Account export remains available regardless of plan.

## Distribution options

| Channel | Current suitability |
| --- | --- |
| Owner/local QA debug APK | suitable for controlled device verification |
| Vercel Preview | suitable only when exact commit/environment is identified |
| Direct unsigned release APK | prohibited |
| Signed private APK | possible after owner signing review |
| Google Play Internal Testing | preferred beta channel; still blocked |
| Production public web/store | out of scope |

## Operational minimum before inviting external testers

- exact signed or hosted artifact and rollback owner;
- tested support and privacy role-mailboxes;
- stable privacy and account-deletion information URLs;
- disposable-account deletion E2E or a documented beta limitation accepted by
  the owner and legal reviewer;
- incident, access revocation and secret-rotation contacts;
- no personal/demo data in screenshots or shared credentials;
- known limitations supplied with the invitation;
- monitoring that excludes Health, meal, body and Coach payloads.

## Beta success signals

Collect privacy-safe product events only:

- first canonical decision opened;
- explanation opened;
- primary action opened/completed;
- proposal accepted/rejected/undone as generic event types;
- offline recovery success;
- qualitative feedback on clarity and trust.

Do not attach weights, meals, Health values, symptoms, body regions,
recommendation text or Coach text to analytics.

## Stop conditions

- cross-account data exposure;
- plan elevation from client state;
- unconfirmed permanent adaptation;
- repeatable data loss or duplicate mutation;
- sensitive values in logs/analytics;
- crash/ANR in the core loop without safe recovery;
- inability to revoke a tester account or artifact.

## Readiness

`PARTIAL`

The RC code/build and controlled Samsung smoke pass. External closed-beta
distribution remains gated by signed/hosted artifact identity, operational
support/privacy readiness and the separately authorized account-deletion proof.
