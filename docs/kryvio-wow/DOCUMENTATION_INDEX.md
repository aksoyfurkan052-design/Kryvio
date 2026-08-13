# Kryvio Documentation Index

Stand: 2026-08-13

This index collects the product, architecture, design, trust, legal, QA and
release documents created or maintained during the Kryvio overhaul. Status
documents describe verified evidence only; drafts are not legal or release
approval.

Local browser view: [Open the documentation viewer](../kryvio-documentation.html)

## Current grounded RC1 release truth

Canonical RC sources:
[RC1 Manifest](./KRYVIO_RC1_MANIFEST.md) and
[RC1 Release Gap Matrix](./KRYVIO_RC1_RELEASE_GAP_MATRIX.md).

- Frozen RC1 source: `1a50362409b01fbe6bffe9e455588ea2555608c3`
- Grounded source implementation:
  `3bbbe7f700f5fb92acdacd416b711493d1068392`
- Regression: **202/202 test files, 1124/1124 tests**
- Root and mobile TypeScript: **PASS**
- ESLint: **PASS**
- Dependency audit: **0 vulnerabilities**
- Next Production/Preview: **PASS**
- Mobile Production/QA and Capacitor Production/QA: **PASS**
- Android Release/Debug: **PASS**
- QA APK: **45.2 (47)**, **54,533,743 bytes**
- QA APK SHA-256:
  `BD6216AD7617EB38C1CD44E109B5A7BFDABC3475932CF6B688F1553CDCE8D607`
- Samsung root tabs: **5/5 PASS** plus rapid-transition stress
- Cached offline Today and reconnect: **PASS**
- Crash / ANR / uncaught TypeError: **0 / 0 / 0**
- Source verdict: **PASS - canonical Coach grounding and clean-chain gates**
- Devpost package verdict: **CONTENT PARTIAL - post-deadline permission required**
- Devpost: **PARTIAL**
- Closed Beta: **PARTIAL**
- Public Paid Launch: **NOT READY**

Canonical Coach grounding, deterministic verification and fallback are now
implemented and pushed. The bounded live provider publication matrix approved
2/5 question-specific runs, so generated-answer media remains intentionally
omitted. Seven current screenshot candidates are approved for owner review;
Food Scan media is removed because the meal-image license is unknown. Safe
silent 80-second and 30-second H.264 owner-review drafts plus external SRT
files exist outside Git. Final owner narration, exact GPT-5.6 evidence,
post-deadline administrator permission, complete repository reviewer access, Android
signing, Play Internal Testing, account-deletion E2E, Data Safety/Health
declarations and legal/operator review remain explicit gates.

The public Kryvio Devpost project exists and embeds an older video. No Devpost,
YouTube, deployment, migration, Production, billing, store or account-delete
action was performed by this grounding/media workblock. Read-only verification
also found no Vercel Git link, no repository deployment workflow and no
deployment for the grounded source HEAD.

### Historical Preview closure

[Remaining Preview blocker results](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md)
and [Coach action Preview Golden Path](./COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md)
remain retained evidence snapshots. Their smaller test counts and older APK
hashes are historical and do not override the RC1 manifest.

## Current decision documents

