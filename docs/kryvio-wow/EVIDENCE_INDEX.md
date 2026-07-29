# Kryvio - Evidence Index

Stand: 2026-07-29

Die vollstaendige aktuelle Befundmatrix steht in [TEST_EVIDENCE.md](./TEST_EVIDENCE.md). Die Ausgangsbewertung steht in [INITIAL_SCORECARD.md](./INITIAL_SCORECARD.md).

## Aktuelle Release-Evidenz

Kanonische Quellen:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md)
und
[COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md](./COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md).

| Evidenz | Aktueller Nachweis |
| --- | --- |
| Food Scan | **PASS** |
| Mutating Offline Replay | **PASS** |
| Safe Day Rollover | **PASS** |
| Produktive reversible Coach-Action | **PASS**; Apply, Reload, Replays, Undo, Audit und QA-A/B-Isolation |
| Regression | **151/151 Testdateien, 750/750 Tests** |
| APK | **45.2 (47)**, 54.533.706 Bytes |
| SHA-256 | `10B6108A22B4885BFE3C66F3CEE5371F560420F1D98AC4B7F6EDACCC3FC3E043` |
| Samsung | Installation **PASS**, Coach Home **PASS**, Root-Tabs **5/5 PASS** |
| Runtime | Crash / ANR / ungefangener TypeError **0 / 0 / 0** |

Primaerer Evidenzordner:
`docs/kryvio-wow/evidence/preview-remaining-blockers-2026-07-27/`.

Enthalten sind das synthetische Food-Scan-Bild, physische Food-Scan-,
Offline-Queue- und Day-Rollover-Screens sowie `results.json`. Abweichende
Zaehler, APKs oder offene Pfade in den folgenden datierten Abschnitten sind
historische Evidenzstaende.

Coach-Action-Evidenz:

- Ergebnisvertrag:
  `docs/kryvio-wow/COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md`;
- synthetischer Samsung-Screenshot:
  `docs/kryvio-wow/evidence/coach-action-qa-coach-home-2026-07-29.png`.

## Evidenzklassen

1. **Runtime:** physisches Samsung oder Production beobachtet.
2. **Automatisiert:** Test, Typecheck, Lint oder Build.
3. **Code:** Implementierung, Schema oder Konfiguration inspiziert.
4. **Extern offen:** Store, Legal, Mailprovider, iOS oder reale fremde Accounts nicht verifiziert.

## Historische Android-Evidenz vom 2026-07-19

Pfad: `artifacts/kryvio-wow-part-01/current-2026-07-19/`

| Dateien | Nachweis |
| --- | --- |
| `01-today.png` bis `05-coach.png` | alle Root Screens, gemeinsame Readiness 33-55 und Decision |
| `06-account.png`, `07-account-lower.png`, `08-membership.png` | Account-Hierarchie und Ultra-Beta-Status |
| `11-ai-food-scan-entry.png` | Kamera-/Galerie-Einstieg |
| `15-barcode.png` bis `17-barcode-200g.png` | EAN-Aufloesung und korrekte 100->200-g-Skalierung |
| `18-food-search.png`, `19-food-search-results.png` | internationale Suche, lokale und USDA-Resultate |
| `20-checkin-step1.png`, `21-body-map-front.png` | Check-in und Body Map |
| `22-devices.png` | reale Health-Signaldiagnose und missverstaendliche 10/10-Copy |
| `23-supplements.png`, `24-supplement-form.png` | Routinen und numerisches Eingabeformular |
| `25-training-plans.png` | strukturierter Plan Builder |
| `26-coach-response.png`, `27-coach-photo-fallback.png` | reale Coach-Antwort und sicherer Foto-Fallback |
| `28-large-font.png` | Grossschrift-Fehler in Bottom Navigation |
| `29-webview-320x568.png` | kleine WebView-Simulation und Headerdichte |
| `30-keyboard-search.png` | Tastatur-/Suchlayout |
| `31-offline-food-search.png` | falsche Offline-Fehlersemantik |

Nicht geteilt werden Profile-/Picker-Screenshots mit Email, Namen oder privaten Galerie-Thumbnails.

## Historische technische Baseline

