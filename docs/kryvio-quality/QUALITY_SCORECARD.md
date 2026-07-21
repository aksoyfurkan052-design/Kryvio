# Kryvio Quality Scorecard

Audit date: 2026-07-18

Scores are evidence-based snapshots, not launch claims. `Final` remains open until
the relevant implementation, automated checks and manual QA all pass.

| Area | Current | Evidence and reason | Score cap / blocker | Required next change | Final | Test status |
| --- | ---: | --- | --- | --- | ---: | --- |
| Visual first impression | 7/10 | Final Samsung pass shows a clear decision hierarchy, compact signals and calmer scan/training surfaces. | Full device-size matrix remains open. | 360/412, large-font and TalkBack visual sweep. | 7/10 | Physical Samsung |
| Design system | 8/10 | Shared tokens, trust displays, data cards, action rows, food review and structured builder cover the touched core flows. | Legacy compatibility CSS remains. | Continue removing literals only when their owning screen is migrated. | 8/10 | Build pass |
| Navigation | 8/10 | Five root tabs, Quick Add and profile access work on Samsung. | Back/overlay matrix incomplete. | Verify Android back for every overlay. | - | Manual partial |
| Today | 8/10 | One recommendation leads; Why Today, compact plan rows, one macro block and progressive signals follow. | Full large-font matrix open. | Complete accessibility sweep. | 8/10 | Unit + Samsung pass |
| Recovery | 8/10 | Canonical range, confidence, freshness, missing HRV and stale energy are consistent from hero through analytics. | Denied/revoked Health QA open. | Exercise negative permission states. | 8/10 | Unit + Samsung pass |
| Nutrition | 7/10 | Protein remainder, barcode nutrients and deterministic gram scaling work. Save/replan owner flow was not persisted during QA. | Full save E2E open. | Isolated QA-account save/replan test. | - | Manual partial |
| AI Food Scan | 8/10 | Real gallery image returned five matched components, one disclaimer, qualitative confidence and live 120 to 240 g recalculation. | Isolated-account save/replan remains open. | Verify save and offline manual fallback with QA account. | 8/10 | Unit + Samsung pass |
| Barcode Scan | 8/10 | Native scanner, manual EAN, OFF source quality and complete 100 to 200 g macro scaling pass; no incorrect AI disclaimer. | Save/offline E2E open. | Complete isolated-account save and cache test. | 8/10 | Unit + Samsung pass |
| Body Check-in | 7/10 | Shared body map and safety flow exist. Account-level training adaptation E2E remains open. | Integration evidence missing. | Confirm or reject adaptation on device. | - | Unit pass |
| Training | 7/10 | Structured plans, sessions, sets, RPE, timer and process-death restore work; no primary text parser remains. | Full CRUD persistence and cardio negative states need QA account. | Complete create/edit/duplicate/delete device E2E. | 7/10 | Unit + Samsung UI/session |
| AI Coach | 8/10 | Action-first home, qualitative confidence, server evidence, confirmation actions and intent mismatch fallback pass in Production. | Meal-photo Coach full save path remains open. | Complete photo review confirmation on QA account. | 8/10 | Unit + Production Samsung |
| Ultra experience | 7/10 | One decision, evidence, shared readiness, live replan contracts and a real persisted Ultra Activity timeline now prove system work. | Weekly review and accepted-adjustment depth need longer real usage. | Run a 14-day beta review. | 7/10 | Unit + schema + Samsung |
| Pro/Ultra differentiation | 6/10 | Central capability snapshot exists; product copy still leans on feature lists. | Value proof incomplete. | Show Pro tools vs Ultra decisions/actions. | - | Unit pass |
| Membership and billing | 5/10 | Stripe test routes and Play Billing bridge compile. Real Play catalog, receipt and restore are externally unverified. | Store blocker. | Internal Testing setup and sandbox QA. | - | Compile/contract only |
| Reports | 5/10 | Weekly review contract exists; evidence-backed narrative depth and authenticated QA are incomplete. | Product depth P1. | Coverage-gated weekly story. | - | Unit partial |
| Devices and sync | 7/10 | Real sleep, resting HR and steps synced; missing HRV is honest and active energy is marked stale. | Negative permission states open. | Denied/revoked/partial QA. | - | Real device partial |
| Supplements | 6/10 | Routines, logs and notification adapter exist. Deep-link and timezone QA remain open. | E2E missing. | Notification lifecycle test. | - | Unit partial |
| Onboarding | 6/10 | Shared calibration and server completion exist. Full fresh-account resume and long-text QA remain open. | E2E/layout P1. | Isolated fresh-account run. | - | Validation tests partial |
| Profile and settings | 7/10 | Account, privacy, export/delete and logout routes exist. Full account-switch isolation is not manually proven. | Account-switch QA open. | Two-account device test. | - | API tests partial |
| Localization | 6/10 | DE/EN/TR and English fallback exist, but direct strings and locale branches remain. | Visible mixed-language cap. | Automated visible-string audit. | - | Locale unit pass |
| Content design | 6/10 | Safety copy is restrained; technical labels and generic AI wording remain. | P1. | Terminology and action-copy audit. | - | Manual partial |
| Accessibility | 6/10 | 48 dp intent, reduced motion and labels exist in shared components. Large-text and screen-reader core-flow QA are missing. | Explicit evidence cap. | TalkBack and font-scale QA. | - | Manual open |
| Performance | 8/10 | Largest mobile JS chunk is 321.37 kB; cold activity draw is 397 ms and authenticated product load 6.181 s on Samsung. | No formal frame/memory trace. | Android frame and memory trace. | 8/10 | Build + device timing |
| Reliability and offline | 6/10 | Typed bootstrap failures and workout autosave/restore work. Offline queue replay is not physically verified. | E2E open. | Network-loss replay test. | - | Partial |
| Privacy and security | 7/10 | RLS, server-only critical writes, transient food images and no health analytics payloads are designed in. | Full account-switch/log audit open. | Security validation pass. | - | RLS pass |
| Legal readiness | 3/10 | Offline pages and consent structures exist, but final operator data and professional review are missing. | External P0 launch blocker. | Final data and legal review. | - | Technical only |
| Tests | 9/10 | 60 files / 247 tests, TypeScript, ESLint, web/mobile builds, Capacitor sync and Android build pass. | Negative-state E2E breadth remains incomplete. | Add controlled account/offline/store suites. | 9/10 | Pass |
| Product consistency | 7/10 | Shared core/Product UI now own readiness, trust, recommendation presentation, plan building and review flows. | Some parallel web/native controllers and locale branches remain. | Continue controller/view-model extraction. | 7/10 | Build pass |
| Closed-beta readiness | 8/10 | Data Trust P0s are closed and critical Android flows pass on the owner device. | Keep beta owner-controlled until negative-state QA. | Run five-person 14-day beta. | 8/10 | Recommended for controlled beta |
| Public-launch readiness | 3/10 | Legal, billing and broad QA are incomplete. | Hard release gate. | External plus technical blockers. | - | Not ready |
| Pro paid-launch readiness | 3/10 | Store lifecycle and complete Nutrition/Training E2E are not proven. | Hard release gate. | Billing sandbox plus core-flow E2E. | - | Not ready |
| Ultra paid-launch readiness | 3/10 | Confidence, Ultra Activity, weekly review and adaptive proof are incomplete. | Hard release gate. | Concierge pass plus validation. | - | Not ready |

## Baseline verdict

Kryvio now clears the code-controlled 8/10 trust gate for the existing
owner-controlled closed beta. It is still not approved for a public or paid
launch: final legal data/review, Play Billing Internal Testing, account-switch,
offline replay and broader accessibility evidence remain open.
