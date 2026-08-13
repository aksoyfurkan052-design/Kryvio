# Closed Beta Launch Plan

Closed Beta is the only near-term distribution mode supported without completing every public/paid gate. It must still use a stable remote backend, real support path, privacy notice and account-safe data handling.

## Cohort

- Up to 20 invited adults aged 18+.
- Synthetic/demo accounts for judges; personal accounts only for voluntary tester use.
- No medical-use recruitment and no promised health outcomes.
- A balanced device/locale matrix covering Samsung/other Android, web, DE/EN/TR and Health Connect/no wearable.

## Entry requirements

- exact reviewed source SHA and QA/Closed-Beta release identity;
- signed distribution artifact through an approved private channel;
- remote API/Supabase target that does not depend on localhost or ADB;
- working signup/login/recovery/logout;
- Privacy, Terms, Health/AI, Support and account-deletion information reachable;
- support/privacy/security role mailboxes verified;
- known-limitations notice and consent boundaries visible;
- Production billing disabled; invited Ultra access does not require payment data.

## Test waves

1. Five internal testers: auth, onboarding, Today and crash/touch baseline.
2. Ten product testers: Nutrition, Training, Recovery, Coach, offline/reconnect and account switch.
3. Five reliability testers: Health permission combinations, process death, long sessions, export and support.

## Feedback and severity

| Severity | Definition | Response |
| --- | --- | --- |
| P0 | data exposure/loss, auth bypass, wrong account, payment or app unusable | disable affected path; immediate owner review |
| P1 | core golden path blocked with no safe fallback | stop cohort expansion; fix and retest |
| P2 | degraded noncritical feature or confusing recovery path | prioritize within beta cycle |
| P3 | polish/copy/minor layout | backlog with evidence |

Feedback screenshots are optional, re-encoded and private. Testers must not send passwords, tokens, payment credentials or raw Health exports.

## Known limitations to disclose

- wellness/performance support only, not diagnosis or treatment;
- AI/provider features can be unavailable and require user confirmation;
- incomplete/missing wearable signals reduce confidence;
- payments remain disabled until separate paid-launch approval;
- legal copy and public operator launch remain under professional/owner review.

## Exit criteria

- no unresolved P0/P1;
- auth/onboarding/core loop/account/export/logout pass across target matrix;
- crash/ANR monitoring and support ownership active;
- account isolation/offline queue checks pass;
- owner approves the next cohort or public-beta gate explicitly.