- [RC1 manifest](./KRYVIO_RC1_MANIFEST.md)
- [RC1 release gap matrix](./KRYVIO_RC1_RELEASE_GAP_MATRIX.md)
- [Devpost ICP and positioning](./KRYVIO_DEVPOST_ICP.md)
- [Devpost submission draft](./DEVPOST_SUBMISSION_DRAFT.md)
- [Devpost submission final draft](./DEVPOST_SUBMISSION_FINAL.md)
- [Coach grounding contract](./KRYVIO_COACH_GROUNDING_CONTRACT.md)
- [Coach grounding repair results](./KRYVIO_COACH_GROUNDING_REPAIR_RESULTS.md)
- [Coach provider verification](./KRYVIO_COACH_PROVIDER_VERIFICATION.md)
- [Meal media license review](./KRYVIO_MEAL_MEDIA_LICENSE_REVIEW.md)
- [Public claims matrix](./KRYVIO_PUBLIC_CLAIMS_MATRIX.md)
- [Official Devpost rules check](./KRYVIO_DEVPOST_RULES_CHECK.md)
- [Post-deadline permission matrix](./KRYVIO_DEVPOST_POST_DEADLINE_PERMISSION_MATRIX.md)
- [Administrator permission request](./KRYVIO_DEVPOST_ADMIN_PERMISSION_REQUEST.md)
- [Devpost content review](./KRYVIO_DEVPOST_CONTENT_REVIEW.md)
- [GPT-5.6 evidence review](./KRYVIO_GPT56_EVIDENCE_REVIEW.md)
- [Devpost demo script](./KRYVIO_DEVPOST_DEMO_SCRIPT.md)
- [Devpost shot list](./KRYVIO_DEVPOST_SHOT_LIST.md)
- [Synthetic demo dataset](./KRYVIO_DEMO_DATASET.md)
- [Final synthetic judge dataset](./KRYVIO_DEMO_DATASET_FINAL.md)
- [Five-run demo rehearsal](./KRYVIO_DEVPOST_DEMO_REHEARSAL.md)
- [Devpost media manifest](./KRYVIO_DEVPOST_MEDIA_MANIFEST.md)
- [Final owner voiceover script](./KRYVIO_OWNER_VOICEOVER_SCRIPT_FINAL.md)
- [YouTube upload package](./KRYVIO_YOUTUBE_UPLOAD_PACKAGE.md)
- [Owner publication checklist](./KRYVIO_DEVPOST_PUBLICATION_CHECKLIST.md)
- [Closed beta scope](./KRYVIO_CLOSED_BETA_SCOPE.md)
- [Subscription architecture](./SUBSCRIPTION_ARCHITECTURE.md)
- [Membership presentation contract](./MEMBERSHIP_CONTRACT.md)
- [Plans and entitlements](./PLAN_AND_ENTITLEMENTS.md)
- [Current status](./STATUS.md)
- [Master specification status](./MASTER_SPEC_STATUS.md)
- [Release blockers](./RELEASE_BLOCKERS.md)
- [Release scorecard](./RELEASE_SCORECARD.md)
- [Test evidence](./TEST_EVIDENCE.md)
- [Visual QA](./VISUAL_QA.md)
- [Remaining Preview blocker results](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md)
- [Coach action Preview Golden Path](./COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md)

## Product and architecture

- [Current-state audit](./CURRENT_STATE_AUDIT.md)
- [Repository audit](./REPOSITORY_AUDIT.md)
- [Part 1 baseline audit](./PART_01_BASELINE_AUDIT.md)
- [Product inventory](./PRODUCT_INVENTORY.md)
- [Screen and flow inventory](./SCREEN_AND_FLOW_INVENTORY.md)
- [Screen inventory](./SCREEN_INVENTORY.md)
- [Flow matrix](./FLOW_MATRIX.md)
- [Feature decision matrix](./FEATURE_DECISION_MATRIX.md)
- [Information architecture](./INFORMATION_ARCHITECTURE.md)
- [Execution plan](./EXECUTION_PLAN.md)
- [V7 compatibility](./V7_COMPATIBILITY.md)

## Experience and design

- [Experience system](./EXPERIENCE_SYSTEM.md)
- [Design system](./DESIGN_SYSTEM.md)
- [Brand system](./BRAND_SYSTEM.md)
- [Navigation contract](./NAVIGATION_CONTRACT.md)
- [Motion system](./MOTION_SYSTEM.md)
- [Accessibility](./ACCESSIBILITY.md)
- [I18N terminology](./I18N_TERMINOLOGY.md)
- [Morning Briefing](./MORNING_BRIEFING.md)
- [Today contract](./TODAY_CONTRACT.md)
- [Recovery contract](./RECOVERY_CONTRACT.md)
- [Coach contract](./COACH_CONTRACT.md)
- [Readiness meter](./READINESS_METER.md)
- [Ultra concierge](./ULTRA_CONCIERGE.md)
- [Premium refinement](./PREMIUM_REFINEMENT.md)

## Quality and evidence

- [Baseline commands](./BASELINE_COMMANDS.md)
- [Quality baseline](./QUALITY_BASELINE.md)
- [Initial scorecard](./INITIAL_SCORECARD.md)
- [Release truth](./RELEASE_TRUTH.md)
- [External blockers](./EXTERNAL_BLOCKERS.md)
- [Evidence index](./EVIDENCE_INDEX.md)
- [Data trust](./DATA_TRUST.md)
- [Golden Path results](./GOLDEN_PATH_RESULTS.md)
- [Android signing readiness](./KRYVIO_ANDROID_SIGNING_READINESS.md)
- [Google Play Internal Testing plan](./KRYVIO_PLAY_INTERNAL_TESTING_PLAN.md)
- [Account Delete release gate](./ACCOUNT_DELETE_RELEASE_GATE.md)
- [Data Safety and Health readiness](./KRYVIO_DATA_SAFETY_HEALTH_READINESS.md)