| Gate | Ergebnis |
| --- | --- |
| Tests | 60/60 Dateien, 247/247 Tests |
| Product UI Subset | 8/8 Dateien, 17/17 Tests; keine gerenderte Widget-Suite |
| TypeScript | erfolgreich |
| ESLint | 0 Fehler, 19 Warnungen |
| Next Build | 48 Seiten, erfolgreich |
| Mobile Build | 304 Module, erfolgreich |
| Android Debug | APK 55,424,660 Bytes |
| Android Release | AAB 35,681,245 Bytes; ohne Release-Keystore nicht Play-signiert |
| Production Dependencies | 0 bekannte npm-Schwachstellen |

## Historisch live verifiziert

- Owner-AAL2 und Android Bootstrap.
- alle fuenf Root Screens plus Account/Membership.
- Health Sync mit Sleep, RHR, Heart Rate und Steps; HRV/aktuelle Active Energy/Training ohne Daten.
- Food Search `banana`.
- Barcode `3017620422003` als Nutella.
- 100-g- auf 200-g-Naehrwertskalierung.
- AI/Coach Non-food Safe Reject.
- echte Coach-Textantwort mit Evidence/Actions.
- Plan-Builder, Check-in/Body Map und Supplement-Form als nicht gespeicherte Durchlaeufe.
- Grossschrift, Tastatur, 320x568-WebView und kontrollierter Offlinefall.

## Historische offene Evidenzgrenzen

- Fresh Signup/Legal/Onboarding bis Starterplan.
- echtes Food-Foto bis Meal Save/Reload/Live Replan.
- Barcode-Kamera bis persistierte Mahlzeit.
- Workout Start/Satz/Pause/Restart/Restore/Finish.
- Coach Action Apply/Reload.
- zwei Accounts mit pending Queue.
- Datenschutzexport und Account-Loeschung mit QA-Konto.
- Play Billing/Restore im Internal Track.
- vollstaendiger TalkBack-/Reduced-Motion-Durchlauf.
- iOS Runtime.

## Historische Infrastrukturaufnahme

- Vercel Production und Preview waren `Ready`.
- Stable Alias: `https://kryvio-v24-adaptive-i18n.vercel.app`.
- Supabase-Projekt in EU Central, 50/50 auditierten Public-Tabellen mit RLS.
- 79 Supabase Performance-Advisories und deaktivierte Leaked-Password-Protection bleiben offen.
- Checkout besitzt verwendbare Git-Metadaten. Aktueller Branch ist `main`,
  HEAD `cb9c3d5e99489476cc07a00260143fe62ddebb0a`; der bestehende umfangreiche
  Arbeitsbaum bleibt bewusst uncommitted und wurde nicht zurueckgesetzt.

## P0 Reliability Evidence 2026-07-25

- Bericht: [P0 Reliability Recovery](./P0_RELIABILITY_RECOVERY.md)
- 50/50 physische Root-Uebergaenge:
  `artifacts/p0-reliability/final-root-tabs-50.json`
- zehn source-aware Kaltstarts:
  `artifacts/p0-reliability/final-startup-10-runs-source-aware.json`
- Briefing trusted Touch und Android Back:
  `artifacts/p0-reliability/final-briefing-events.json` und
  `artifacts/p0-reliability/final-briefing-after-back-second.json`
- Quick Add und Account Back:
  `artifacts/p0-reliability/final-quick-add-open.json`,
  `final-quick-add-after-back.json`, `final-account-open.json` und
  `final-account-after-back.json`
- Offline-Kaltstart und anschliessender Reconnect:
  `artifacts/p0-reliability/final-offline-cached-start-v2.json`,
  `final-reconnect-retry-tap.json` und `final-reconnect-recovered.json`
- Alle Artefakte sind strukturell und enthalten keine Health-Werte,
  Mahlzeiten, Nutzernamen, Texteingaben, Tokens oder Bilder.

## Historical Premium Membership Evidence 2026-07-26

