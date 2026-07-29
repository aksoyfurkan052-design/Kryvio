# P0 Runtime Touch Audit - 2026-07-23

## Scope

This audit is limited to Android WebView touch delivery, root navigation,
overlay lifecycle, the Morning Briefing exit path, dialogs, sheets, view
transitions, focus handling and Capacitor runtime behavior. It does not change
Product Truth, recommendations, readiness, nutrition, training, APIs, auth,
subscriptions or persisted user data.

## Root cause

`RootNavigationScheduler` stored `requestAnimationFrame` and
`cancelAnimationFrame` as unbound native functions. Android WebView requires
the Window receiver for both methods. A real tap reached the React root and
the relevant button, but navigation then threw `TypeError: Illegal invocation`
before the navigation snapshot could commit.

The fix uses receiver-safe wrappers that call the methods through
`globalThis`. The scheduler remains the single atomic navigation state owner;
no route, tab, header or content model changed.

## Runtime evidence

- Before the fix, a physical touch on the Account back button emitted trusted
  `pointerdown`, `touchstart`, `pointerup`, `touchend` and `click` events and
  propagated through the React root, while the route remained `/account`.
- The browser stack identified the failure inside `RootNavigationScheduler`
  when it invoked the unbound frame scheduler.
- No active fullscreen overlay, sheet, briefing flow, scanner layer or
  `data-overlay-open` state was present in the affected snapshot.
- After the fix, physical taps on Samsung SM-S931B changed all tested root
  routes atomically: Nutrition, Training, Recovery, Coach and Today.
- Account opening and detail back returned to Today. Android Back from Recovery
  returned to Today. Quick Add opened a real modal layer and its close button
  removed the overlay and restored the bottom navigation hit target.

## Guardrails and tests

- `mobile/src/rootNavigation.test.ts` now makes the default scheduler fail if
  `requestAnimationFrame` or `cancelAnimationFrame` is called with the wrong
  receiver.
- Focused root-navigation test: 6/6 passed.
- Full suite: 125 test files, 608 tests passed.
- Typecheck, ESLint, Next build, mobile build, Capacitor sync and Android debug
  build passed.

## Android artifact and physical QA

- Device: Samsung SM-S931B, serial `RFCY30S2LDW`, Android 16.
- Package: `com.kryvio.app`, version 45.1, version code 46.
- APK: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.
- APK size: 54,688,437 bytes.
- SHA-256: `7DB6B6C1A7346C7F5232FF4EE4FE3EEE580E130882E8B4C59D524CF7D7AF79CC`.
- `adb install -r` succeeded and preserved the existing app session.
- Cold Activity launch: `TotalTime: 450 ms`, `WaitTime: 451 ms`. These values
  are not Time to First Meaningful Content measurements.

The touch regression was physically reproduced and physically re-tested using
only non-mutating navigation and overlay actions. Meal saves, scans, workouts,
health permissions, subscription actions, logout and other write flows were
not exercised against the personal account. They require a dedicated QA
account and remain outside this P0 touch verification.

## Captured visual evidence

The following current-device screenshots were captured after the fixed APK was
installed. They are evidence of rendered, responsive root screens only; no
tracking data was created or changed while capturing them.

- `output/android/p0-touch-fix-2026-07-23/today-touch-fixed.png`
- `output/android/p0-touch-fix-2026-07-23/nutrition-touch-fixed.png`
- `output/android/p0-touch-fix-2026-07-23/recovery-touch-fixed.png`

The Recovery image was captured after a calibrated physical Bottom Navigation
tap. Its header, active tab and content all show Recovery in the same rendered
frame. The images do not replace the remaining 120-FPS and write-flow QA.

## Remaining release evidence

- No 120-FPS recording or frame-by-frame touch video was captured in this pass.
- Full/Compact/Update Morning Briefing should be physically captured only when
  an authentic receipt and prepared-activity state are available; no receipt
  was reset and no prepared activity was fabricated.
- Offline/reconnect, scans, health, purchases and persistent write flows still
  need dedicated QA-account end-to-end evidence.

## Reliability Addendum 2026-07-25

Der urspruengliche Touch-Fix wurde im kombinierten aktuellen Build erneut
abgenommen und um Single Flight, Overlay-Unmount, Barcode-Handoff,
Workout-Latest-Write, Check-in-Offline-Persistenz sowie source-aware
Startmessung erweitert. Der finale Samsung-Lauf bestand 50/50
Root-Uebergaenge. Aktuelle Artefakte, Builds, Performancewerte und offene
QA-Konto-Gates stehen in
[P0 Reliability Recovery](./P0_RELIABILITY_RECOVERY.md).
