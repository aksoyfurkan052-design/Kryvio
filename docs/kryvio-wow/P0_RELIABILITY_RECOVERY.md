# Kryvio P0 Reliability Recovery

Stand: 2026-07-25

## Urteil

Der reproduzierte Android-Touch-/Root-Navigation-Blocker ist behoben. Der
aktuelle QA-Debug-Build wurde auf einem Samsung SM-S931B installiert und
bestand den geforderten physischen Root-Tab-Vertrag mit 50 von 50
kohaerenten Uebergaengen. Morning Briefing, Quick Add und Account wurden mit
echten Android-Touches geoeffnet; Android Back entfernte den jeweils
besitzenden Layer beziehungsweise kehrte atomar zu Today zurueck.

Das ist ein Go fuer nicht-destruktive Owner-QA. Es ist kein Go fuer eine
externe Multi-Account-Beta oder einen bezahlten Launch, solange die
mutierenden Golden Paths, Zwei-Account-Isolation und Store-Billing nicht mit
dedizierten QA-Konten beziehungsweise im Store Internal Track belegt sind.

## Scope

Dieser Pass betrifft:

- Touch Input, Pointer Events und Root Navigation
- Overlay-, Dialog-, Sheet- und Fullscreen-Lifecycle
- Morning Briefing und Android Back
- Single-Flight- und Double-Submit-Schutz
- Kamera-zu-manueller-Barcode-Handoff
- Workout-Draft-Schreibreihenfolge und Background-Autosave
- account- und umgebungsgebundene Check-in-Offline-Queue
- QA-only strukturelle Runtime-Telemetrie
- Android-Start- und Bootstrap-Messung

Nicht veraendert wurden Product Truth, Recommendation Ranking, Readiness,
Entitlements, Billing, Preise, Auth-Vertraege, Datenbankvertraege oder
Production-Deployments.

## Gefundene Ursachen und Risiken

### 1. Android WebView Illegal Invocation

Der urspruengliche P0-Blocker lag im Root-Navigation-Scheduler. Ungebundene
Referenzen auf `requestAnimationFrame` und `cancelAnimationFrame` wurden im
Android WebView ohne ihren Window-Receiver aufgerufen. Ein physischer Tap
erreichte React, die atomare Navigation brach danach jedoch mit
`TypeError: Illegal invocation` ab.

Der Scheduler verwendet receiver-sichere Wrapper. Route, aktiver Tab, Header
und Content bleiben ein einziger atomarer Navigation Snapshot.

### 2. Geschlossene Overlay-Baeume

Gemeinsame Sheets, Modals und Fullscreen-Flows werden bei `open=false` nicht
mehr als unsichtbarer Fullscreen-Baum gemountet. Backdrop-Close reagiert nur,
wenn der Pointer wirklich den Backdrop selbst trifft. QA-Marker machen den
aktiven Overlay-Stack in QA-Builds pruefbar.

### 3. Verstreute Busy-Guards

React-State allein schliesst das Zeitfenster zwischen erstem Tap und
Re-Render nicht. Ein zentraler `ActionGate` modelliert jetzt
`idle`, `validating`, `pending`, `success`, `error`, `cancelled` und
`timed_out`. Gleiche Aktionen sind synchron single-flight. Nach Fehler,
Timeout oder Cancel wird der Gate wieder freigegeben.

Nutrition, Coach, Training, Workout, Check-in, Reflection, Supplements und
Onboarding verwenden den Gate an ihren mutierenden beziehungsweise teuren
Aktionen.

### 4. Barcode-Handoff

Der manuelle Barcode-Fallback wartet jetzt auf Scanner-Cancel und
Lifecycle-Settling, bevor die erste manuelle Produktsuche startet. Damit
koennen Scanner-Callback und manueller Request nicht mehr gegeneinander
navigieren oder denselben Status ueberschreiben.

### 5. Schreibreihenfolge und Prozess-Lifecycle

Workout-Drafts verwenden eine serialisierte Latest-Write-Queue. Waehrend ein
Write aktiv ist, werden weitere Snapshots auf den neuesten Stand
zusammengefasst. Beim App-Backgrounding wird der aktuelle Draft ueber
denselben Vertrag gespeichert.

Check-ins koennen bei einem transportbedingten Fehler mit stabilem
Local-Day-/Idempotency-Key in der bestehenden verschluesselten,
account- und environmentgebundenen Offline-Queue landen. Replay verwendet
den vorhandenen Check-in-Endpunkt; es gibt keinen neuen Backend-Vertrag.

## QA-Instrumentierung