- Vertrag: [Membership Contract](./MEMBERSHIP_CONTRACT.md)
- Komponenten: `packages/product-ui/src/subscription.tsx`
- Tokens und Motion: `packages/product-ui/src/tokens.css`
- Web-Integration: `components/screens/PremiumScreen.tsx`
- Mobile-Integration: `mobile/src/secondary.tsx`
- Regression: `packages/product-ui/src/membership-premium-experience.test.ts`
- QA-Harness: `mobile/membership-visual-qa.html`
- Screenshot-/CDP-Skript: `scripts/capture-membership-visual-qa.mjs`
- Transition-Skript: `scripts/record-membership-transition-qa.mjs`
- Aktuelle Browser-Screenshots und Messnachweise:
  `output/playwright/membership-micro-polish-2026-07-26/`
- Aktuelle physische Samsung-Evidenz:
  `output/samsung/membership-micro-polish-2026-07-26/`
- Damaliges Membership-APK:
  `mobile/android/app/build/outputs/apk/debug/app-debug.apk`,
  54.619.593 Bytes, SHA-256
  `48982F46748F651700544156863910C94264E2399AA8AE4D92011A159FF6BD9B`
- Geraet: Samsung SM-S931B, Android 16, Serial `RFCY30S2LDW`.
- Physisch belegt: Current-/Preview-Hierarchie, Free/Pro/Ultra,
  Font Scale 1.3/1.5, Reduced Motion, Fair Use und Android Back.
- Browserseitig belegt: 18/18 Renderzustaende, 360/390/412 CSS px,
  Pointer-Hits, Manage Subscription, Restore Purchases, stabile 210-ms-
  Transition und kein horizontaler Overflow.
- Der gefilterte Runtime-Audit enthaelt keinen App-Crash, ANR, `TypeError`
  oder ungefangenen Runtimefehler.

Historische Baseline:

- Der unmittelbar vorherige Final-Hierarchy-Build mit SHA-256
  `43CF915B8408F62C51790E541409CB6820D41A8F51FFD5CC96EEE570A11AB98E`
  bleibt unter
  `output/android/membership-final-polish-physical-2026-07-26/`
  nachvollziehbar.
- Das zuvor installierte und physisch gepruefte APK mit SHA-256
  `9284C213C199F587E4ED4001BC6EF038AF847437E45774458114A4D6B24C6FC4`
  bleibt unter
  `output/android/membership-premium-physical-2026-07-26/` nachvollziehbar.
- Alle drei Membership-Artefakte sind historische Evidenz und nicht das
  aktuelle Golden-Path-Artefakt.

## Golden Path and Durability Evidence 2026-07-27

- Plan:
  [GOLDEN_PATH_EXECUTION_PLAN.md](./GOLDEN_PATH_EXECUTION_PLAN.md)
- Ergebnisse:
  [GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md)
- Vollstaendige Kommandonachweise:
  [TEST_EVIDENCE.md](./TEST_EVIDENCE.md)
- Workout-Durability:
  `lib/workoutApi.ts`, `app/api/workouts/sessions/route.ts`,
  `packages/core/src/offline-queue.ts`, `mobile/src/workoutOffline.ts` und
  `supabase/migrations/20260727102000_workout_session_durability.sql`
- Coach-Action-Durability:
  `lib/coachActionResolution.ts`,
  `app/api/coach/actions/[id]/resolve/route.ts` und
  `packages/product-ui/src/coach-action.ts`
- Onboarding-Resume:
  `packages/core/src/onboarding-resume.ts`,
  `packages/product-ui/src/calibration.tsx` und `mobile/src/secondary.tsx`
- Privacy:
  `lib/privacyData.test.ts`, `lib/privacyRoutes.contract.test.ts` und
  `lib/goldenPathContracts.test.ts`
- Root-Back-Reparatur:
  `mobile/src/rootNavigation.ts`, `mobile/src/App.tsx` und
  `mobile/src/rootNavigation.test.ts`
- Aktuelles APK:
  `mobile/android/app/build/outputs/apk/debug/app-debug.apk`,
  54.620.613 Bytes, SHA-256
  `24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C`
- Physische, nicht-destruktive Evidenz: Installation, 5/5 Root-Tabs,
  Account, Membership Preview 3/3, Background/Foreground, reparierter Android
  Back, zehn Kaltstarts und Runtime-Log ohne schwere Fehler.
- Keine private Screenshot-, Video-, UI-Dump- oder Kontoevidenz wurde in das
  Repository aufgenommen.
