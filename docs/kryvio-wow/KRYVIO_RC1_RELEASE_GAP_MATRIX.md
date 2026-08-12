# Kryvio RC1 Release Gap Matrix

Status date: 2026-08-12

Canonical source identity: `KRYVIO_RC_1` at commit
`1a50362409b01fbe6bffe9e455588ea2555608c3`

## Current verdicts

- Primary: **KRYVIO RC1 PASS — DEVPOST CONTENT REVIEW REQUIRED**
- Closed Beta: **PARTIAL**
- Public Paid Launch: **NOT READY**

RC pass means the reviewed source, tests, local builds and controlled Samsung
smoke passed. It does not mean the app is deployed, signed, approved by a
store, legally approved or ready for public billing.

## Gap matrix

| Priority | Gate | Current evidence | Missing proof/action | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| P0 | Source/build RC | 1085/1085 tests; TypeScript, ESLint, all web/mobile/Capacitor/Android builds pass | none for local RC | Engineering | PASS |
| P0 | Runtime core loop | 5/5 tabs, rapid transitions, Back, force-stop session, cached offline Today and reconnect pass on Samsung | repeat against final signed/deployed artifact | QA | PASS for RC |
| P0 | Account isolation | committed two-account, offline and Preview evidence; owner binding is Preview-only | rerun critical isolation on final artifact | Security/QA | PASS for RC |
| P0 | Demo fixture | fixture specification exists | create, seed, clean and rehearse non-owner synthetic account | Product/QA | BLOCKED |
| P0 | Devpost final media | script and shot list exist | public-safe screenshots, final video, public YouTube URL | Owner/Content | BLOCKED |
| P0 | GPT-5.6 evidence | Codex work is evidenced | exact timestamped GPT-5.6 task, files/commit and tests | Owner | BLOCKED |
| P0 | Devpost eligibility | existing-project disclosure drafted | owner review of entrant/guardian/rule eligibility and submission-period boundary | Owner | BLOCKED |
| P1 | Android signing | release/debug builds pass; fail-closed Gradle/CI path exists | owner upload key, signed AAB, certificate/artifact verification | Owner/Release | BLOCKED |
| P1 | Play Internal Testing | billing contracts/products and restore UI exist; public purchases disabled | catalog, purchase, pending, acknowledge, restore, RTDN, grace, refund, upgrade/downgrade | Release/Billing | BLOCKED |
| P1 | Account deletion | route, reauth, literal confirmation and cleanup contract exist | owner-authorized disposable-account E2E and provider/backups procedure | Privacy/QA | BLOCKED |
| P1 | Data Safety/Health | read-only optional Health posture documented | final AAB audit, forms, declarations and physical matrix | Owner/Legal | BLOCKED |
| P1 | Legal/operator | draft pack and fail-closed public release mode exist | operator fields, processors, retention, DE/EN/TR professional review | Owner/Legal | BLOCKED |
| P1 | Closed-beta operations | product and stop conditions documented | signed/hosted artifact, tested support/privacy contacts, rollback owner | Owner/Ops | BLOCKED |
| P2 | Mobile bundle size | functional build passes | review main product UI chunk near 613 kB before compression | Engineering | OPEN |
| P2 | Build warnings | non-blocking warnings documented | remove unused server function; track Gradle/iOS plugin warnings | Engineering | OPEN |
| P2 | Full performance telemetry | Activity and local presentation timings recorded | final-artifact first-meaningful-content and provider latency runs | QA | OPEN |

## Category summary

| Category | Current classification |
| --- | --- |
| DEVPOST | content review required: fixture, media, GPT-5.6 proof and eligibility |
| CLOSED BETA | PARTIAL: RC passes; distribution/operations remain |
| STORE | BLOCKED: signed Internal Testing and declarations missing |
| LEGAL | EXTERNAL REVIEW REQUIRED |
| SIGNING | BLOCKED: owner key material and signed AAB missing |
| BILLING | CODE READY / INTERNAL TESTING REQUIRED |
| OPTIONAL PHYSICAL | optical barcode recognition may be repeated with a controlled code; non-blocking |
| FUTURE | retention experiments, final performance telemetry and iOS release evidence |

## Fresh RC evidence

| Evidence | Result |
| --- | --- |
| Test suite | 200/200 files, 1085/1085 tests |
| Dependency audit | 0 vulnerabilities, including production-only audit |
| Next Production/Preview | PASS, 61 static pages and 13 manifests each |
| Mobile Production/QA | PASS, 404/408 transformed modules |
| Capacitor Production/QA | PASS, seven plugins |
| Android Release/Debug | PASS |
| QA APK | 54,533,743 bytes; `BD6216AD7617EB38C1CD44E109B5A7BFDABC3475932CF6B688F1553CDCE8D607` |
| Release APK | unsigned, 46,197,893 bytes; `B748B13016D371CE24D09E365142270A14FBC38DC728E4C88635A492F8320A4B` |
| Samsung runtime | crash/ANR/uncaught TypeError `0/0/0` |

## Production and mutation boundary

- Product source changes in this RC documentation workblock: none.
- Production deployment/mutation: none.
- Remote migration: none.
- Account deletion: none.
- Store purchase/signing/promotion: none.
- A Preview owner account was bound at the owner's request; no identity or
  credential is stored in repository documentation.

## Exact next sequence

1. Create and prevalidate `kryvio-devpost-en-v1` in isolated Preview.
2. Capture public-safe screenshots and rehearse the 75-second path.
3. Add verified GPT-5.6 evidence and owner-edited Devpost copy.
4. Record/upload the final public YouTube video and verify it signed out.
5. Separately complete signing, Play Internal Testing, account-deletion,
   Data Safety/Health and legal/operator gates before external beta/public paid
   promotion.