`KRYVIO_QA_INSTRUMENTATION=1` aktiviert ausschliesslich in einem expliziten
QA-Build einen begrenzten strukturellen Eventpuffer:

- Pointer Down und Click
- Action Phase und Result
- Root-Navigation
- App Lifecycle
- Route, Screen, Action und aktiver Overlay-Typ
- DOM-Hit-Test mit Bounding Box, Pointer Events, Visibility, Opacity und
  Z-Index

Nicht erfasst werden sichtbare Texte, Nutzernamen, Health-Werte,
Recommendation-Text, Mahlzeiten, Fotos, Tokens oder API-Payloads. Ohne die
exakte Build-Variable existiert die Runtime-API nicht.

## Automatisierte Abnahme

| Gate | Ergebnis |
| --- | --- |
| Fokussierte aktualisierte Contract-Tests | 2 Dateien, 12/12 Tests |
| Vollstaendige Vitest-Suite | 128/128 Testdateien, 619/619 Tests |
| Typecheck | `tsc --noEmit`, Exit 0 |
| Lint | `eslint . --quiet`, Exit 0 |
| Web Build | Next.js 15.5.19, 48 Seiten, Exit 0 |
| Mobile Build | TypeScript + Vite, 364 Module, Exit 0 |
| Capacitor Sync | 107 Assets, 7 Android-Plugins, Exit 0 |
| Android Debug | 309 Tasks, `BUILD SUCCESSFUL`, Exit 0 |
| Script-Syntax | beide Android-QA-Skripte `node --check`, Exit 0 |
| Diff-Whitespace | `git diff --check`, Exit 0; nur bestehende LF/CRLF-Hinweise |

Neue beziehungsweise erweiterte Tests decken ab:

- ActionGate Single Flight, Cancel und Timeout
- Latest-Write-Coalescing
- QA-Eventpuffer und Hit-Test
- Scanner-Cancel vor manuellem Barcode-Lookup
- 50 sequenzielle Root-Navigation-Snapshots
- geschlossene Overlays sind nicht gemountet
- Check-in-Queue pro Account und Local Day
- Check-in-Clamping, Idempotency und Offline-Fallback
- aktuelle Coach-/Nutrition-Single-Flight-Vertraege

## Android-Artefakt

- Geraet: Samsung SM-S931B
- ADB: `RFCY30S2LDW`
- Android: 16
- Build Fingerprint:
  `samsung/pa1qxeea/pa1q:16/BP4A.251205.006/S931BXXUACZF1_OXMACZF1:user/release-keys`
