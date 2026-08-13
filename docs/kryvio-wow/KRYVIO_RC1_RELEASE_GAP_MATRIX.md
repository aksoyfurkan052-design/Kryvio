# Kryvio RC1 Release Gap Matrix

Status date: 2026-08-13

Canonical source identity: `KRYVIO_RC_1` at commit
`1a50362409b01fbe6bffe9e455588ea2555608c3`

## Current verdicts

- Primary: **KRYVIO RC1 PASS — DEVPOST MEDIA AND SPONSOR EVIDENCE REQUIRED**
- Devpost: **PARTIAL**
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
| P0 | Demo fixture | synthetic non-owner Preview fixture is idempotent; Product Truth, Food Scan and progression evidence verified; canonical read path 5/5 | fix fresh Coach generated-answer grounding mismatch | Product/QA | PARTIAL |
| P0 | Devpost final media | eight screenshot candidates, thumbnail and silent H.264 review drafts exist outside Git | owner narration, final media review, Coach repair and public YouTube URL | Owner/Content | BLOCKED |
| P0 | GPT-5.6 evidence | Codex work is evidenced | exact timestamped GPT-5.6 task, files/commit and tests | Owner | BLOCKED |
| P0 | Devpost eligibility | existing-project disclosure and official rules check complete | submission window is closed; owner must verify timely submission, permitted updates, reviewer repository access and `/feedback` ID | Owner | BLOCKED |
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
| DEVPOST | PARTIAL: writing, claims review and fixture pass; media, GPT-5.6 proof, reviewer access and post-deadline authority remain |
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

## Devpost preparation evidence

| Evidence | Result |
| --- | --- |
| Synthetic Preview fixture | PASS; non-owner, no billing, Production distinct |
| Fixture idempotency | PASS; second run produced no duplicate writes in controlled categories |
| Account isolation | PASS; QA-B access blocked/hidden, foreign counts unchanged |
| Training progression | PASS; 55 kg to 57.5 kg, 8-10 reps, confirm/undo and replay verified |
| Food Scan | PASS in Preview with a real provider result and user confirmation |
| Coach | Historical single response passed; fresh capture contradicted workout/HRV canonical state, so generated-answer publication is BLOCKED |
| Canonical demo rehearsal | 5/5 PASS; no broken navigation or stale Product Truth mismatch observed |
| Final screenshots | 8/8 browser-rendered Mobile QA candidates captured and hashed; owner/copyright approval pending |
| Main/30-second videos | Silent 80.03 s and 30.03 s H.264 review drafts exported and decoded; final voiceover/public export pending |
| GPT-5.6 model identity | UNVERIFIED |

## Production and mutation boundary

- Product source changes in this RC documentation workblock: none.
- Production deployment/mutation: none.
- Remote migration: none.
- Account deletion: none.
- Store purchase/signing/promotion: none.
- Preview mutations in this content workblock used only synthetic QA accounts.
- No identity, credential, complete project reference or private local path is
  stored in repository documentation.

## Exact next sequence

1. Owner confirms timely Devpost submission status and whether any
   post-deadline repository/submission update is permitted.
2. Owner supplies verified GPT-5.6 and `/feedback` evidence.
3. Fix and reverify the Coach generated-answer grounding gate; keep the current
   public package limited to Coach home until it passes.
4. Owner reviews screenshot crops and meal-scene license, then records/approves
   voiceover, captions and final videos; upload YouTube only
   after the timing/eligibility gate is resolved.
5. Separately complete signing, Play Internal Testing, account-deletion,
   Data Safety/Health and legal/operator gates before external beta/public paid
   promotion.
