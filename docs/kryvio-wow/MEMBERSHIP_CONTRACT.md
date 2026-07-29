# Kryvio Membership Presentation Contract

Stand: 2026-07-27
Status: current presentation, automated gates and Samsung QA complete; store E2E open

## Scope

This contract covers only the Membership screen, current-plan summary, task-based
plan comparison, Prepared by Kryvio presentation, Fair Use entry and the visible
Manage Subscription and Restore Purchases actions. It does not redefine plan
capabilities, prices, usage policies, purchase states or provider contracts.

## Source of truth

- Web reads plan, subscription state and current capabilities from
  `BootstrapPayloadV8.truth`.
- Android reads the same fields from `MobileData.truth`.
- Existing state and entitlement fields are compatibility fallbacks only while
  bootstrap is unavailable.
- Store prices are rendered only from `BillingCatalogItem.formattedPrice`.
- The plan comparison uses the existing central capability resolver; screens do
  not introduce local plan policies.

## Information hierarchy

1. Compact current plan, canonical status and provider price when available
2. Accessible Free, Pro and Ultra selector
3. Selected-plan capability metric and short promise
4. Prepared by Kryvio today, only for real Ultra activity
5. Current plan capabilities and task-based plan comparison
6. Provider catalog
7. Manage Subscription and Restore Purchases
8. Subscription terms and Fair Use

The screen uses typography, spacing and list rows instead of a large gold hero
or a grid of equally weighted feature cards.

## Plan positioning

- **Free:** basic daily loop and manual tracking.
- **Pro:** complete nutrition, training and tracking tools.
- **Ultra:** Kryvio prepares, adapts and explains the day.

Comparison rows are grouped by user task:

- Tracking
- Analytics
- Coach
- Adaptation
- Preparation

## Prepared by Kryvio

The module renders only when all conditions are true:

1. the server-authoritative plan is Ultra;
2. the capability snapshot permits Prepared Activity;
3. the canonical daily view contains at least one real activity item.

Items come from the existing intelligence activity and daily view-model path.
The component never creates fallback activity. An empty state returns `null`, so
there is no placeholder, static marketing animation or invented event.

## Store and account actions

- Provider prices are never replaced by target or fallback prices.
- Manage Subscription remains visible. On web it opens the existing Stripe
  portal path; on Android it opens the Google Play subscription management page.
- Restore Purchases remains visible. Android retains the existing native restore
  and server-verification flow. Web refreshes the account-bound server snapshot;
  it does not grant a plan locally.
- Running actions disable duplicate submissions and expose a polite status area.
- Pending, grace period, past due, on hold, canceled and expired states use the
  existing subscription snapshot and a single localized presentation mapping.

## Fair Use

The Fair Use link is placed directly beside the existing Ultra
`fair_use_unlimited` Food Scan presentation and is repeated with the legal
links. The policy itself is unchanged. The user-facing copy does not imply a
hidden normal daily or monthly quota.

## Localization and accessibility

- Membership presentation copy is centralized for German, English and Turkish.
- Plan names remain product names; task and status labels are localized.
- Buttons retain at least 48 dp targets.
- The selector uses `tablist`, `tab`, `aria-selected`, roving `tabIndex`,
  Arrow keys and Home/End. Selecting a preview does not mutate the current plan.
- Long labels wrap instead of using ellipsis in the Membership component set.
- The comparison collapses to labeled rows below 700 px.
- Manage and Restore preserve explicit button semantics and a polite status
  announcement.

## Final hierarchy and transition contract

- `MembershipCurrentPlan` renders plan and status once. Current plan and the
  former separate status block are one compact group.
- When the selected preview differs from the current plan, the hero says
  `Previewing <plan>` and retains `Current plan: <plan>` as secondary truth.
- The first hero metric is capability-derived: Free Food Scans per local day,
  Pro analytics days and Ultra intelligence days. Presentation does not
  hardcode access or billing policy.
- Exactly one hero region remains in the document. During normal motion its
  active and outgoing layers overlap inside one stable-height container for a
  210 ms opacity/transform crossfade. The incoming offset is 6 px and the
  outgoing offset is 4 px.
- Reduced Motion commits the selected hero immediately. Rapid selection keeps
  only the latest valid target.
- Free has no glow. All decorative plan layers use `pointer-events: none`.

## Current evidence

Automated gates:

- Focused Membership presentation: 2 files, 20 tests, Exit 0.
- Full regression: 129/129 files, 631/631 tests, Exit 0.
- TypeScript, ESLint quiet, Next.js 15.5.19 production build, Mobile Vite build,
  Capacitor sync and Android debug build: Exit 0.
- Browser matrix: 18/18 states at 360, 390 and 412 CSS px; Font Scale 1.3/1.5;
  DE/EN/TR; Reduced Motion; no horizontal overflow or pointer interception.
- Normal and rapid traces contain zero blank hero frames, zero selector/hero
  mismatch and a stable hero height. Reduced Motion commits immediately.
- Normal hero height is 304 CSS px, down 51.83 CSS px from the previous
  355.83-CSS-px presentation.

Current APK:

- Path: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Size: 54,619,593 bytes
- SHA-256: `48982F46748F651700544156863910C94264E2399AA8AE4D92011A159FF6BD9B`

Physical Samsung SM-S931B evidence:

- `adb install -r` succeeded on Android 16.
- Current Ultra contains no duplicate Current/Trial text in its hero.
- Pro and Free previews retain both preview and current-plan context.
- Font Scale 1.3 and 1.5 remain usable without horizontal clipping or
  ellipsis. `90-Day Intelligence` stays intact at Font Scale 1.5.
- Rapid Free/Pro/Ultra selection and Reduced Motion end coherently on the last
  selected plan.
- Fair Use and Android Back remained reachable. Manage Subscription, Restore
  Purchases and all pointer targets remained unchanged and are additionally
  covered by the final full-page browser render.
- The filtered app-process log contains no crash, ANR, TypeError, Chromium
  error or uncaught runtime error.
- Device font and animation settings were restored to 1.0 and 0.5.

Artifacts:

- Browser: `output/playwright/membership-micro-polish-2026-07-26/`
- Physical: `output/samsung/membership-micro-polish-2026-07-26/`

## Historical baseline

The immediately preceding Final Hierarchy build remains valid historical
evidence:

- SHA-256: `43CF915B8408F62C51790E541409CB6820D41A8F51FFD5CC96EEE570A11AB98E`
- Evidence: `output/android/membership-final-polish-physical-2026-07-26/`

The earlier Premium Membership baseline also remains historical evidence:

- SHA-256: `9284C213C199F587E4ED4001BC6EF038AF847437E45774458114A4D6B24C6FC4`
- Device: Samsung SM-S931B
- Evidence: `output/android/membership-premium-physical-2026-07-26/`

Neither binary is the current micro-polish artifact.

## Open evidence gates

- Google Play Internal Testing remains required for real purchase, restore,
  pending, grace, expiration, refund and account-conflict states.
- Provider prices remain unavailable until a real store catalog is configured.
- Fair Use and subscription terms remain review drafts pending external legal
  approval.
- Physical TalkBack traversal is still open.
