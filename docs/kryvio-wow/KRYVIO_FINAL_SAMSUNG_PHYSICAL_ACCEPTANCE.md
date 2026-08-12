# Kryvio Final Samsung Physical Acceptance

## Commit closure update (2026-08-12)

The four physically accepted fixes are represented exactly once in the local
chain: Body ordering in `5778436`, and barcode Back cleanup, German `Konto` and
Cookbook title wrapping in `62844b8`. The clean-chain Android builds pass. The
previously recorded installed Samsung artifact and runtime evidence below remain
the physical source of truth; the newly built clean-chain APKs were not installed
as part of this commit-only closure.

Optional privacy-safe Health Connect and controlled optical barcode evidence
remain non-blocking and are not reported as passed.

Stand: 2026-08-12 (physical run: 2026-08-11)

## Verdict

**READY FOR OWNER COMMIT APPROVAL - OPTIONAL HEALTH/BARCODE EVIDENCE REMAINS**

The core Samsung flow passes on the isolated Preview environment. Four bounded
device findings were corrected, physically retested and reviewed hunk by hunk:
deterministic latest body-composition selection, native barcode Back cleanup,
German Account copy, and the highlighted Cookbook title wrap. The exact local
commit envelope is ready for explicit owner approval. A complete real Health
Connect read/revoke/dedupe run remains privacy-gated, and controlled optical
barcode recognition remains optional evidence rather than a commit blocker.

No Production mutation, migration, deployment, staging, purchase, account
deletion, commit or push was performed.

## Owner fix review

| Fix | Exact implementation | Product logic | Focused verification | Physical match |
| --- | --- | --- | --- | --- |
| Body Composition ordering | validated rows sort by `measuredAt`, then `createdAt`, then stable ID; API and Product Truth queries order by measured and created timestamps | ordering only; no account, environment, persistence, nutrition or energy semantics changed | equal measured-time regression, multiple records, empty/no-invented-value and loading completion contracts pass | same-day latest value survives save and reload |
| Barcode Android Back | the camera overlay exposes the shared close marker and source overlay priority; the existing native handler cancels the scanner and clears local scanning state | no lookup, provider, quota, save or web scan behavior changed | dispatcher priority, single-flight dispatch, no-layer behavior and scanner source contract pass | Back closed the scanner first; camera client and overlay were released |
| German Account heading | canonical Account presentation copy maps DE/EN/TR to `Konto` / `Account` / `Hesap` | presentation copy only | locale regression passes | `Konto` was physically retested in the language matrix |
| Cookbook title wrap | highlighted title uses a bounded two-line clamp with normal wrapping; concise localized illustrative labels reduce adjacent pressure | presentation only | shared Nutrition/premium presentation regressions pass | highlighted title was physically retested without clipping or horizontal overflow |

The Body comparator receives schema-validated ISO date-time strings and UUIDs;
it is not passed the user's locale. A representative DE/EN/TR collation probe
covered 75 date/ID comparisons with zero differences from lexical ordering.
The database remains authoritative for account and environment scoping.

## Hunk matrix

| Hunk ID | File | Purpose | Whole-file safe | Commit mode |
| --- | --- | --- | --- | --- |
| BODY-01 | `lib/bodyCompositionServer.ts` | three-key descending mapped-row order | no | hunkwise |
| BODY-02 | `app/api/body-composition/route.ts` | add descending `created_at` after `measured_at` | no | hunkwise |
| BODY-03 | `lib/bodyTrainingTruthServer.ts` | use the same latest-measurement query order in Product Truth | no | hunkwise |
| BODY-T01 | `lib/bodyCompositionServer.test.ts` | prove the later save wins when `measuredAt` is equal | no | hunkwise |
| SCAN-01 | `mobile/src/App.tsx` | scanner priority/close contract; concise Cookbook image labels are a separate hunk | no | hunkwise |
| SCAN-T01 | `mobile/src/back-navigation.test.ts` | scanner close-marker and Back ownership contract | no | hunkwise |
| I18N-01 | `packages/product-ui/src/account-view.ts` | German `Konto` in the canonical copy map | no | hunkwise |
| I18N-T01 | `packages/product-ui/src/account.test.tsx` | DE/EN/TR heading regression | no | hunkwise |
| UI-01 | `mobile/src/styles.css` | two-line highlighted Cookbook title | no | hunkwise |

All nine source/test files contain earlier intentional work. None is approved
for whole-file staging from the dirty source worktree.

## Identity and target

| Item | Result |
| --- | --- |
| Branch | `main` |
| HEAD / `origin/main` | `7a8baa5d949f4dcac33c574f95ad9335f14f13c6` / identical |
| Ahead / behind | `0 / 0` |
| Index | empty |
| Device | Samsung SM-S931B |
| Android | 16, API 36 |
| Package | `com.kryvio.app` |
| APK | 45.2 (47), 54,652,884 bytes |
| SHA-256 | `3943287F844714A71D5F0CEDD8981485FED4D45DB40A774D35195B60A475025E` |
| Installed identity | byte-for-byte match |
| Runtime target | isolated Kryvio Preview |
| Production | distinct and unchanged |

## Physical result matrix