- Mutierende Golden Paths bleiben wegen fehlender lokaler QA-Secrets,
  unbestaetigtem Preview-Ref, nicht reconciliierter Preview-Migration und
  fehlendem Store-Internal-Track blockiert.

## Controlled Preview QA Preflight - 2026-07-27

- Environment-Evidenz: nur Vorhandensein der erlaubten Variablennamen
  geprueft; 0/7 vorhanden; keine Werte gespeichert.
- Remote-Evidenz: Migrationshistorie ausschliesslich read-only gelistet.
- Sicherheitsurteil: `BLOCKED - PREVIEW PROJECT MISMATCH`, weil der erwartete
  Preview-Ref fehlt und deshalb keine exakte Uebereinstimmung belegbar ist.
- Build-Evidenz: 662 Tests, Typecheck, Lint, Web, Mobile, Capacitor und Android
  erneut gruen.
- Geraete-Evidenz: APK-Installation und Hashgleichheit auf SM-S931B.
- Nicht erzeugt: QA-Screenshots, Videos, UI-Dumps, Exporte oder Account-IDs.
- Kanonischer Bericht:
  [GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md).

## Mutating Preview Golden Path Evidence - Final 2026-07-27

Kanonischer physischer Ordner:

`docs/kryvio-wow/evidence/preview-golden-paths-2026-07-27/`

Wesentliche Artefakte:

- `02-today-account-a.png`: Preview Today fuer QA A.
- `04-nutrition-persisted.png` und `05-nutrition-history.png`: Persistenz.
- `06-barcode-camera.png` und `07-barcode-back-logcat.txt`: Kamera-Lifecycle.
- `10-workout-active.png`, `12-workout-restored-after-process-death.png` und
  `09-training-completed-history.png`: Workout-Durability.
- `13-offline-cached-today.png` und `14-reconnected-today.png`: Offline/Retry.
- `15-account-a-before-signout.png`, `16-account-b-after-switch.png`,
  `17-account-b-nutrition.png` und `18-account-b-training.png`: physischer
  Accountwechsel und sichtbare Isolation.
- `19-final-apk-root-tabs.json`: 50/50 kohaerente Root-Tab-Taps auf dem
  finalen APK.
- `19-final-apk-logcat.txt`: kein Crash, ANR, `TypeError` oder
  `ReferenceError`.
- `20-final-apk-today.png`: final installiertes APK auf Today mit Preview-
  Marker; lokaler und installierter APK-Hash wurden separat gleich bestaetigt.

Die Dateien enthalten ausschliesslich synthetische QA-Daten. Keine Secrets,
Passwoerter, Tokens, E-Mail-Adressen oder vollen Project Refs wurden in die
Evidenz geschrieben.

Finales APK: 55.957.459 Bytes; SHA-256
`561273DEE4C4EB9B79B043D28038BDF578C270E84D070A08968DD1E198AFAED7`.

## Remaining Preview Blocker Evidence - 2026-07-27

Kanonischer Bericht:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md).

Evidenzordner:
`docs/kryvio-wow/evidence/preview-remaining-blockers-2026-07-27/`

- `synthetic-food-scan-input.png`: synthetisches, nicht personenbezogenes Bild.
- `device-food-scan-review.png`: echte Provideranalyse und editierbarer Review.
- `device-food-scan-persisted.png`: gespeicherte Komponenten nach Relaunch.
- `device-offline-checkin-queued.png`: pending Offline-Mutation.
- `device-offline-relaunch-cache.png`: Queue/Cache nach Force Stop offline.
- `device-test-clock-active.png`: sichtbarer Preview-Test-Clock-Marker.
- `device-day-rollover-nutrition.png`: N+1 ohne verschobene N-Meals.
- `results.json`: secretfreier maschinenlesbarer Abschlussstatus.

Finales APK: Version 45.2 (47), 54.485.512 Bytes, SHA-256
`6E38D5364A55A33402A2182BC5DC25AFF0DE9BD3ABF06AE60B99799B3FB0CB68`.

Finale Regression: 143 Testdateien, 699 Tests, alle Builds, Installation,
5/5 Root-Touch und Runtime-Audit bestanden.
