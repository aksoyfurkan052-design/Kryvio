# Account Public Release Audit

## Inventory

Web and Android expose account/profile, plan, locale, Morning Briefing, devices/Health state, supplements, legal documents, support, privacy controls, data export, account deletion and logout. Android groups these in the system/account area; web exposes Profile, Settings, Membership and Devices routes.

| Requirement | Current evidence | Status |
| --- | --- | --- |
| display name and email | Auth/profile source; no internal UUID presentation | PASS |
| plan/status | server capability/subscription snapshot | PASS |
| profile/goal/weight | canonical persisted data; no fake trend | PASS |
| locale/units/timezone | persisted settings and shared formatters | PASS |
| Membership | provider catalog and server plan | PARTIAL: providers disabled |
| Devices | permission, availability, freshness and sync separated | PASS in Preview evidence |
| Privacy controls | consent, export and delete are never paywalled | PASS |
| Legal/support links | public routes present | PARTIAL: operator/mail verification open |
| logout | account-scoped cleanup and no back-navigation into sensitive UI | PASS in prior automated/device evidence |
| version/build | Android package has version identity; not required as a primary row | PASS |

## Remaining golden paths

- Fresh public account: register -> confirm -> onboard -> Account -> Profile -> Membership -> Devices -> Privacy -> Export -> Legal -> Support -> Logout.
- Existing synthetic paid account: current plan -> manage -> restore -> logout/relogin.
- Large text, DE/EN/TR, offline cached state, stale plan, provider error and account switch.
- High-volume export with more than provider default page size.
- Disposable account deletion only after separate owner authorization.

## Verdict

`PARTIAL — presentation and account-scoping are ready; Production and destructive E2E gates remain.`