| Area | Result | Evidence boundary |
| --- | --- | --- |
| Install and start | PASS | install-replace, ten cold starts, cached and foreground resume |
| Preview connectivity | PASS | target guard, OPTIONS 204, bootstrap 200, Product Truth and Today present |
| Authentication | PASS | Preview Google start/cancel, logout, QA re-login, force-stop session persistence |
| Root navigation | PASS | final 50/50 coherent transitions; one active tab; no overlay |
| Quick Add and Back | PASS | sheet opens; Back closes top layer first |
| Offline and reconnect | PASS | cached Today retained; session valid; Retry restores live truth |
| Camera permission | PASS | denied fallback and allowed camera path; no dead end |
| Camera lifecycle | PASS | Back closes capture; no black layer or active camera client |
| Food Scan provider | PASS | real Preview provider, editable review, one save, reload, no duplicate |
| Barcode | PASS WITH BOUNDARY | known/unknown provider paths plus camera lifecycle; optical recognition not claimed |
| Nutrition | PASS | saved scan item reloaded once; controlled meal fixture removed |
| Visual food assets | PASS | 31/31 visible Cookbook images loaded; zero broken images |
| Body composition | PASS AFTER FIX | validation, save, reload, cancel, history, deterministic same-day latest value |
| Training session | PASS | set save, process death, restore, finish and post-workout review |
| Recovery | PASS | no fake score before evidence; true score/range after check-in |
| Coach | PASS | canonical decision/readiness, direct question, structured answer, confirm-first action |
| Membership | PASS WITH EXTERNAL GATE | plan states, Fair Use, manage/restore presentation; no store purchase |
| Profile and account | PASS AFTER FIX | locale formatting, no fake trend, privacy actions visible, `Konto` in German |
| Devices | PARTIAL | trust presentation verified; real Health read/revoke/dedupe not executed |
| Supplements | PASS | truthful empty state and cancel-safe add flow |
| Community | PASS | private defaults; no profile or relationship created |
| EN / DE / TR | PASS | runtime switch and persistence; user-authored names unchanged |
| TalkBack | PASS | spoken order, Quick Add dialog, Nutrition controls and Back verified |
| Font 1.3 / 1.5 | PASS | all root tabs reachable; no core clipping or overflow |
| Reduced Motion | PASS | reduced preference active; no running briefing animation |
| Landscape | PASS WITH NOTE | no horizontal overflow; low-height CTA remains scroll-reachable |
| Keyboard / safe area | PASS | focused search input; root navigation remained above IME |
| Background / foreground | PASS | 30-second resume retained task, route and session |
| Runtime | PASS | final controlled window: 0 crash, 0 ANR, 0 TypeError |
| Sensitive runtime output | PASS | zero high-confidence credential or private payload matches; no raw log retained |

## Performance evidence

Ten cold starts reached a usable Today decision in 2,666-6,339 ms. Median was
3,646 ms and maximum was 6,339 ms. The measurement includes CDP polling
overhead and is not presented as a production telemetry percentile. Android
Activity start median was 324 ms and maximum 346 ms. No P95 is claimed from
only ten runs.

## Source fixes from physical evidence

1. Body measurements with the same `measuredAt` now resolve by `createdAt`; the
   mapped list also uses stable ID as its final deterministic tie-breaker.
2. Native barcode camera overlay now participates in the shared overlay
   priority contract and exposes a deterministic close action for Android Back.
3. German Account heading now renders as `Konto`.
4. Highlighted Cookbook title wraps to two lines and the illustrative labels
   use concise localized copy.

## Regression summary

| Gate | Result |
| --- | --- |
| Focused tests | 5/5 files, 27/27 tests |
| Full tests | 234/234 files, 1,290/1,290 tests |
| External clean candidate tests | 202/202 files, 1,092/1,092 tests |
| Root and Mobile TypeScript | PASS / PASS |
| ESLint quiet | PASS |
| Dependency audit | 0 vulnerabilities |
| Next Production / Preview | PASS / PASS, 67 pages and 13 verified manifests each |
| Clean candidate Next Production / Preview | PASS / PASS, 61 pages; 13 / 11 verified manifests |
| Mobile Production / QA | PASS / PASS, 419 / 424 modules |
| Clean candidate Mobile Production / QA | PASS / PASS, 409 / 413 modules |
| Capacitor Production / QA | PASS / PASS, seven plugins |
| Android Release / Debug | PASS / PASS |
| `git diff --check` | PASS; line-ending notices only |

The clean-candidate Android build initially stopped before compilation because
fresh shell processes lacked `JAVA_HOME` and then `ANDROID_HOME`. Both were set
process-locally to the existing Android Studio JBR and SDK; the unchanged
Release and Debug builds then passed. This was a workstation prerequisite, not
a source failure.

## Cleanup and restore

- QA server stopped; local port 3010 has zero listeners.
- ADB reverse and both temporary CDP forwards removed.
- TalkBack disabled; font scale restored to 1.0.
- Window, transition and animator scales restored to 0.5.
- Automatic rotation/user rotation restored to 1/0.
- USB stay-awake restored to off; camera permission retained as initially
  granted; Health permissions were not changed.
- App force-stopped after the final controlled runtime window.
- Twenty-five temporary APK, screenshot, XML and environment artifacts removed;
  no matching temporary artifact remains.
- No raw runtime log was retained.

## Remaining gates

- Explicit owner approval to stage and create the planned local commits.
- Privacy-safe real Health Connect permission/read/revoke/dedupe acceptance on
  a dedicated synthetic Health Connect dataset.
- Optical barcode recognition with a controlled printed or second-screen code.
- Google Play Internal Testing, release signing, legal review and public launch
  approvals remain external gates.