- Paket: `com.kryvio.app`
- APK:
  `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- APK-Groesse: 54,688,563 Bytes
- SHA-256:
  `F1C766063582693B7957FB10679BF970B3669C293A774E2AB7C4DBD59982C878`
- Installation: `adb install -r`, `Success`

## Physische Abnahme

### Root Navigation

- 50 angeforderte physische ADB-Touch-Uebergaenge
- 50 bestanden
- 0 fehlgeschlagen
- alle 20 gerichteten Kombinationen der fuenf Root-Tabs enthalten
- bei jedem Schritt:
  - DOM-Hitbox entsprach der Zielaktion
  - genau ein aktiver Tab
  - Route, Tab, Screen und Content Key kohaerent
  - kein aktiver Overlay-Rest

### Overlay und Back

- Morning Briefing: trusted Pointer/Click, Fullscreen-Stack aktiv
- Android Back: Fullscreen-Stack leer, Today weiter kohaerent
- Quick Add: trusted Pointer/Click, Sheet-Stack aktiv
- Android Back: Sheet entfernt, Root Tabs wieder interaktiv
- Account: atomar `/account`
- Android Back: atomar `/root/today`

### Crash und ANR

Der finale kontrollierte Logcat-Audit enthielt keinen Treffer fuer:

- `FATAL EXCEPTION`
- `ANR in com.kryvio.app`
- `Illegal invocation`
- Kryvio Runtime Crash

Die Process-Exit-History enthaelt ausschliesslich die fuer die zehn
Startmessungen absichtlich ausgefuehrten Force Stops sowie normale
WebView-Sandbox-Bereinigung.

### Offline und Reconnect

- WLAN und mobile Daten wurden mit vorher gesichertem Aktivzustand kurz
  getrennt.
- Ein echter Offline-Kaltstart zeigte den accountgebundenen Cached-Today-
  Screen und die letzte Today Decision.
- Der sichtbare State war `offline`; es wurde keine Freshness behauptet.
- Nach Wiederherstellung beider Netzwerkwege wurde der sichtbare Primary Retry
  per echter Android-Hitbox ausgeloest.
- Der finale State war `reconnected`; Root Today und alle fuenf Tabs waren
  wieder verfuegbar.
- WLAN und mobile Daten wurden auf ihren vorherigen aktivierten Zustand
  zurueckgesetzt.

## Start- und Bootstrap-Performance

Messung: zehn echte Force-Stop-Kaltstarts desselben installierten APK mit
vorhandenem, accountgebundenem Cache.

| Metrik | Median | Langsamster Lauf |
| --- | ---: | ---: |
| Time to App Shell | 113.6 ms | 117.1 ms |
| Time to First Meaningful Content | 229.1 ms | 246.9 ms |
| Time to Today Decision | 229.1 ms | 246.9 ms |
| Time to Interactive | 229.1 ms | 246.9 ms |
| Bootstrap Network Duration | 2,800.6 ms | 3,727.0 ms |
| Android Activity TotalTime | 327 ms | 334 ms |

Alle zehn Laeufe zeigten am ersten Interactive-Zeitpunkt:

- Quelle `cache`
- Root Shell sichtbar
- Today Decision sichtbar

Der finale Netzwerk-Snapshot ersetzte den Cache im Hintergrund. Ein
unkonfigurierter Fresh-Account-/No-Cache-Start wurde nicht physisch gemessen
und wird nicht aus diesen Werten abgeleitet.

## Evidenz

Strukturelle, nicht-sensitive Evidenz liegt unter
`artifacts/p0-reliability/`:

- `final-root-tabs-50.json`
- `final-startup-10-runs-source-aware.json`
- `final-briefing-open-second.json`
- `final-briefing-events.json`
- `final-briefing-after-back-second.json`
- `final-quick-add-open.json`
- `final-quick-add-after-back.json`
- `final-account-open.json`
- `final-account-after-back.json`
- `final-offline-cached-start-v2.json`
- `final-reconnect-retry-tap.json`
- `final-reconnect-recovered.json`
- `final-dom-inspect.json`
- `final-ui.xml`

## Bewusst nicht ausgefuehrt

Das verbundene Geraet enthielt eine private bestehende Session. Deshalb
wurden keine Daten erzeugt, geloescht oder verbraucht:

- kein Meal Save/Delete
- kein AI Food Scan und kein Quota-Verbrauch
- kein Barcode-Produkt-Save
- kein Check-in Submit
- kein Workout Start/Finish
- kein Gewicht oder Supplement Log
- kein Health-Permission-Wechsel
- kein Logout/Login oder Account Delete
- kein Kauf, Restore oder Billing-Zustandswechsel

Diese Flows sind automatisiert teilweise abgedeckt, aber ihre physische
Persistenz-/Reload-Abnahme benoetigt mindestens zwei dedizierte,
wegwerfbare QA-Konten. Process-Death waehrend eines mutierenden Drafts,
Kamera-Rotation und Store Billing bleiben ebenfalls offen.

## Release-Wahrheit

| Ziel | Urteil |
| --- | --- |
| P0 Touch-/Navigation-Blocker | Behoben und physisch bestanden |
| Nicht-destruktive Owner-QA | Go |
| Externe Multi-Account Closed Beta | No-Go bis mutierende Zwei-Account-E2E |
| Paid/Public Launch | No-Go bis Billing, Legal und Store-Gates |

Es gab keinen Commit, keinen Branchwechsel, kein Production-Deployment und
keine Store-Aktion.

## Relevante Dateien

- `mobile/src/actionState.ts`
- `mobile/src/actionState.test.ts`
- `mobile/src/qaRuntime.ts`
- `mobile/src/qaRuntime.test.ts`
- `mobile/src/barcodeFallback.ts`
- `mobile/src/barcodeFallback.test.ts`
- `mobile/src/rootNavigation.ts`
- `mobile/src/rootNavigation.test.ts`
- `mobile/src/App.tsx`
- `mobile/src/api.ts`
- `mobile/src/api.test.ts`
- `mobile/src/offline.ts`
- `mobile/src/secondary.tsx`
- `mobile/src/main.tsx`
- `mobile/src/vite-env.d.ts`
- `mobile/vite.config.ts`
- `mobile/scripts/android-webview-qa.mjs`
- `mobile/scripts/android-startup-qa.mjs`
- `packages/core/src/contracts.ts`
- `packages/core/src/offline-queue.ts`
- `packages/core/src/offline-queue.test.ts`
- `packages/product-ui/src/overlays.tsx`
- `packages/product-ui/src/foundation.tsx`
- `packages/product-ui/src/foundation.test.ts`
- `packages/product-ui/src/daily-experience.tsx`
- `packages/product-ui/src/coach-integration.test.ts`
- `packages/product-ui/src/state-integration.test.ts`