## Legal, privacy and store drafts

- [Legal pack overview](../kryvio-legal/README.md)
- [Plan disclosure matrix](../kryvio-legal/PLAN_DISCLOSURE_MATRIX.md)
- [Fair Use draft](../kryvio-legal/FAIR_USE_POLICY_DRAFT.md)
- [Subscription terms draft](../kryvio-legal/SUBSCRIPTION_TERMS_DRAFT.md)
- [Terms of service draft](../kryvio-legal/TERMS_OF_SERVICE_DRAFT.md)
- [Privacy policy draft](../kryvio-legal/PRIVACY_POLICY_DRAFT.md)
- [Imprint draft](../kryvio-legal/IMPRESSUM_DRAFT.md)
- [Health and AI disclosures](../kryvio-legal/HEALTH_AND_AI_DISCLOSURES.md)
- [Legal data inventory](../kryvio-legal/LEGAL_DATA_INVENTORY.md)
- [Processor inventory](../kryvio-legal/PROCESSOR_INVENTORY.md)
- [Retention schedule](../kryvio-legal/RETENTION_SCHEDULE.md)
- [Account-deletion contract](../kryvio-legal/ACCOUNT_DELETION_CONTRACT.md)
- [App protection](../kryvio-legal/APP_PROTECTION.md)
- [Google Play Data Safety draft](../kryvio-legal/GOOGLE_PLAY_DATA_SAFETY_DRAFT.md)
- [Operator input required](../kryvio-legal/OPERATOR_INPUT_REQUIRED.md)
- [Legal review checklist](../kryvio-legal/LEGAL_REVIEW_CHECKLIST.md)
- [Legal release blockers](../kryvio-legal/RELEASE_BLOCKERS.md)

## Subscription truth at this revision

- Free: 3 Food Scans per account-local day; manual tracking remains available.
- Pro: complete tracking and analytics up to 30 days; 60 Food Scans/month is a
  safe technical policy awaiting final product approval.
- Ultra: adaptive intelligence, analytics up to 90 days and Food Scan under
  `fair_use_unlimited`; no hidden regular daily or monthly scan quota.
- Billing prices are provider values. Production checkout remains disabled.
- Professional legal review, Google Play Internal Testing and the separately
  owner-authorized disposable-account deletion E2E remain release gates.

## Historical device evidence

- Final debug APK installed on Samsung SM-S931B.
- Membership, Fair Use, Coach and Recovery analytics were checked with an
  authenticated beta session.
- Fair Use detail title and Android Back return to Membership are verified.
- Real Google Play purchase and restore remain blocked until Internal Testing.

## Historical P0 runtime evidence

- [P0 Runtime Touch Audit](./P0_RUNTIME_TOUCH_AUDIT.md)
- Android WebView root-navigation touch failure fixed and physically retested
  on Samsung SM-S931B.
- The audited non-mutating flows are all five root tabs, account back, Android
  back from Recovery and Quick Add open/close. Persistent write flows remain
  reserved for a dedicated QA account.

## Historical reliability recovery

- [P0 Reliability Recovery](./P0_RELIABILITY_RECOVERY.md)
- 619/619 tests, all local build gates and final Samsung installation passed.
- Exact physical root contract: 50/50 transitions, 0 failures.
- Source-aware startup evidence separates cached Today content from the
  background network bootstrap.
- Mutating account data, scans, purchases and destructive flows remain
  reserved for dedicated QA accounts.

## Historical Preview blocker closure details (2026-07-29)

- Food Scan Provider, mutierendes Offline Replay und sicherer Day Rollover
  sind gegen das isolierte Preview technisch und physisch bestanden.
- Die produktive reversible Coach-Action ist als Codevertrag und echter
  Preview-Pfad abgeschlossen; Migration, Apply, Reload, Replays, Undo,
  QA-A/B-Isolation, Audit und Cleanup sind bestanden.
- Finale Regression: 151 Testdateien und 750 Tests; Typecheck, Lint, Next
  Production/Preview, Mobile Production/QA, Capacitor Production/QA und beide
  Android-Builds gruen.
- Aktuelles QA-APK: Version 45.2 (47), SHA-256
  `10B6108A22B4885BFE3C66F3CEE5371F560420F1D98AC4B7F6EDACCC3FC3E043`.
- At that snapshot, Closed Beta remained blocked by QA Delete, Google Play
  Internal Testing and external legal/operator approval. See the RC1 gap matrix
  for the current `PARTIAL` closed-beta classification.
