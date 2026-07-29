# Kryvio - Test Evidence

Stand: 2026-07-29

## Aktuelle verifizierte Release-Evidenz

Kanonische Quellen:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md)
und
[COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md](./COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md).

| Gate | Ergebnis |
| --- | --- |
| Food Scan | **PASS** |
| Mutating Offline Replay | **PASS** |
| Safe Day Rollover | **PASS** |
| Fokussierte Coach-Action-Tests | 6/6 Dateien, 38/38 Tests, Exit 0 |
| Vollstaendige Regression | 151/151 Testdateien, 750/750 Tests, Exit 0 |
| Typecheck | Exit 0 |
| ESLint | Exit 0 |
| Next Production Build | Exit 0; Production-Graph verifiziert |
| Next Preview Build | Exit 0; Preview-Graph verifiziert |
| Mobile Production Build | Exit 0; 374 Module |
| Mobile QA Build | Exit 0; 378 Module |
| Capacitor Production Sync | Exit 0 |
| Capacitor QA Sync | Exit 0 |
| Android Release Build | Exit 0; `assembleRelease`, 401 Tasks |
| Android QA Debug Build | Exit 0; `assembleDebug`, 309 Tasks |
| Samsung-Installation | **PASS** |
| Samsung Coach Home | **PASS** |
| Root-Tabs | **5/5 PASS** |
| Crash / ANR / ungefangener TypeError | **0 / 0 / 0** |
| Isolierter Preview-Migrations-Dry-Run | **PASS**; exakt eine ausstehende Migration |
| Produktiver Coach Apply/Undo auf Preview | **PASS** |
| Coach Apply-/Undo-Replays | **PASS**; jeweils keine zweite Mutation |
| Coach QA-A/B-Isolation und Cleanup | **PASS** |

Aktuelles QA-Debug-Artefakt:

- Version: **45.2 (47)**
- Groesse: **54.533.706 Bytes**
- SHA-256:
  `10B6108A22B4885BFE3C66F3CEE5371F560420F1D98AC4B7F6EDACCC3FC3E043`

Production-Release-Nachweis:

- unsigned APK, nicht installiert und nicht veroeffentlicht;
- Groesse: **46.160.421 Bytes**;
- SHA-256:
  `B495C4E9BAFD9A0B36F46BCAF365112070DB2A3D2F77B86DB565D2C02383EE4B`.

Coach-Action-Migration:

- Datei:
  `supabase/migrations/20260729120000_productive_reversible_coach_action.sql`;
- 480 Zeilen, 17.035 Bytes;
- SHA-256:
  `EAFF62F7A038B65C6EAA5037805B8444A83352037FDC2FA4E997AED4D5DAAC32`;
- ausschliesslich auf `Kryvio Preview` angewendet;
- Preview-History enthaelt danach exakt die vier vorherigen Versionen plus
  `20260729120000`;
- Production nicht angewendet und unveraendert.

Coach-Action-E2E:

- Proposal: **PASS**, 3.789,6 ms;
- Apply: **PASS**, 637,1 ms;
- Applied Reload: **PASS**, 2.681,7 ms;
- Apply-Replay: **PASS**, keine zweite Mutation;
- Undo: **PASS**, 485,9 ms;
- Undone Reload: **PASS**, 1.465,7 ms und exakter Ausgangswert;
- Undo-Replay: **PASS**, keine zweite Mutation;
- QA Account B: fremdes Read/Resolve/Undo jeweils blockiert;
- finale Result-Version: **2**;
- Fixture-, Adjustment- und Usage-Cleanup: **PASS**.

Evidenzordner:
`docs/kryvio-wow/evidence/preview-remaining-blockers-2026-07-27/` und der
sichere synthetische Samsung-Nachweis
`docs/kryvio-wow/evidence/coach-action-qa-coach-home-2026-07-29.png`.

Abweichende Testzahlen, APK-Daten oder offene Pfade in den folgenden
chronologischen Abschnitten sind historische Momentaufnahmen.

## Historische Baseline-Testumgebung

- Projektwurzel: `C:\Users\aksoy\Downloads\Kryvio-submission`
- Betriebssystem: Windows, PowerShell
- Android-Geraet: Samsung SM-S931B, ADB `RFCY30S2LDW`
- Paket: `com.kryvio.app`, installierte Version 45.1, Code 46
- Runtime: physische Android-App plus Chrome DevTools Protocol fuer kontrollierte WebView-Zustaende
- Web: Next Production Build und Production HTTP Smokes
- Keine produktiven Datenmutationen im visuellen Audit: kein Meal Save/Delete, kein Check-in Submit, kein Workout Start/Finish, kein Kauf, kein Logout, kein Account Delete.

## Historische Baseline-Kommandos

| Kommando | Exit | Laufzeit | Ergebnis |
| --- | ---: | ---: | --- |
| `npm.cmd run lint` | 0 | 12.153 s | 0 Fehler, 19 Warnungen |
| `npm.cmd run typecheck` | 0 | 9.251 s | TypeScript erfolgreich |
| `npm.cmd test` | 0 | 5.655 s Wrapper | 60/60 Testdateien, 247/247 Tests; Vitest intern 4.18 s |
| `npx.cmd vitest run packages/product-ui/src` | 0 | 3.856 s | 8/8 Dateien, 17/17 Tests; Teil der 247 |
| `npm.cmd run build` | 0 | 68.192 s | Next 15.5.19, 48 Seiten |
| `npm.cmd run build --workspace mobile` | 0 | 14.303 s | 304 Module, 107 Assets |
| `npx.cmd cap sync android` aus `mobile` | 0 | 3.055 s | 7 Plugins synchronisiert |
| `android\gradlew.bat -p android assembleDebug` | 0 | 4.750 s | APK, 55,424,660 Bytes |
| `android\gradlew.bat -p android bundleRelease` | 0 | 80.331 s | AAB, 35,681,245 Bytes; nicht release-signiert |
| `adb shell am start -W -n com.kryvio.app/.MainActivity` | 0 | 400 ms WaitTime | Kaltstart, kein Crash/ANR |
| `npm.cmd audit --omit=dev --json` | 0 | dokumentiert | 0 bekannte Production-Schwachstellen |

## Teil 2 - P0 Security Foundation

| Kommando | Exit | Ergebnis |
| --- | ---: | --- |
| fokussierte Queue/Storage/Logout/State-Tests | 0 | 5 Dateien, 18/18 Tests |
| `npm.cmd test` | 0 | 65/65 Testdateien, 265/265 Tests |
| `npm.cmd run lint -- --quiet` | 0 | keine ESLint-Fehler |
| `npm.cmd run typecheck` | 0 | TypeScript erfolgreich |
| `npm.cmd run build` | 0 | Next 15.5.19, 48 Seiten; ein nicht blockierender Hook-Abhängigkeits-Hinweis |
| `npm.cmd run build --workspace mobile` | 0 | 309 Module; JavaScript-Chunks unter 500 KB |
| `npx.cmd cap sync android` | 0 | 7 Plugins synchronisiert |
| `mobile/android/gradlew.bat assembleDebug` mit Android-Studio-JBR | 0 | APK 55.424.660 Bytes; SHA-256 `D6E79AD9C7BE1D3D04E75567EE9191F318CF0435BC8AE0FA5A944F6A4A63457E` |
| `adb install -r app-debug.apk` | 0 | `Success`; bestehende App-Daten erhalten |
| `adb shell am start -W -n com.kryvio.app/.MainActivity` | 0 | Cold Start, TotalTime 561 ms, Activity resumed |
| gefiltertes Android-Startlog | 0 | keine `FATAL EXCEPTION`, kein ANR im kontrollierten Startfenster |
| `adb shell dumpsys package com.kryvio.app` | 0 | Version 45.1, Code 46, Update 19.07.2026 14:10:12 |

Automatisiert belegt:

- Account A und B koennen Queue-Inhalte weder sehen noch mit fremder Session ausfuehren.
- Preview/Production und unterschiedliche Supabase-Projekte verwenden getrennte Namespaces.
- Ownerlose Legacy-Eintraege werden verworfen; sensible Payloads werden nicht migriert.
- Idempotenz und Prozessneustart erzeugen keine doppelten Operationen.
- Health-/Weight-Retry bleibt bei Secure-Storage-Ausfall geschlossen.
- Logout invalidiert Memory vor Remote-Aufrufen und setzt Cleanup trotz einzelner Fehler fort.
- React-State-Persistenz wird mit einem konkreten State ausgefuehrt, nicht aus einem erneut aufrufbaren State-Updater.

Noch nicht physisch belegt:

- Zwei echte QA-Konten mit pending Queue auf demselben Samsung.
- Geplante Supplement-Notification nach Logout.
- Health-/Weight-Retry vor und nach Logout bei absichtlich offline geschaltetem Backend.
- Account-Delete inklusive lokaler und serverseitiger Vollbereinigung.

Die USB-/ADB-Verbindung brach nach Installation und Kaltstart erneut ab. Ein danach angeforderter Screenshot ist deshalb kein gueltiges PNG geworden und wird nicht als visuelle Evidenz gewertet.

## Teil 3 - Authoritative Bootstrap und Product Truth

| Kommando | Exit | Ergebnis |
| --- | ---: | --- |
| fokussierte Product-Truth- und Health-Signal-Tests | 0 | 2 Dateien, 11/11 Tests |
| fokussierte Client-/API-Tests | 0 | 3 Dateien, 16/16 Tests |
| `npm.cmd test -- mobile/src/api.test.ts` | 0 | 1 Datei, 6/6 Tests; Android konsumiert V8-`truth` vor Legacy-Feldern |
| `npm.cmd test` | 0 | 66/66 Testdateien, 272/272 Tests |
| `npm.cmd run lint -- --quiet` | 0 | keine ESLint-Fehler |
| `npm.cmd run typecheck` | 0 | TypeScript erfolgreich |
| `npm.cmd run build` | 0 | Next 15.5.19, 48 Seiten; bekannter Hook-Abhaengigkeits-Hinweis in `FitCoreProvider.tsx` |
| `npm.cmd run build --workspace mobile` | 0 | 310 Module; groesster JS-Chunk 326.29 KB |
| `npx.cmd cap sync android` | 0 | 7 Plugins synchronisiert |
| `mobile/android/gradlew.bat assembleDebug` | 0 | APK 55.424.660 Bytes; SHA-256 `CB51D211C7B68E854193C73E07BEBFBA7F4CA2E801CE8AB8183F494067053975` |
| `adb install -r app-debug.apk` | 0 | `Success`; bestehende App-Daten erhalten |
| `adb shell cmd package resolve-activity --brief com.kryvio.app` | 0 | `com.kryvio.app/.MainActivity` |
| `adb shell am start -n com.kryvio.app/.MainActivity` | 0 | App gestartet; Prozess `24295` lief nach 5 Sekunden |
| `adb exec-out uiautomator dump /dev/tty` | 0 | Capacitor WebView gerendert; kein Native-Crash-Screen |
| gefiltertes Android-Log nach Launch | 0 | keine `FATAL EXCEPTION`, kein `AndroidRuntime`-Crash und kein ANR im kontrollierten Logfenster |

Automatisiert belegt:

- `BootstrapPayloadV8` enthaelt einen canonical `truth` Snapshot fuer Profil, Capabilities, Entitlement, Nutrition, Recovery, Check-in, Workout, Health-Signale, Empfehlungen, Connection State und Notifications.
- Web und Android konsumieren zuerst `truth`; V7-Daten bleiben nur als Kompatibilitaets-Fallback.
- Der Server waehlt heutige Recovery-, Check-in- und Decision-Datensaetze exakt nach `date_key`; vorherige Tagesdaten werden nicht mehr als heutige Wahrheit bevorzugt.
- Health-Permissions werden pro Signal aus JSON-Status gelesen. `steps`, `activeEnergy`, `hrv`, `restingHeartRate` und `sleep` erhalten eigene Reparaturaktionen.
- Recommendations werden deterministisch nach Rank, Prioritaet und ID gewaehlt.

Physisch belegt:

- Samsung SM-S931B (`RFCY30S2LDW`) war nach ADB-Neustart verbunden.
- Die neue APK wurde installiert und kalt gestartet.
- Screenshot gespeichert: `artifacts/android-v47-launch-pull.png`.
- Der sichtbare Today-Screen zeigt die neue One-Decision-/Readiness-Struktur aus dem gemeinsamen Product-Truth-Pfad.

Noch nicht belegt:

- Voller Live-Replan nach gespeicherter Mahlzeit, Workout-Abschluss, Check-in, Health-Sync und Supplement-Log.
- Physischer Zeitzonenwechsel ueber Mitternacht; die zentrale Tagesauswahl ist automatisiert abgesichert.
- DE/EN/TR Runtime-Wechsel ueber Reload, Logout und OAuth; die Prioritaet zwischen Profil und Storage ist automatisiert abgesichert.

## Foundation-Abschluss 2026-07-20

| Kommando | Exit | Ergebnis |
| --- | ---: | --- |
| Foundation-Fokustests | 0 | 6 Dateien, 32/32 Tests |
| `npm.cmd test` | 0 | 70/70 Testdateien, 297/297 Tests; Vitest 4.69 s, Wrapper 8.554 s |
| `npm.cmd run typecheck` | 0 | TypeScript erfolgreich; 12.333 s |
| `npm.cmd run lint -- --quiet` | 0 | keine ESLint-Fehler; 15.506 s |
| `npm.cmd run build` | 0 | Next 15.5.19, 48 Seiten; 65.865 s; bekannter Hook-Hinweis |
| `npm.cmd run build --workspace mobile` | 0 | 313 Module; groesster JS-Chunk 328.42 kB; 14.676 s |
| `mobile/android/gradlew.bat assembleDebug` | 0 | APK 55.424.660 Bytes; SHA-256 `833844C70EB95B7CE0556E7925A2AC4EE9BA0294003C8BF7EC5217917C157C51` |
| `adb install -r` | 0 | `Success` auf Samsung SM-S931B |
| `adb shell am start -W` | 0 | Cold Start; `TotalTime 399 ms`, `WaitTime 403 ms` |
| lokaler Markdown-Linkcheck | 0 | 0 defekte Links unter `docs/kryvio-wow` |

Automatisiert belegt:

- Locale-Prioritaet ist fuer Core, Web und Android `selected -> profile -> storage -> English`. Browser- oder Geraete-Locale erzwingt kein Deutsch.
- Der gemeinsame `DayContext` deckt Vienna/UTC, DST, Mitternacht, explizite Day Keys und Zeitzonenwechsel ab.
- Meal Save, Check-in Save, Workout Finish, Health Sync und Supplement Log verwenden denselben idempotenten Live-Replan-Vertrag. Weight verwendet den separaten Intelligence-Refresh.
- Native Requests senden die IANA-Zeitzone; Bootstrap und day-bound APIs verwenden den serverseitig validierten Kontext.
- Alte Offline-Workout-Payloads werden normalisiert oder sicher verworfen, ohne eine zweite Session zu erzeugen.
- V8 `truth` ist canonical. Der eingefrorene V7-Fallback und sein Sunset-Gate sind in `V7_COMPATIBILITY.md` dokumentiert.

Physisch belegt:

- APK 55.424.660 Bytes, SHA-256 `833844C70EB95B7CE0556E7925A2AC4EE9BA0294003C8BF7EC5217917C157C51`, wurde per `adb install -r` auf `SM-S931B` installiert.
- Cold Start: `Status: ok`, `LaunchState: COLD`, `TotalTime: 399 ms`, `WaitTime: 403 ms`.
- Eine bestehende AAL2-Session bootstrappte auf Today; der fruehere endlose Verifizierungs-/Bootstrap-Zustand trat nicht auf.
- Today, Nutrition, Training, Recovery und Coach wurden ueber den WebView-DOM angesteuert. Es gab keine HTTP-API-Fehler, nicht abgebrochenen Netzwerkfehler oder Runtime-Ausnahmen im kontrollierten Fenster.
- Screenshots: `artifacts/v47-foundation/shadow-today.png`, `shadow-nutrition.png`, `shadow-training.png`, `shadow-recovery.png`, `shadow-coach.png`.

Deployment-Wahrheit:

- Der physische Smoke verwendete einen nicht aliasierten Production-Target-Shadow-Deployment, damit die neue Native-CORS-/Timezone-Schnittstelle ohne Live-Promotion pruefbar war.
- Die Projekt-Schutzkonfiguration wurde danach auf `all_except_custom_domains` zurueckgesetzt, der dedizierte QA-Bypass widerrufen und der temporaere Alias entfernt.
- Die Live-Production-Domain wurde nicht promoviert oder veraendert.
- Stable Production antwortet beim Native-Preflight mit HTTP 204, erlaubt aber `X-Kryvio-Timezone` noch nicht in `Access-Control-Allow-Headers`. Der neue Client kann deshalb erst nach Promotion des getesteten Server-Builds dauerhaft gegen Production bootstrappen.
- Die installierte QA-APK ist deshalb nur Testevidenz. Nach einem Neustart ist der Shadow-Host wieder geschuetzt; eine dauerhaft nutzbare APK benoetigt eine explizit freigegebene Production-Promotion.

Weiter offen:

- zwei dedizierte QA-Konten fuer Accountwechsel, Offline Replay, Retry, Reminder-Cleanup und Account Delete;
- persistierender Save/Reload-Nachweis fuer die fuenf Live-Replan-Ereignisse;
- DE/EN/TR Runtime-Wechsel ueber Reload, Logout und OAuth;
- physischer Zeitzonenwechsel ueber Mitternacht.

## Build- und Warnungswahrheit

- Web First Load JS: Nutrition 549 kB, Workouts 537 kB, Dashboard 532 kB, AI 529 kB, Recovery 521 kB; Shared 108 kB.
- Mobile groesster Vite-Chunk: 321.37 kB / 116.70 kB gzip.
- ESLint: 19 Warnungen, vor allem unbenutzte Native Imports/Variablen und anonyme Default Exports.
- Gradle: `flatDir`- und Gradle-9-Deprecation-Warnungen.
- Android Release Bundle wurde ohne `KRYVIO_ANDROID_KEYSTORE_PATH` erzeugt und ist nicht fuer Play signiert.
- Kein eigener Formatter-Script, keine gerenderte Component-Suite und keine konfigurierte automatisierte E2E-Suite.

## Runtime-Matrix

| Bereich | Aktion | Ergebnis | Evidenz |
| --- | --- | --- | --- |
| App Start | Cold Start mit bestehender AAL2-Session | Today renderte ohne Crash/ANR | `01-today.png`, Android Startlog |
| Root Tabs | Today, Nutrition, Training, Recovery, Coach | alle erreichbar; gemeinsame Readiness 33-55 | `01` bis `05` |
| Account | Account, Membership, Devices, Supplements | erreichbar; Ultra Beta sichtbar | `06`, `07`, `08`, `22`, `23` |
| Nutrition Search | Query `banana` | Kryvio- und USDA-Ergebnisse mit Portion/Quelle | `18`, `19` |
| Barcode | EAN `3017620422003` | Nutella aus Open Food Facts | `15`, `16` |
| Grammskalierung | 100 g -> 200 g | 539 -> 1,078 kcal; P 6.3 -> 12.6 g; C 57.5 -> 115 g; F 30.9 -> 61.8 g | `16`, `17` |
| AI Food Scan | Nicht-Food-Bild auswaehlen | nach ca. 20 s sicher abgelehnt; keine erfundene Mahlzeit | textuelle Runtime-Evidenz; privates Pickerbild nicht verlinkt |
| Coach Text | Quick Question senden | echte Antwort nach ca. 19 s mit Evidence und Actions | `26-coach-response.png` |
| Coach Meal Photo | Nicht-Food-Bild | sicherer manueller Fallback nach ca. 20 s | `27-coach-photo-fallback.png` |
| Health Sync | manuell synchronisieren | ca. 21 s bis `Health is current` | `22-devices.png` |
| Health Signals | Diagnose ansehen | Sleep 1, RHR 1, Heart Rate 24, Steps 1; HRV/Active kcal/Training keine 24-h-Daten | `22-devices.png` |
| Body Check-in | Step 1-3, Front/Back Map | Auswahl funktioniert; Submit bewusst abgebrochen | `20`, `21` |
| Plan Builder | Plans und Create Plan | strukturierte Felder sichtbar; Save abgebrochen | `25-training-plans.png` |
| Supplements | Liste und Add Form | Routinen; numerische Menge + Einheit + Zeit | `23`, `24` |
| Grossschrift | Android `font_scale=1.3`, danach auf 1.0 zurueckgesetzt | Bottom-Tablabels abgeschnitten | `28-large-font.png` |
| Kleine Viewport | WebView 320x568 Simulation, danach Override entfernt | Headeraktionen fehlen/ueberlaufen, feste Nav dicht | `29-webview-320x568.png` |
| Tastatur | Nutrition Search mit Keyboard | Suche sichtbar; Bottom Nav bleibt sichtbar | `30-keyboard-search.png` |
| Offline | CDP Network offline, danach sofort wieder online | Food Search meldet `No matching product found` statt Offlinefehler | `31-offline-food-search.png` |

## Nicht-sensitive Screenshots

Ordner: `artifacts/kryvio-wow-part-01/current-2026-07-19/`

- `01-today.png`
- `02-nutrition.png`
- `03-training.png`
- `04-recovery.png`
- `05-coach.png`
- `06-account.png`
- `07-account-lower.png`
- `08-membership.png`
- `11-ai-food-scan-entry.png`
- `15-barcode.png`
- `16-barcode-result.png`
- `17-barcode-200g.png`
- `18-food-search.png`
- `19-food-search-results.png`
- `20-checkin-step1.png`
- `21-body-map-front.png`
- `22-devices.png`
- `23-supplements.png`
- `24-supplement-form.png`
- `25-training-plans.png`
- `26-coach-response.png`
- `27-coach-photo-fallback.png`
- `28-large-font.png`
- `29-webview-320x568.png`
- `30-keyboard-search.png`
- `31-offline-food-search.png`

## Datenschutz der Evidenz

- `09-profile-settings.png` und `10-quick-add.png` enthalten Accountinformationen beziehungsweise deren Hintergrund und werden nicht geteilt.
- Picker-/Galerieaufnahmen koennen private Thumbnails enthalten und werden nicht verlinkt.
- Keine Mahlzeitenbilder, Health-Payloads, Coach-Freitexte, Tokens oder Email-Adressen wurden in dieses Dokument kopiert.

## Automatisierte Testabdeckung

Gut abgedeckt:

- Recovery/Baselines/fehlende Signale/Carryover;
- Nutrient Scaling, Reconciliation, Feedback und Allergieregeln;
- Auth Redirects/MFA/PKCE-Helfer;
- API Validation, RLS-orientierte Contracts, Entitlements und Billing Idempotenz;
- Workout Template/Session Domainlogik;
- i18n-Helfer und Offline-Queue-Basis.

Nicht ausreichend abgedeckt:

- gerenderte Root- und Overlay-Komponenten;
- automatisierte Android Kamera-/Health-/Notification-Flows;
- Fresh Signup/Onboarding;
- echtes Food-Foto bis Meal Save/Reload;
- Workout Restart/Restore/Finish;
- Coach Proposal Apply/Reload;
- zwei Accounts mit pending Queue;
- Play Billing Internal Track;
- TalkBack und Visual Regression.

## Evidenzgrenzen

- Die 320x568-Pruefung ist eine WebView-Simulation, kein separates physisches 320-px-Geraet.
- Grosse Schrift wurde nur punktuell auf dem physischen Samsung geprueft, nicht fuer jeden Screen.
- Leere und partielle States waren erreichbar; ein vollstaendiger produktiver Datensatz fuer jedes Signal wurde nicht erfunden.
- Kein iOS-Runtime-Test auf Windows.
- Kein echter Kauf und keine Rechtsfreigabe.

## Part-4-Code-Gate 2026-07-20

| Kommando | Exit | Ergebnis |
| --- | ---: | --- |
| Foundation-Fokustests | 0 | 6 Dateien, 21/21 Tests |
| `npm.cmd test` | 0 | 76/76 Testdateien, 318/318 Tests; finaler Lauf Vitest 2.86 s |
| `npm.cmd run typecheck` | 0 | TypeScript erfolgreich |
| `npm.cmd run lint -- --quiet` | 0 | keine ESLint-Fehler |
| `npm.cmd run build` | 0 | 39.8 s; Next 15.5.19, 48 Seiten; nur bekannter Hook-Dependency-Hinweis in `FitCoreProvider` |
| `npm.cmd run build --workspace mobile` | 0 | 322 Module; groesster JS-Chunk 344.57 kB und damit unter 500 kB |
| `npm.cmd run sync --workspace mobile` | 0 | 107 Product Assets; sieben Android-Plugins synchronisiert |
| `npx.cmd cap sync android` | 0 | Android-Assets und Plugins erfolgreich synchronisiert |
| `mobile/android/gradlew.bat assembleDebug` | 0 | APK 55.424.660 Bytes; SHA-256 `6E3BF14BFF4F2ED8A35A0E5C0E3BC5C0BFA6DDE63DB912306AEE6DDCE42D2414` |

Zusaetzlich automatisiert belegt:

- exakte Root-Ziele und Root-Nav-Sichtbarkeit;
- Android-Back-Prioritaet und Double-Dispatch-Schutz;
- sichere Haptic-Fallbacks;
- semantische Token- und Foundation-Komponentenvertraege;
- Englisch-Fallback, Foundation-Copy-Vollstaendigkeit und UTF-8-Artefaktpruefung.

## Physische Part-4-Abnahme 2026-07-20

- Samsung SM-S931B (`RFCY30S2LDW`) verbunden; finale Debug-APK per `adb install -r` mit `Success` installiert.
- Finaler Kaltstart: `LaunchState COLD`, `TotalTime 426 ms`; kein Kryvio-Crash und kein Kryvio-ANR im kontrollierten Logfenster.
- Today, Nutrition, Training, Recovery und Coach wurden mit demselben authentifizierten Konto geoeffnet.
- Quick Add und Account-Detail wurden geoeffnet und mit Android Back geschlossen, ohne die App in den Hintergrund zu schicken.
- Check-in, Training-Plan-Editor und Coach-Foto-Picker schliessen mit Android Back jeweils den obersten Layer.
- Check-in-Inhalt blieb innerhalb des gemeinsamen Overlay-Scrollers erreichbar; Header und Aktionsbereich kollidierten nicht.
- Schriftfaktor 1.3 und 1.5 wurde auf dem Today-Screen geprueft. Root-Labels blieben lesbar; keine Viewport-Skalierung veraenderte die typografische Hierarchie.
- Android-Animator-, Transition- und Window-Scale wurden testweise auf 0 gesetzt. Nicht notwendige CSS-Bewegung wurde unterdrueckt; anschliessend wurden die Systemwerte auf 0.5 und die Schrift auf 1.0 zurueckgesetzt.
- Der identische Today-Vorher-/Nachher-Vergleich und ein Root-Screen-Contact-Sheet wurden gemeinsam visuell geprueft, nicht als isolierte Screenshots bewertet.
- Artefakte: `artifacts/kryvio-wow-part-04/samsung/today-before-after.png`, `root-screens-contact-sheet.png`, `font-scale-comparison.png` und `16-final-today.png`.

Historische Part-4-Evidenzgrenze: Zum damaligen Zeitpunkt blockierte Stable Production `X-Kryvio-Timezone`; die isolierte Part-4-Geraete-QA verwendete deshalb einen temporaeren WebView-Fetch-Wrapper. Dieser Wrapper war nie Produktcode. Der nachfolgend dokumentierte Part-5-Stable-Smoke lief ohne Wrapper und ersetzt diese alte Auslieferungsgrenze.

## Teil-5-Code- und Build-Gate 2026-07-20

| Kommando | Exit | Ergebnis |
| --- | ---: | --- |
| Teil-5-Fokustests | 0 | Briefing-, Daily-Intelligence-, Daily-Experience-, Recovery-, Analytics- und Bootstrap-Vertraege gruen |
| `npm.cmd test` | 0 | 81/81 Testdateien, 354/354 Tests; Vitest 5.76 s, Wrapper 7.6 s |
| `npm.cmd run typecheck` | 0 | TypeScript erfolgreich; 9.1 s |
| `npm.cmd run lint -- --quiet` | 0 | keine ESLint-Fehler; 11.4 s |
| `npm.cmd run build` | 0 | Next 15.5.19, 48 Seiten; bekannter Hook-Dependency-Hinweis in `FitCoreProvider` |
| `npm.cmd run build --workspace mobile` | 0 | 330 Module; groesster JS-Chunk `kryvio-product-ui` 371.92 kB und damit unter 500 kB |
| `npm.cmd run sync --workspace mobile` | 0 | 107 Assets und sieben Android-Plugins; iOS-SPM-Warnung fuer Barcode-Plugin |
| `mobile/android/gradlew.bat assembleDebug` | 0 | mit `JAVA_HOME=C:\Program Files\Android\Android Studio\jbr`; 26.7 s |

Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 52,86 MB
- SHA-256: `5EEAD02D13BD291B51A87DEFEC5895F128F3F6719FE7CB241AE176C6FDCCEB11`

Automatisiert belegt:

- lokalisierte Greeting-Zeit und neutraler Fallback ohne Namen;
- Briefing nur am ersten sinnvollen Tagesstart beziehungsweise fuer expliziten/Notification-Einstieg oder echte neue Prepared Activity;
- accountgebundene Day-Key-/Recommendation-/Briefing-Version und Skip-Persistenz;
- ausschliesslich reale Preparation Steps und maximal eine optionale Frage;
- gleiche Recommendation, Readiness, Evidence und Confidence auf Today und Recovery;
- kein 100-Prozent-Confidence-Zustand;
- maximal vier zentral priorisierte Recovery-Treiber;
- fehlende Signale mit Repair-Prioritaet und stale Signale ohne Nullwert-Fallback;
- getrennte Permission Coverage, Data Availability und verwendete Signale;
- Plan Update und Prepared Activity nur bei echtem Ereignis;
- Cached Product Truth fuer stale/offline/error;
- Retry als Primary und `Anderes Konto` als Secondary bei gueltiger Session;
- Reduced Motion und semantischer einmaliger Plan-Update-Status;
- privacy-safe Analytics-Allowlist ohne Healthwerte oder sichtbare Texte.

Historischer Stand vor der Stable-Promotion - damals nicht belegt:

- erstes Briefing des lokalen Tages, Skip und Notification-Einstieg auf dem Geraet;
- Today, Recovery, Evidence und Android Back im finalen Teil-5-Build;
- Missing HRV, stale Health, no Health Connect und Offline mit kontrollierten physischen Zustaenden;
- Schriftfaktor 1.3/1.5 und Reduced Motion fuer die neuen Teil-5-Komponenten;
- authentifizierter Same-Viewport-Before-/After-Vergleich;
- sichtbarer persistierender Live Replan mit dediziertem QA-Datensatz.

Nach erneuter Samsung-Verbindung wurde der damalige Zwischenbuild installiert und der Start separat geprueft. Zu diesem historischen Zeitpunkt war die spaeter unter `Stable-Promotion und physische Part-5-Evidenz 2026-07-21` dokumentierte Production-Promotion noch nicht durchgefuehrt.

Historischer lokaler Preview-Nachweis vom 2026-07-20: `http://localhost:3000` lieferte damals HTTP 200 und den alten Titel `Kryvio AI Coach OS`. Die aktuelle oeffentliche Metadata verwendet `Kryvio`; der alte Titel bleibt hier ausschliesslich als historische Testevidenz erhalten.

## Physische Teil-5-Installation 2026-07-20

| Pruefung | Ergebnis |
| --- | --- |
| Geraet | Samsung SM-S931B, Serial `RFCY30S2LDW` |
| APK | 55.424.660 Bytes, SHA-256 `5EEAD02D13BD291B51A87DEFEC5895F128F3F6719FE7CB241AE176C6FDCCEB11` |
| Installation | `adb install -r` -> `Success`; bestehende App-Daten erhalten |
| Installierter Build | `versionName=45.1`, `versionCode=46`, `lastUpdateTime=2026-07-20 22:49:03` |
| Kaltstart | `LaunchState COLD`, `TotalTime 505 ms`, PID 29429 |
| Crash/ANR | kein Kryvio-Crash und kein Kryvio-ANR im kontrollierten Startfenster |
| Sichtbarer Zustand | kompakter `Data could not be loaded`-State; Anmeldung bleibt gueltig; Retry primary, anderes Konto secondary |
| Retry-Diagnose | WebView-CDP: `x-kryvio-timezone` nicht in `Access-Control-Allow-Headers`; `HeaderDisallowedByPreflightResponse` fuer `/api/app/bootstrap` |
| Screenshot | `artifacts/kryvio-wow-part-05/samsung/01-installed-launch.png` |

Abnahmegrenze: Installation, App-Prozess und Fehlerzustand sind physisch belegt. Morning Briefing, Today, Recovery, Evidence, Missing/stale/Offline, Grossschrift und Reduced Motion sind nicht belegt, weil Stable Production den Bootstrap vor dem Produktzustand blockiert. Es wurde kein Client-Workaround eingebaut und Production nicht veraendert.

## Stable-Promotion und physische Part-5-Evidenz 2026-07-21

### Deployment-Identitaet

| Rolle | Deployment / Build | Nachweis |
| --- | --- | --- |
| Getesteter Shadow | `dpl_7xCRCREDrc83hKbV6xgmsWvjuH4d` / `bld_l5for0osw` | Native Preflight, authentifizierter Bootstrap und Health Sync im Shadow gruen |
| Promovierter Stable-Stand | `dpl_BZazqJX6DqJUivaVF86HeBU87gXL` / `bld_4z2baryzy` | Stable Alias `https://kryvio-v24-adaptive-i18n.vercel.app`, Target Production, Ready |
| Rollback | `dpl_6U7f381BK27LmAvLhKmjLrPf3Xhp` / `bld_mtd9d3lng` | vor Promotion dokumentiert und unveraendert verfuegbar |

Vercel erzeugte bei der Promotion eine Production-Kopie des getesteten Shadow-Artefakts. Die Deployment-ID ist daher neu; der promotete Quellstand blieb derselbe. Account-, Queue-, Billing- und Entitlement-Vertraege wurden nicht veraendert.

### Stable-CORS

`OPTIONS /api/app/bootstrap` lieferte fuer `capacitor://localhost` und `https://localhost` jeweils HTTP 204. `Access-Control-Allow-Headers` enthielt:

- `Authorization`
- `Content-Type`
- `Idempotency-Key`
- `X-Request-ID`
- `X-Kryvio-Platform`
- `X-Kryvio-Timezone`

Fehlende und syntaktisch ungueltige Authentifizierung blieben 401 ohne Redirect. Der authentifizierte native Stable-Bootstrap wurde auf dem Samsung mit Geraetezeitzone `Europe/Istanbul` belegt. Eine separate authentifizierte Vienna-/UTC-Matrix konnte nach Trennung der USB-Verbindung nicht mehr abgeschlossen werden und bleibt offen.

### Physischer Samsung-Smoke

Geraet: Samsung SM-S931B, Serial `RFCY30S2LDW`, physisch 1080x2340, WebView-CSS-Viewport 360x780 bei DPR 3.

Belegt ohne Client-Wrapper:

- Stable-Bootstrap mit gueltiger Session;
- Morning Briefing mit korrekter Tageszeit, Nutzername, echten Preparation Steps, maximal einer Frage, Skip, Decision und Primary Action;
- Today mit genau einer Decision, einer dominanten Primary Action, Why-Aktion, kompakter Readiness und Tagesplan-Rows;
- kompakter gueltige-Session-Datenfehler mit Retry als Primary und anderem Konto als Secondary;
- kein Crash/ANR im kontrollierten Startfenster.

Wesentliche Screenshots:

- `artifacts/kryvio-wow-part-05/samsung/17-stable-foreground.png`
- `artifacts/kryvio-wow-part-05/samsung/18-stable-briefing.png`
- `artifacts/kryvio-wow-part-05/samsung/20-stable-retry-cold-9s.png`
- `artifacts/kryvio-wow-part-05/samsung/26-after-real-skip.png`
- `artifacts/kryvio-wow-part-05/samsung/27-after-skip-relaunch-20s.png`
- `artifacts/kryvio-wow-part-05/samsung/today-before-after-stable.png`

Der kontrollierte Cold-Start-Lauf zeigte Loading nach vier Sekunden und Today nach neun Sekunden. Diese Beobachtung ist kein allgemeiner Performance-Benchmark, begrenzt aber die aktuelle Performance-Bewertung.

### Gefundene Fehler und Reparaturen

1. Recovery verwendete nach Native Sync den neuesten hochgeladenen historischen Record-Tag statt zwingend den aktuellen lokalen Tag. Dadurch konnten Readiness-Spanne und null aktuelle Evidence nebeneinander erscheinen. `currentHealthSyncDayKey` erzwingt nun den aktuellen lokalen Tag; eine leere Refresh-Recommendation wird verworfen und faellt sicher auf Bootstrap zurueck.
2. Nach echtem Skip oeffnete das Briefing beim Cold Restart erneut, weil ein lediglich neu erzeugter Weekly-Review-Zeitstempel als signifikante neue Vorbereitung galt. `PreparedActivityViewModel.reopensBriefing` begrenzt das Reopen auf echte Recommendation-/Plan-Aenderungen; Weekly Review bleibt sichtbar, oeffnet das Briefing aber nicht erneut.

### Finale Regression und Artefakt

| Kommando | Ergebnis |
| --- | --- |
| fokussierte Current-Day-/Briefing-Tests | 3 Dateien, 25 Tests gruen |
| `npm.cmd test` | 83/83 Testdateien, 359/359 Tests gruen |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48 Seiten; nur bekannter Hook-Dependency-Hinweis |
| `npm.cmd run build --workspace mobile` | Exit 0; 331 Module; groesster Product-UI-Chunk 375.63 kB |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets; sieben Android-Plugins; bekannte iOS-SPM-Warnung |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0 |

Finale APK:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 55.424.660 Bytes
- SHA-256: `75E427127909DAE156FF5AEEB063154A2CF76C9CF982295C6BB0E34ED0812210`

### Finale Samsung-Nachpruefung 2026-07-21

Die Reparatur-APK wurde nach erneuter USB-Verbindung installiert und gegen Stable Production geprueft. Danach wurde ein im Evidence Sheet sichtbarer Rohquellenname (`meal_log`) zusammen mit `health_connect` und `manual` zentral nach DE/EN/TR lokalisiert, erneut gebaut und installiert.

| Nachweis | Ergebnis |
| --- | --- |
| finale Installation | `adb install -r` -> `Success`; Version 45.1 / Code 46; `lastUpdateTime=2026-07-21 11:46:15` |
| finaler APK-Hash | 55.424.660 Bytes; SHA-256 `3645B301084206AD545EE4015EC735528F3EFEEDF77EC597BAD0CBB1BF0CC85C` |
| Cold Start | `LaunchState COLD`; `TotalTime 352 ms`; authentifiziertes Today nach realem Bootstrap |
| Briefing Repeat | echter Skip, Force Stop, Cold Relaunch, 25 Sekunden warten: Briefing oeffnet nicht erneut |
| explizites Briefing | ueber sichtbare Briefing-Aktion geoeffnet; weiterhin erreichbar |
| Recovery | aktuelle Decision und Readiness 72-94; Datenbasis verwendet ein Signal statt der alten Null-Evidence-Kombination |
| Evidence | `Meal log` statt `meal_log`; Available 6, Used 1, Permission Attention 0; Missing HRV sichtbar |
| Android Back | Hardware Back schliesst zuerst das Evidence Sheet und stellt Recovery wieder her |
| Source Copy | Today zeigt `Health Connect` und `Manual entry` statt technischer Roh-IDs |
| Schriftfaktor 1.3 | Today auf 360 CSS px ohne horizontalen Overflow (`scrollWidth=clientWidth=360`); Systemwert danach auf 1.0 zurueckgesetzt |

Neue Screenshots:

- `artifacts/kryvio-wow-part-05/samsung/29-final-apk-cold-12s.png`
- `artifacts/kryvio-wow-part-05/samsung/30-final-apk-no-repeat-27s.png`
- `artifacts/kryvio-wow-part-05/samsung/33-final-explicit-briefing-cdp.png`
- `artifacts/kryvio-wow-part-05/samsung/34-final-skip-relaunch-25s.png`
- `artifacts/kryvio-wow-part-05/samsung/36-final-recovery-top.png`
- `artifacts/kryvio-wow-part-05/samsung/38-final-evidence-back.png`
- `artifacts/kryvio-wow-part-05/samsung/40-final-localized-sources-today.png`
- `artifacts/kryvio-wow-part-05/samsung/41-final-evidence-localized-source.png`
- `artifacts/kryvio-wow-part-05/samsung/42-final-today-font-scale-1-3.png`

Finale Regression nach Quellenlokalisierung: 83 Testdateien und 360 Tests gruen; TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build gruen. Der bekannte React-Hook-Hinweis in `FitCoreProvider` und die iOS-SPM-Warnung des Barcode-Plugins bleiben unveraendert.

Evidenzgrenze: Notification-Einstieg, TalkBack, Schriftfaktor 1.5 sowie kontrollierte Offline-, no-Health- und gezielt erzeugte stale-/Live-Replan-Zustaende bleiben offen. Reale Missing-HRV- und stale-Signal-Darstellung sind sichtbar, ersetzen aber keine vollstaendige kontrollierte Zustandsmatrix. Teil 6 wurde nicht begonnen.

## Readiness Meter Pass 2026-07-21

### Automatisierte Evidenz

| Kommando | Ergebnis |
| --- | --- |
| `npm.cmd test` | Exit 0; 84/84 Testdateien, 372/372 Tests |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48 Seiten; nur bekannter Hook-Dependency-Hinweis in `FitCoreProvider` |
| `npm.cmd run build --workspace mobile` | Exit 0; 333 Module; Product-UI-Chunk 383,01 kB |
| `npx.cmd cap sync android` in `mobile` | Exit 0; 107 Assets; sieben Android-Plugins |
| `mobile/android/gradlew.bat assembleDebug` mit Android-Studio-JBR | Exit 0; 309 Tasks; nur bekannte Gradle-Warnungen |

Neu automatisiert belegt:

- eine Range erzeugt keinen Mittelpunkt-Score;
- Analytics erzeugt fuer Range-only keinen Readiness-Trendpunkt;
- Score und Range koennen gemeinsam ohne Bedeutungsvermischung angezeigt werden;
- Trend entsteht nur aus zwei realen Scores;
- unavailable, Missing HRV, stale sowie low/medium/high confidence degradieren ehrlich;
- EN, DE und TR verwenden denselben View-Model-Vertrag;
- Today, Recovery, Briefing und Evidence binden denselben Meter ein.

### Android-Artefakt

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 55.424.660 Bytes
- SHA-256: `942D9F17C3616DE24BAD0C52064747B23BC1B91C8FC8AFA0A0A46C853F935B86`
- Build-Zeitpunkt: 2026-07-21 11:19:25 +02:00

### Evidenzgrenze

Das Samsung war nach dem Build nicht mehr verbunden. Die neue Readiness-APK wurde deshalb nicht installiert und der neue Meter wurde nicht physisch aufgenommen. Die frueheren Teil-5-Samsung-Screenshots bleiben historische Before-/Foundation-Evidenz, sind aber kein After-Nachweis fuer den neuen Meter. Installation, Same-Viewport-Vergleich, TalkBack, Reduced Motion und Schriftfaktor 1.3/1.5 bleiben offen.

## Legal, Privacy, Support & App Protection Pass 2026-07-21

### Automatisierte Evidenz

| Kommando | Ergebnis |
| --- | --- |
| fokussierte Legal-/Privacy-Tests | Exit 0; 8 Testdateien, 23/23 Tests |
| `npm.cmd test` | Exit 0; 92/92 Testdateien, 397/397 Tests; Vitest 6,31 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 nach reinem Testvariablen-Rename; keine verbleibenden ESLint-Fehler |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48 Seiten; kein Hook-Dependency-Hinweis mehr |
| `npm.cmd run build --workspace mobile` | Exit 0; 338 Module; groesster JS-Chunk `kryvio-product-ui` 416,89 kB und damit unter 500 kB |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets; sieben Android-Plugins; bekannte iOS-SPM-Warnung fuer Barcode-Plugin |
| `mobile/android/gradlew.bat assembleDebug` mit Android-Studio-JBR | Exit 0; 309 Tasks, 28 ausgefuehrt; bekannte `flatDir`-/Gradle-9-Deprecation-Warnungen |
| `npm.cmd audit --omit=dev` | Exit 0; 0 bekannte Production-Schwachstellen |

Neu automatisiert belegt:

- Public/Paid Release kann bei fehlenden Betreiberangaben nicht als legal-ready markiert werden;
- Legal Gate und drei versionierte Audit-Dokumente werden atomar in derselben service-only Datenbanktransaktion geschrieben;
- Legal Acceptances verwenden Version, Locale, Quelle, Zeitpunkt und Hash;
- Analytics verwirft nicht erlaubte und potentiell sensible Properties;
- Analytics-Zeitraeume werden serverseitig aus dem Entitlement abgeleitet;
- der Privacy Export umfasst die erweiterten nutzerbezogenen Tabellen und redigiert Secrets;
- Account-Loeschung verlangt eine frische Authentifizierung und bereinigt private Feedback-Artefakte sowie serverseitige Identity-Daten;
- Web und Android konsumieren dieselbe versionierte Legal-Copy.
- der zentrale Web-Session-Bootstrap verwendet stabile Callbacks und erzeugt keine Hook-Dependency-Warnung mehr.

### Android-Artefakt

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 55.424.660 Bytes / 52,86 MiB
- SHA-256: `780428BE8F6E9AD1E27EA303AC98150DFEFE0016A8198C2C9796C03681A980D9`
- Build-Zeitpunkt: 2026-07-21 12:24:03 +02:00

### Evidenzgrenze

Zu diesem historischen Stand wurde die neue Migration noch nicht remote
angewendet; der aktuelle Preview-Post-Apply-Nachweis steht am Dateiende. Es
erfolgte keine Production-Promotion und kein Google-Play-Formular wurde
eingereicht. Reauth-Delete, vollstaendige Export-Isolation und physische
Offline-Legalansicht bleiben weiterhin offen. Die Texte bleiben ausdruecklich
Drafts bis Betreiberangaben, Rechtsgrundlagen, Aufbewahrungsfristen,
Processor-Vertraege und fachliche Legal-Pruefung abgeschlossen sind.

## Premium UI/UX Refinement 2026-07-21

| Kommando | Ergebnis |
| --- | --- |
| `npm.cmd test` | Exit 0; 93/93 Testdateien, 405/405 Tests; finale Regression 4,01 s |
| `npm.cmd run typecheck` | Exit 0 nach dem finalen Demo-Copy-Pass |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48 Seiten; `/demo` 8,92 kB, 375 kB First Load JS |
| `npm.cmd run build --workspace mobile` | Exit 0; 338 Module; groesster Chunk 416,88 kB / 145,68 kB gzip |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets; bekannte iOS-SPM-Warnung des Barcode-Plugins |
| `mobile/android/gradlew.bat :app:assembleDebug --console=plain` | Exit 0; 210 Tasks, 22 ausgefuehrt; bekannte `flatDir`-/Gradle-9-Warnungen |
| `git diff --check` | Exit 0; nur Windows-LF/CRLF-Hinweise |

Neue Regression `packages/product-ui/src/premium-refinement.test.ts` belegt:

- Nutrition-Header ohne leeren Kalorienring;
- konkrete Today-/Nutrition-/Training-Copy;
- ein Hauptchart mit progressiv offengelegten Analytics-Metriken;
- direkte Coach-Prompts und keine als abgeschlossen dargestellten Null-Minuten-Sessions;
- Supplements mit Skeleton, Error und Retry;
- Account-Capabilities hinter Disclosure;
- ungeframte Today-/Recovery-Hierarchie;
- lokalisierte DE/EN/TR-Demo ohne harte englische Fokus-, Status- oder Quellenlabels.

Android-Artefakt dieses Passes:

- 54.447.795 Bytes;
- SHA-256 `A6DB89CAA958D14DAF7AF17C183EBEB4B0A5AF6EA39C1085BDD8100AC9E14C4C`;
- gebaut am 2026-07-21 18:07:19 +02:00;
- noch nicht installiert, weil `adb devices -l` kein Geraet meldet.

Die App-Runtime auf dem Samsung, authentifizierte aktuelle Screens und echte Food-/Health-/Workout-/Coach-Golden-Paths bleiben offen. Es erfolgte kein Deployment.

## Free, Pro & Ultra Subscription Architecture 2026-07-21

### Finale automatisierte Evidenz

| Kommando | Ergebnis |
| --- | --- |
| `npm.cmd test` | Exit 0; 98/98 Testdateien, 435/435 Tests; Vitest 4,05 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0; keine ESLint-Fehler |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48/48 Seiten; First Load JS weiterhin bis 583 kB |
| `vercel.cmd env run -- ... npm.cmd run sync --workspace mobile` | Exit 0; nur bestehende Development-Public-Variablen injiziert; 107 Assets; sieben Android-Plugins |
| Mobile Vite Build | Exit 0; 339 Module; groesster JS-Chunk 424,39 kB / 147,99 kB gzip |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; 309 Tasks; bekannte `flatDir`-/Gradle-9-Warnungen |
| `adb install -r app-debug.apk` | Exit 0; `Success`; Samsung SM-S931B |
| Kryvio Runtime Log | kein FATAL, AndroidRuntime, Uncaught, TypeError oder ReferenceError im kontrollierten QA-Fenster |

Automatisiert belegt:

- Free besitzt drei Food Scans pro lokalem Day Key; Account und Environment sind getrennt.
- Kameraabbruch, ungueltige Payload und Fehler vor der billable boundary verbrauchen keine Nutzung.
- dieselbe Request-ID wird pro Environment hoechstens einmal verbraucht.
- Pro Analytics ist auf 30 Tage und Ultra Analytics auf 90 Tage begrenzt; Free Analytics ist gesperrt.
- Ultra Food Scan verwendet `fair_use_unlimited`; normale persoenliche Nutzung besitzt keine versteckte Tages- oder Monatsquote.
- Client-Planstrings und lokale Preferences koennen kein Entitlement freischalten.
- Pending, expired, on-hold und unbekannte Subscription-Zustaende schalten nicht voreilig Premium frei.
- Downgrade loescht keine Mahlzeiten, Workouts, Gewichtsdaten oder Check-ins; Export und Account-Loeschung bleiben erreichbar.
- DE-/EN-/TR-Copy, Fair-Use-Offenlegung und contextual gates verwenden denselben Capability-Vertrag.

### Finale Android-Evidenz

- APK: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.590.772 Bytes
- SHA-256: `A9D30FC2643F6F4AB16C0A34023360FE1C08D310DDCAF83491808D9A9FE041FE`
- Paket: `com.kryvio.app`, Version 45.1 / Code 46
- bestehende authentifizierte Session und App-Daten blieben bei `install -r` erhalten

Physisch geprueft:

- Today startet mit echter Product Truth und vorhandenen Nutzerdaten.
- Account zeigt den serverseitigen Ultra-Beta-Zugang.
- Membership zeigt `fair_use_unlimited`, 90-Tage-Analytics, datenbewussten Coach und den sichtbaren Restore-Einstieg.
- Pro wird mit 60 Food Scans/Monat, 30-Tage-Analytics und Coach-Preview dargestellt.
- Fair Use ist direkt erreichbar und nennt ausdruecklich, dass keine normale versteckte Tages-/Monatsquote existiert.
- der lokalisierte Detailtitel lautet `Fair Use Policy`; Android Back kehrt zur Membership-Seite zurueck.
- Recovery Analytics zeigt die erlaubten 7-, 30- und 90-Tage-Bereiche; fehlende HRV bleibt fehlend und wird nicht durch einen Fake-Wert ersetzt.

Screenshots:

- `artifacts/kryvio-subscription-2026-07-21/samsung/13-current-launch.png`
- `artifacts/kryvio-subscription-2026-07-21/samsung/14-membership-final.png`
- `artifacts/kryvio-subscription-2026-07-21/samsung/15-fair-use-title-fixed.png`
- `artifacts/kryvio-subscription-2026-07-21/samsung/16-membership-return.png`
- `artifacts/kryvio-subscription-2026-07-21/samsung/09-coach.png`
- `artifacts/kryvio-subscription-2026-07-21/samsung/12-recovery-ranges.png`

Nicht als bestanden behauptet: reale Google-Play-Kaeufe, Restore-Ausfuehrung, Pending, Grace Period, Refund, RTDN, Preview-Migration und Zwei-Account-Quota/RLS. Restore wurde sichtbar geprueft, aber auf dem privaten Beta-Zugang bewusst nicht ausgefuehrt.

## Today Secondary Information Cleanup 2026-07-21

| Gate | Ergebnis |
| --- | --- |
| fokussierte Daily-Experience-Regression | Exit 0; 4 Testdateien, 45/45 Tests |
| fokussierte finale Readiness-/Integration-Regression | Exit 0; 3 Testdateien, 30/30 Tests |
| `npm.cmd test` | Exit 0; 98/98 Testdateien, 441/441 Tests; Vitest 4,22 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48/48 Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; 339 Module |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets; Android, iOS und Web synchronisiert; bekannte iOS-SPM-Warnung fuer Barcode-Plugin |
| `mobile/android/gradlew.bat :app:assembleDebug` | Exit 0; bekannte `flatDir`- und Gradle-9-Deprecation-Warnungen |
| `adb install -r app-debug.apk` | Exit 0; `Success`; Samsung SM-S931B |
| Android Runtime | Prozess aktiv; 0 Treffer fuer FATAL, AndroidRuntime, Uncaught, TypeError, ReferenceError oder ANR |

Finales APK:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.592.023 Bytes / 52,06 MiB
- SHA-256: `7691BFD904ED5B76AE4270625DE47E3614E7D4DE10F375D60B54A142F5C481F5`
- Build-Zeitpunkt: 2026-07-21 23:23:11 +02:00

Physisch bestanden:

- App-Start mit bestehender authentifizierter Session;
- eine Today-Primary-Action, kompakte Readiness und Tagesplan;
- echte Prepared Activity und kein erfundener Placeholder;
- geschlossenes und geoeffnetes Signals-Disclosure;
- real vorhandene current/missing/stale Zustaende ohne Null-Fakes;
- Evidence Sheet und Android-Back-Prioritaet;
- unavailable Readiness nach Reparatur ohne Textueberlagerung.

Nicht als bestanden behauptet: TalkBack, kontrollierter physischer Offline-State, neue physische Reduced-Motion-Abnahme und Production-Promotion.

## Morning Briefing Satisfying Reveal 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| Briefing-Fokustests | Exit 0; 3 Testdateien, 40/40 Tests |
| `npm.cmd test` | Exit 0; 98/98 Testdateien, 445/445 Tests; Vitest 5,41 s |
| `npm.cmd run typecheck` | Exit 0 nach Entfernen eines veralteten generierten `.next`-Typverweises der bereits geloeschten QA-Route |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48 Seiten; keine QA-Route im finalen Build |
| `npm.cmd run build --workspace mobile` | Exit 0; 339 Module; Product-UI-JS 433,00 kB / 149,91 kB gzip |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android, iOS und Web synchronisiert; sieben Android-Plugins; bekannte iOS-SPM-Warnung des Barcode-Plugins |
| `mobile/android/gradlew.bat assembleDebug --console=plain --warning-mode=none` | Exit 0; `BUILD SUCCESSFUL in 3s`; 309 Tasks; bekannte `flatDir`-Warnung |

Automatisiert belegt:

- `full`, `compact` und `update` werden aus Day-Key, Receipt und echter Prepared Activity bestimmt;
- gleiche Day-/Recommendation-Version spielt die volle Sequenz nicht erneut ab;
- nur vorhandene Preparation Steps werden gerendert, ohne Placeholder;
- partial/stale Health wird als Attention und nicht als erfolgreicher Check dargestellt;
- genau eine finale Live Region statt wiederholter Step-Ankuendigungen;
- Web und Mobile bestimmen den Modus vor dem unveraenderten Receipt-Write;
- Android Back schliesst das Fullscreen-Briefing ueber den bestehenden Overlay-Vertrag;
- Reduced Motion entfernt die Sequenz und behaelt den gesamten Inhalt.

Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.448.686 Bytes
- SHA-256: `141A3388891E1DD09EC700C717FFCD767B590E0BA3C00908201D29A40B6DED09`
- Build-Zeitpunkt: 2026-07-22 10:54:06 +02:00

Nicht als bestanden behauptet: Installation und Runtime dieses Builds, physische Normal-Motion-Sequenz, TalkBack, Hardware-Back, Notification-Einstieg und kontrollierter Offline-State. Das Samsung ist laut Nutzer fuer diesen Pass nicht angeschlossen. Es erfolgte kein Deployment und keine Production-Promotion.

## Coach Trust, Readiness und Quick Actions 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| Coach-Fokustests | Exit 0; 4 Testdateien, 39/39 Tests |
| `npm.cmd test` | Exit 0; 100/100 Testdateien, 456/456 Tests; Vitest 4,34 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0; keine ESLint-Fehler |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48 Seiten; Coach Route `/ai` 9,26 kB, First Load JS 567 kB |
| `npm.cmd run build --workspace mobile` | Exit 0; 344 Module; Product-UI-JS 436,45 kB / 150,69 kB gzip |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets; sieben Android-Plugins; bekannte iOS-SPM-Warnung des Barcode-Plugins |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0 mit Android-Studio-JBR und lokalem Android SDK; `BUILD SUCCESSFUL in 3s`; 309 Tasks |

Automatisiert belegt:

- Coach, Today und Recovery nutzen den gleichen Daily-Intelligence-Builder aus Product Truth;
- Decision und Evidence besitzen dieselbe Recommendation ID und Version;
- Readiness und Confidence werden als dieselben canonical Objekte uebernommen;
- Range-only erzeugt keinen Score;
- Missing HRV und stale Daten bleiben sichtbar;
- es existiert keine zweite sichtbare Coach-Confidence;
- Quick Questions senden direkt und Doppeltaps werden synchron blockiert;
- der Tageskontext bleibt waehrend echter Verarbeitung sichtbar;
- Offline, Error und Retry sind differenziert;
- Android Back schliesst Coach-eigene Picker und Fullscreen-Reviews zuerst.

Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.467.653 Bytes
- SHA-256: `B1F81817F1D91D122750E9666BCC641736D8CA748CB4D5BAB49AD637C0A5092F`
- Build-Zeitpunkt: 2026-07-22 11:34:19 +02:00

Nicht als bestanden behauptet: Installation, Samsung-Screenshot, echte
strukturierte Providerantwort auf diesem Build, Font Scale 1.3/1.5, Reduced
Motion und Hardware Back. Das Samsung ist laut Nutzer nicht angeschlossen.
Authentifizierte Chrome-Screenshots sind ebenfalls offen, weil die
ChatGPT-Chrome-Erweiterung in dieser Sitzung nicht erreichbar war.

## Membership Hierarchy Pass 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| Membership-Fokustests | Exit 0; 4 Testdateien, 24/24 Tests |
| `npm.cmd test` | Exit 0; 101/101 Testdateien, 464/464 Tests; Vitest 4,41 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next 15.5.19; Production-Compile erfolgreich |
| `npm.cmd run build --workspace mobile` | Exit 0; 346 Module; Product-UI-JS 448,16 kB / 154,01 kB gzip |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets; Android, iOS und Web synchronisiert; bekannte iOS-SPM-Warnung fuer Barcode-Plugin |
| `mobile/android/gradlew.bat :app:assembleDebug` | Exit 0; `BUILD SUCCESSFUL in 2s`; bekannte `flatDir`- und Gradle-9-Warnungen |

Vertragstests belegen:

- aktuellen Plan und Capabilities primaer aus Product Truth auf Web und Android;
- Pending, Grace Period, Expired und Store Error als gemeinsame Praesentation;
- Activity nur bei Ultra, erlaubter Capability und nicht leerem canonical Eventset;
- taskbasierten Vergleich, Fair-Use-Link, sichtbares Manage/Restore sowie DE/EN/TR;
- ausschließlich Providerpreise und keine hartcodierten Membership-Preise;
- responsive Membership-Layouts ohne Ellipsis oder undefinierte Spacing Tokens.

Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.644.677 Bytes
- SHA-256: `CC0B8681530CE8FE64E3C02357331B7564B4F7BFA335E09CFB5099B227991159`
- Build-Zeitpunkt: 2026-07-22 12:19:17 +02:00

Nicht als bestanden behauptet: Installation dieses Builds, physisches Android
Back, Schriftfaktor 1.3/1.5, Free-/Pro-/Ultra-Screenshots und eine echte Ultra
Activity. ADB zeigte kein Geraet; Chrome war nach dem erlaubten Extension-Retry
nicht steuerbar.

## Account und Profile System Refinement 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| Account-/Profile-Fokustests | Exit 0; 2 Testdateien, 8/8 Tests |
| `npm.cmd test` | Exit 0; 103/103 Testdateien, 472/472 Tests |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48 Seiten; `/profile` und `/settings` erfolgreich erzeugt |
| `npm.cmd run build --workspace mobile` | Exit 0; Vite; 348 Module |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android, iOS und Web synchronisiert; bekannte iOS-SPM-Warnung des Barcode-Plugins |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0 mit Android-Studio-JBR und lokalem Android SDK; `BUILD SUCCESSFUL in 3s`; 309 Tasks |

Automatisiert belegt:

- Mobile Account liest den aktuellen Plan aus `BootstrapPayloadV8.truth` und nutzt den bisherigen Entitlement-Snapshot nur als Legacy-Fallback;
- Weight Summary formatiert Werte nach Locale und zeigt aus einem einzelnen Messpunkt keinen Wochenvergleich;
- ein Wochenvergleich entsteht nur aus mindestens zwei realen Messungen im aktuellen Sieben-Tage-Fenster;
- bekannte Zieltypen werden lokalisiert, nutzergenerierte Zieltexte bleiben unveraendert;
- Export und Account-Loeschung bleiben sichtbar und sind nicht an Plan-Capabilities gebunden;
- Account Rows besitzen mindestens 60 px Hoehe und erhalten damit ein Touchziel oberhalb von 48 dp;
- der bestehende Android-Back-Vertrag fuer Account-Detailrouten bleibt erhalten.

Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.467.834 Bytes
- SHA-256: `766BF4259453363752ED49CEE5EBF750F1870E579DDE2C8B954DCD860300965E`
- Build-Zeitpunkt: 2026-07-22 12:43:35 +02:00

Nicht als bestanden behauptet: Installation dieses Builds, physische Account-/Profile-Screenshots, Android Back im aktuellen Build, TalkBack, Font Scale 1.3/1.5 und kontrolliertes Offline. ADB zeigte kein Geraet. Chrome war geschlossen; zusaetzlich fehlte die gueltige Native-Host-Registrierung fuer die vorhandene ChatGPT-Chrome-Erweiterung. Es wurde keine alternative Browser-Automation und kein Deployment verwendet.

## Devices, Health Signal Trust und Sync Status 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| Devices-Fokustests | Exit 0; 3 Testdateien, 25/25 Tests |
| `npm.cmd test` | Exit 0; 106/106 Testdateien, 497/497 Tests; Vitest 4.61 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0; keine ESLint-Fehler |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48 Seiten; `/connect` erfolgreich erzeugt |
| `npm.cmd run build --workspace mobile` | Exit 0; Vite 8.1.2; 350 Module |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets; Android, iOS und Web synchronisiert; bekannte iOS-SPM-Warnung fuer Barcode-Plugin |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; `BUILD SUCCESSFUL in 2s`; bekannte `flatDir`- und Gradle-9-Warnungen |
| `adb devices -l` | Kein verbundenes Geraet; keine Installation und keine Samsung-Aufnahme behauptet |

Automatisiert belegt:

- `10/10 allowed` bleibt eine Permission-Aussage und wird nicht als Data Coverage verwendet;
- all permissions plus missing data ergibt `partial`, nicht einen globalen current-Erfolg;
- current, stale, missing, permission required, partial success, read failure und offline bleiben unterscheidbar;
- null wird nie zu `0`, stale bleibt pro Signal sichtbar und konkrete Repair Actions stammen aus dem bestehenden Signalvertrag;
- nur canonical Recommendation-Evidence markiert ein Signal als fuer die aktuelle Entscheidung verwendet;
- bekannte Source IDs werden DE/EN/TR lokalisiert, unbekannte technische IDs verborgen;
- Status-Live-Region, Screenreader-Summary, per-signal Labels, responsive Reflow und mindestens 48-dp-Aktionen sind als Presentation Contract getestet.

Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.607.082 Bytes
- SHA-256: `FBDEF913F1995EFB131E082F079F893065A4A8D8FE3CF94335D3687306319518`
- Build-Zeitpunkt: 2026-07-22 13:28:44 +02:00

Nicht als bestanden behauptet: physische current-/partial-/stale-Screenshots, Installation dieses Builds, TalkBack, Font Scale 1.3/1.5 und Android Back. Ohne verbundenes Samsung wurden keine Health-Daten oder Sync-Zustaende simuliert. Es erfolgte kein Deployment.

## Final Visible Localization und Number Formatting Sweep 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| i18n-/Formatter-Fokustests | Exit 0; 4 Testdateien, 17/17 Tests |
| `npm.cmd test` | Exit 0; 109/109 Testdateien, 511/511 Tests; Vitest 8.93 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48 Seiten erfolgreich erzeugt |
| `npm.cmd run build --workspace mobile` | Exit 0; Vite 8.1.2; 352 Module; 107 Product Assets synchronisiert |
| `npm.cmd exec cap sync android --workspace mobile` | Exit 0; Android-Webassets und 7 Capacitor-Plugins synchronisiert |
| `mobile/android/gradlew.bat assembleDebug -q` | Exit 0 mit Android-Studio-JBR und lokalem Android SDK |
| Android APK | Vorhanden und installiert; `adb install -r` Exit 0 |
| Android Start | `adb shell am start -W -n com.kryvio.app/.MainActivity`; Exit 0; Cold Start `TotalTime: 775 ms` |
| Samsung Screenshot | `docs/kryvio-wow/evidence/i18n-final-2026-07-22/samsung-current-locale.png` |

Fokussiert belegt:

- bekannte Auth-/Onboarding-/Profile-Systemcopy ist nicht mehr direkt in den geprueften Screen-Dateien hartcodiert;
- neue sichtbare Systemcopy besitzt EN-/DE-/TR-Werte mit Englisch als Fallback;
- deutsche Gewichtsformatierung nutzt Komma und geschuetzten Abstand;
- Grammwerte vermeiden unnoetige Praezision;
- Membership-/Prepared-Activity-Zeiten verwenden den zentralen Locale-Formatter;
- Mobile Health Summary formatiert Health-Werte ueber `formatMetric`.

Nicht als vollstaendig physisch bestanden behauptet:

- Drei separate Samsung-Screenshots fuer EN, DE und TR wurden nicht erzeugt. Der physische Screenshot belegt die aktuell aktive tuerkische Runtime-Locale; EN/DE/TR-Abdeckung wurde automatisiert getestet.
- Runtime-Locale-Wechsel ueber Logout/Login, OAuth Callback und dedizierte QA-Profile bleibt ein visueller QA-Task.
- `mobile/src/secondary.tsx` enthaelt weiterhin einen bestehenden lokalen Copy-Block fuer Mobile-Secondary-Flows. Der Block wurde nicht in diesem engen Sweep extrahiert, weil er keine direkte JSX-Sprachverzweigung der bearbeiteten Screens ist.

## Today Root Geometry und Safe Area 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| Today-Geometrie-Fokustests | Exit 0; 4 Testdateien, 33/33 Tests |
| `npm.cmd test` | Exit 0; 110/110 Testdateien, 517/517 Tests; Vitest 4,71 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0; keine ESLint-Fehler |
| `npm.cmd run build` | Exit 0; Next 15.5.19; Production-Compile erfolgreich |
| `npm.cmd run build --workspace mobile` | Exit 0; Vite 8.1.2; 352 Module |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets; Android, iOS und Web synchronisiert; bekannte iOS-SPM-Warnung fuer Barcode-Plugin |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; `BUILD SUCCESSFUL in 3s`; 309 Tasks; bekannte `flatDir`- und Gradle-9-Warnungen |
| `adb install -r app-debug.apk` | Exit 0; `Success` |
| Android-Kaltstart | Exit 0; `TotalTime: 360 ms`, `WaitTime: 361 ms` |

### Programmatische Geometrie

| Zustand | Viewport | Root links | CTA | Scrollbreite | Ergebnis |
| --- | ---: | ---: | ---: | ---: | --- |
| Vorher, TR | 360 | kein Root-Container; Greeting x=0 | x=0 bis 360 | 360 | Fehler nach aktuellem Vertrag |
| Nachher, TR | 360 | 17,28 px | 17,28 bis 342,72 | 360 | bestanden |
| Nachher, TR | 390 | 18,72 px | 18,72 bis 371,28 | 390 | bestanden |
| Nachher, TR | 412 | 19,78 px | 19,78 bis 392,23 | 412 | bestanden |
| Font Scale 1.3, TR | 360 | 17,28 px | innerhalb Root | 360 | bestanden |
| Font Scale 1.5, TR | 360 | 17,28 px | innerhalb Root | 360 | bestanden |
| EN, Cold Start | 360 | 17,28 px | innerhalb Root | 360 | bestanden |
| DE, Cold Start | 360 | 17,28 px | innerhalb Root | 360 | bestanden |

Das historische Feld `pass: true` in `before-geometry.json` stammt aus der alten Messlogik, die noch keinen `RootContent` voraussetzte. Die Rohwerte `rootPaddingLeft: null` und x=0 fuer Greeting, Hero, CTA und Plan belegen den Fehler nach dem aktuellen Vertrag.

Compact Reopen wurde auf dem echten Account geoeffnet und per Skip beendet. Danach waren `kui-briefing-transition-active=false`, der Screen-Transform `none` und die Scrollbreite 360. Reduced Motion wurde in einer einzigen aktiven WebView-CDP-Session emuliert; Entry, Decision, Readiness und Actions hatten jeweils `transform: none`, volle Opazitaet und keine horizontalen Overflows. Full und Update wurden nicht durch Manipulation von Receipt oder Prepared Activity erzwungen.

Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.613.550 Bytes
- SHA-256: `A7AA6E62FF192CA1FF8A0614C30EEE440224B57C0AC05175C781D20835F148D3`
- Modell: Samsung SM-S931B
- Runtime: Font Scale nach QA wieder 1.0; Ausgangs-Locale TR wiederhergestellt
- Log-Audit: keine Treffer fuer FATAL, AndroidRuntime, Uncaught, TypeError, ReferenceError oder ANR

Evidenz liegt unter `docs/kryvio-wow/evidence/today-geometry-2026-07-22/`. Es erfolgte keine Production-Promotion.

## System Starter Plan Localization 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| Fokustests | Exit 0; 5 Testdateien, 40/40 Tests |
| `npm.cmd test` | Exit 0; 113/113 Testdateien, 534/534 Tests; Vitest 4,08 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0; keine ESLint-Fehler |
| `npm.cmd run build` | Next 15.5.19; Compile, Typecheck, 48 statische Seiten und aktuelle `.next/BUILD_ID` erfolgreich |
| `npm.cmd run build --workspace mobile` | Exit 0; Vite 8.1.2; 352 Module; 107 Assets |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android, iOS und Web synchronisiert; bekannte iOS-SPM-Warnung fuer Barcode-Plugin |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; `BUILD SUCCESSFUL in 3s`; 309 Tasks |
| `adb install -r app-debug.apk` | Exit 0; `Success` |
| Android-Kaltstart | Exit 0; finaler Start `TotalTime: 519 ms`, `WaitTime: 521 ms` |

Automatisiert belegt sind DE-/EN-/TR-Systemnamen, unveraenderte Nutzerplaene, sichere Legacy-Erkennung, Fallbacks, unveraenderte Historie, Today-/Training-Konsistenz, identischer Screenreader-Name und der Schutz vor Persistieren einer reinen Anzeigeuebersetzung.

Finales Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.614.121 Bytes
- SHA-256: `9F1501C4B4FC73D2643EC3A17658EFB1A550CA9B4369FA623CBF08365DC5B1C4`
- Geraet: Samsung SM-S931B (`RFCY30S2LDW`)

Physisch bestanden: DE, EN und TR auf Today und Training; TR nach App-Neustart; TR Plan-Detail read-only; Android-Back zum Schliessen des Editors. Nicht als physisch bestanden behauptet: Workout-Session, da das Starten auf dem persoenlichen Konto produktive Workout-Daten erzeugt haette. Es erfolgte keine Production-Migration und keine Production-Promotion.

## Offline-, Timeout- und Cold-Error-Kompositionspass 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| State-Fokustests | Exit 0; 3 Testdateien, 20/20 Tests; 710 ms |
| `npm.cmd test` | Exit 0; 115/115 Testdateien, 553/553 Tests; Vitest 7,25 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; Compile erfolgreich in 24,9 s |
| `npm.cmd run build --workspace mobile` | Exit 0; 354 Module; Vite 1,00 s |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android/iOS/Web Sync abgeschlossen; Capacitor 0,673 s |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; `BUILD SUCCESSFUL in 5s`; 309 Tasks |
| `git diff --check -- <betroffene Dateien>` | Exit 0; nur vorhandene LF/CRLF-Hinweise |

Automatisierte Vertrage belegen:

- Offline, Timeout, Datenfehler und Auth-Fehler bleiben getrennte State-Klassen.
- Eine gueltige Session wird bei Daten- oder Netzwerkfehler nicht abgemeldet.
- Cached Today/Recovery bleibt sichtbar und erhaelt eine lokalisierte Freshness-Zeile.
- Retry ist single-flight; Busy-State verhindert Doppeltaps.
- `Aktualisiert` erscheint ausschliesslich nach erfolgreichem Refresh.
- Primary Action besitzt 48 beziehungsweise im Cold State 56 CSS px Hoehe.
- DE, EN und TR, geringe Hoehe, Schriftfaktor 1.5 und Reduced Motion rendern ohne horizontalen Overflow.

Finales Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.494.900 Bytes
- SHA-256: `0DCC1B5065FD652891DB107C0CF3A3908B52B2A131B72D7C8BA9053E77E85BB7`
- Physische Installation: offen; das Telefon ist laut Nutzer derzeit nicht angeschlossen

## Morning Briefing Physical Motion QA Attempt 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| Briefing-Fokustests | Exit 0; 6 Testdateien, 55/55 Tests; 1,14 s |
| `npm.cmd test` | Exit 0; 115/115 Testdateien, 553/553 Tests; Vitest 6,74 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; Compile erfolgreich in 21,8 s |
| `npm.cmd run build --workspace mobile` | Exit 0; 354 Module; Vite 1,24 s |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android/iOS/Web Sync abgeschlossen; Capacitor 0,749 s |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; `BUILD SUCCESSFUL in 5s`; 309 Tasks |
| `adb devices -l` | Kein Device-Eintrag; physische QA blockiert |

Build-Identitaet:

- Branch: `main`
- HEAD: `cb9c3d5e99489476cc07a00260143fe62ddebb0a`
- Workspace: 149 vorhandene geaenderte/unversionierte Eintraege; kein Commit erzeugt
- Application ID: `com.kryvio.app`
- Version Name / Code: 45.1 / 46
- APK: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Artefaktzeitpunkt: 2026-07-22 20:13:35 +02:00; finaler Gradle-Gate danach erneut erfolgreich und up-to-date
- Groesse: 54.494.900 Bytes
- SHA-256: `0DCC1B5065FD652891DB107C0CF3A3908B52B2A131B72D7C8BA9053E77E85BB7`

Nicht verfuegbar ohne Device: installierte Version, Device ID, Animatorwerte, Font Scale, Locale, Cold Start, Runtime-Log und 60-FPS-Aufnahme. Es wurden deshalb keine sichtbare Dauer gemessen, keine Motion-Probleme behauptet und keine Timings veraendert.

## Atomic Runtime Locale Switch 2026-07-22

| Gate | Ergebnis |
| --- | --- |
| Locale-Fokustests | Exit 0; 4 Testdateien, 42/42 Tests |
| `npm.cmd test` | Exit 0; 116/116 Testdateien, 561/561 Tests; Vitest 9,82 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0; keine ESLint-Fehler |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; Compile in 25,2 s; 48/48 statische Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; 354 Module; Vite 8.1.2 in 1,52 s; 107 Assets |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android, iOS und Web synchronisiert; bekannte iOS-SPM-Warnung fuer Barcode-Plugin |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; `BUILD SUCCESSFUL in 35s`; 309 Tasks |
| `adb devices -l` nach Daemon-Neustart | Kein Device-Eintrag |
| Windows PnP und ADB mDNS | Kein Samsung-/Android-/ADB-Geraet beziehungsweise kein Wireless-Service erkannt |

Automatisiert belegt sind ein einziger Presentation-Snapshot pro Wechsel, locale-abhaengige Daily-/Coach-/Recovery-View-Models, kein Locale-Bootstrap-Refetch, EN -> DE -> TR -> EN ohne gemischten Commit sowie Neustart, OAuth und accountgebundener Logout/Login-Fallback.

Finales Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.521.841 Bytes
- SHA-256: `D4C729D1232BC34AE9A19DC93A855F320EB44BD951DFE33F7294846499CE1A73`
- Build-Zeitpunkt: 2026-07-22 23:11:40 +02:00

Nicht als physisch bestanden behauptet: 120-FPS-Frameanalyse, Samsung-Installation, Scrollpositions-Erhalt und Device-Netzwerk-Trace. Das Geraet war auf Betriebssystemebene nicht sichtbar.

## Decision-scoped Confidence Presentation 2026-07-23

| Gate | Ergebnis |
| --- | --- |
| Confidence-Fokustests | Exit 0; 6 Testdateien, 77/77 Tests |
| `npm.cmd test` | Exit 0; 122/122 Testdateien, 593/593 Tests |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0; keine ESLint-Fehler |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; Compile in 30,2 s; 48/48 statische Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; 359 Module; Vite-Build erfolgreich |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets; Android, iOS und Web synchronisiert; bekannte iOS-SPM-Warnung fuer Barcode-Plugin |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; `BUILD SUCCESSFUL in 10s`; 309 Tasks |
| `adb devices -l` | ADB-Daemon gestartet; kein Device-Eintrag |

Automatisiert belegt sind:

- Nutrition-, Recovery- und Training-Recommendations verwenden ausschliesslich
  ihre canonical Evidence.
- Fehlende HRV bleibt bei einer Recovery-Recommendation relevant, wird bei
  einer Proteinempfehlung ohne canonical HRV-Bezug jedoch nicht als
  Recommendation-Luecke dargestellt.
- Stale Evidence bleibt als stale gekennzeichnet.
- `low`, `medium` und `high` werden qualitativ lokalisiert; es gibt keinen
  Prozentwert.
- Recommendation-Titel steht vor Confidence; die Screenreader-Zusammenfassung
  benennt beide im selben Recommendation-Scope.
- Today, Recovery und Coach verwenden dieselbe Recommendation ID und Version.
- DE, EN und TR verwenden die scoped Confidence- und Evidence-Terminologie.

Physische Samsung-Screenshots fuer Today, Recovery, Coach und Evidence Sheet
sind offen. Das Geraet war fuer ADB nicht sichtbar; es wurde keine physische
Abnahme behauptet.

Finales Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.688.437 Bytes
- SHA-256: `D2FEEF3B3F8136C4BCE445E46C94D90CC443D612D45C094E4F0656BEE6F5BD1F`
- Build-Zeitpunkt: 2026-07-23 11:48:46 +02:00

## Final Runtime Regression 2026-07-23

Workspace-Identitaet:

- Branch: `main`
- HEAD: `cb9c3d5e99489476cc07a00260143fe62ddebb0a`
- 180 bereits vorhandene geaenderte oder unversionierte Eintraege; nichts
  verworfen, zurueckgesetzt oder committed

| Gate | Ergebnis |
| --- | --- |
| Runtime-Fokustests | Exit 0; 16 Testdateien, 117/117 Tests; 1,80 s |
| `npm.cmd test` | Exit 0; 125/125 Testdateien, 607/607 Tests; Vitest 8,21 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0; keine ESLint-Fehler |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; Compile in 25,8 s; 48/48 statische Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; Vite 8.1.2; 361 Module; 107 Assets |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android, iOS und Web synchronisiert |
| `mobile/android/gradlew.bat assembleDebug --console=plain` | Exit 0; `BUILD SUCCESSFUL in 7s`; 309 Tasks |
| Playwright Meal-Demo EN/DE/TR | Exit 0; drei 390-x-844-Full-Page-Screenshots; 0 Console Errors |
| erster `adb devices -l`-Versuch | Kein Device-Eintrag, auch nach ADB-Daemon-Neustart |
| finaler `adb devices -l`-Versuch | Samsung SM-S931B, Serial `RFCY30S2LDW`, Status `device` |
| `adb install -r app-debug.apk` | Exit 0; `Success`; bestehende App-Daten erhalten |
| installierte Package-Version | `versionName=45.1`, `versionCode=46`, Update 2026-07-23 17:24:06 +02:00 |
| Android-Kaltstart | Exit 0; `LaunchState: COLD`; `TotalTime: 411 ms`, `WaitTime: 413 ms` |
| Prozess-/Crash-Audit | `com.kryvio.app` PID 3450; kein FATAL-, AndroidRuntime-, ANR- oder Prozessabsturz-Treffer |
| lokaler Android-Emulator | Blockiert; Emulator-Binary vorhanden, aber kein AVD konfiguriert |

Automatisiert belegt:

- Jeder sichtbare Locale-Testcommit enthaelt ausschliesslich Systemmarker der
  aktiven Locale.
- Route, Header-Key, aktiver Tab und Content-Key wechseln fuer alle 20
  gerichteten Root-Tabwechsel als ein Snapshot; schnelle Mehrfachtaps
  committen nur das letzte gueltige Ziel.
- Der Start zeigt bei fehlendem Cache ein strukturelles Today-Skeleton. Ein
  accountgebundener Cache bleibt bei Slow Network, Offline, Timeout oder
  Serverfehler sichtbar. Strict Mode und doppelte Initialaufrufe teilen einen
  Bootstrap-Request.
- Startup-Metriken bleiben getrennt fuer App Shell, First Meaningful Content,
  Today Decision, Interactive und Bootstrap Network Duration.
- Confidence ist auf die konkrete Recommendation begrenzt. Nutrition ignoriert
  nicht verwendete HRV fuer die Recommendation-Confidence; Recovery behaelt
  relevante Missing-/Stale-Signale.
- Briefing Full, Compact und Update werden durch Day Key, Receipt,
  Recommendation-Version und echte Prepared Activity bestimmt. Es gibt weder
  Fake-Step noch Fake-Delay.
- System-Foods besitzen stabile DE-/EN-/TR-Aliase. User- und nicht verifiziert
  uebersetzte Provider-Namen bleiben unveraendert; der Demo-Seed ist
  synthetisch, nicht persistierend und nicht aus einem authentifizierten
  Produktpfad importiert.
- Reduced-Motion-, Large-Text-, Back- und Offline-Vertraege bleiben in den
  fokussierten Suites gruen. Dies ist kein Ersatz fuer die geforderte physische
  Abnahme des aktuellen APK.

Nicht als bestanden ausgegeben:

- 120-FPS-Locale-/Tabvideo und Frame-fuer-Frame-Pruefung;
- 60-FPS-Briefing-/Cold-Startvideo;
- aktuelle physische Cold-/Cached-Startmessung bis First Meaningful Content;
- aktueller Evidence-Sheet-Screenshot;
- physisches Android Back, Offline/Reconnect, Reduced Motion sowie Font Scale
  1.3 und 1.5;
- laengerer Crash-/ANR-Audit waehrend der vollstaendigen Interaktionsmatrix.

Installation, Kaltstart und ein kurzer Prozesslog sind jetzt belegt. Sie
ersetzen nicht die noch offene Video-, Locale-, Root-Tab-, Offline-,
Accessibility- und Langzeit-Runtime-Matrix.

Finales Android-Artefakt:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.688.437 Bytes
- Build-Zeitpunkt: 2026-07-23 15:57:35 +02:00
- SHA-256: `EB7D1314CD353B366DA796DD653F8B060BE418928121CC6A32968E33B421C26D`

Nicht blockierende Toolchain-Hinweise:

- Capacitor meldet weiterhin die bekannte iOS-SPM-Warnung fuer
  `@capacitor-mlkit/barcode-scanning`.
- Gradle meldet `flatDir`- und Gradle-9-Deprecation-Warnungen aus der aktuellen
  Plugin-Konfiguration.
- Beim Beenden des lokalen Next-Preview-Prozesses erschien einmal eine
  GLib/libvips-Interpretation-Warnung. Next-Build, gerenderte Screenshots und
  Browser-Console blieben fehlerfrei.

## P0 Runtime Touch Fix 2026-07-23

| Gate | Ergebnis |
| --- | --- |
| `npm.cmd test -- mobile/src/rootNavigation.test.ts` | Exit 0; 1 Testdatei, 6/6 Tests |
| `npm.cmd test` | Exit 0; 125/125 Testdateien, 608/608 Tests; 7,10 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0; keine ESLint-Fehler |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; Compile erfolgreich |
| `npm.cmd run sync --workspace mobile` | Exit 0; Mobile-Build und Capacitor Sync fuer Android, iOS und Web erfolgreich |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0 mit lokaler JBR und Android SDK; `BUILD SUCCESSFUL in 5s`; 309 Tasks |
| `adb install -r app-debug.apk` | Exit 0; Success; bestehende App-Daten erhalten |
| physische Root-Tabs | Nutrition, Training, Recovery, Coach und Today nach echten Touches korrekt aktiv |
| physische Overlay-Pruefung | Quick Add offen: Dialog aktiv und Navigation ausgeblendet; nach Close: kein Overlay, Navigation-Hit-Test aktiv |
| physisches Back | Account Back und Android Back aus Recovery kehren korrekt zu Today zurueck |
| physische Screenshots | Today, Nutrition und Recovery nach dem Fix unter `output/android/p0-touch-fix-2026-07-23/` gesichert |

Android-Artefakt: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`,
54,688,437 Bytes, SHA-256
`7DB6B6C1A7346C7F5232FF4EE4FE3EEE580E130882E8B4C59D524CF7D7AF79CC`.

Die erste Gradle-Ausfuehrung war nur durch fehlende Prozessvariablen
`JAVA_HOME` und `ANDROID_HOME` blockiert. Der finale Build verwendete die
lokale Android-Studio-JBR und das vorhandene Android SDK und bestand. Das ist
kein Projekt- oder Codefehler.

## P0 Reliability Recovery 2026-07-25

| Gate | Exit | Ergebnis |
| --- | ---: | --- |
| aktualisierte Coach-/State-Contracts | 0 | 2 Dateien, 12/12 Tests |
| `npm.cmd test` | 0 | 128/128 Testdateien, 619/619 Tests; Vitest 8,25 s |
| `npm.cmd run typecheck` | 0 | `tsc --noEmit` erfolgreich |
| `npm.cmd run lint -- --quiet` | 0 | keine ESLint-Fehler |
| `npm.cmd run build` | 0 | Next.js 15.5.19, Compile und 48 Seiten erfolgreich |
| `npm.cmd run build --workspace mobile` | 0 | TypeScript/Vite, 364 Module, 107 Assets |
| `KRYVIO_QA_INSTRUMENTATION=1 npm.cmd run sync --workspace mobile` | 0 | Android/iOS/Web synchronisiert; 7 Android-Plugins |
| `mobile/android/gradlew.bat assembleDebug` | 0 | 309 Tasks, `BUILD SUCCESSFUL in 4s` |
| `adb install -r app-debug.apk` | 0 | `Success` auf Samsung SM-S931B |
| physische Root-Tabs | 0 | 50/50 kohaerent, 0 Fehler |
| physisches Briefing/Quick Add/Account | 0 | trusted Touch, korrekter Layer, Android Back ohne Rest |
| zehn Force-Stop-Kaltstarts | 0 | alle zehn cached-first mit sichtbarer Today Decision |
| Offline-Kaltstart + Reconnect | 0 | Cached Today/Decision sichtbar; Primary Retry endet in `reconnected` mit Root Tabs |
| finaler Logcat-/Exit-Audit | 0 | kein Crash, ANR oder `Illegal invocation` |

Finales APK:

- 54.688.563 Bytes
- SHA-256
  `F1C766063582693B7957FB10679BF970B3669C293A774E2AB7C4DBD59982C878`

Source-aware Startmessung, zehn Laeufe:

| Metrik | Median | Langsamster Lauf |
| --- | ---: | ---: |
| App Shell | 113,6 ms | 117,1 ms |
| First Meaningful Content | 229,1 ms | 246,9 ms |
| Today Decision | 229,1 ms | 246,9 ms |
| Interactive | 229,1 ms | 246,9 ms |
| Bootstrap Network | 2.800,6 ms | 3.727,0 ms |
| Activity TotalTime | 327 ms | 334 ms |

Evidenz:

- `artifacts/p0-reliability/final-root-tabs-50.json`
- `artifacts/p0-reliability/final-startup-10-runs-source-aware.json`
- `artifacts/p0-reliability/final-briefing-events.json`
- `artifacts/p0-reliability/final-briefing-after-back-second.json`
- `artifacts/p0-reliability/final-quick-add-open.json`
- `artifacts/p0-reliability/final-quick-add-after-back.json`
- `artifacts/p0-reliability/final-account-open.json`
- `artifacts/p0-reliability/final-account-after-back.json`
- `artifacts/p0-reliability/final-offline-cached-start-v2.json`
- `artifacts/p0-reliability/final-reconnect-retry-tap.json`
- `artifacts/p0-reliability/final-reconnect-recovered.json`

Nicht physisch ausgefuehrt wurden mutierende Meal-, Scan-, Check-in-,
Workout-, Health-, Supplement-, Account- und Billing-Flows. Das Samsung
enthielt eine private Session; ohne dedizierte QA-Konten ist dies eine
bewusste Datenschutz- und Datenintegritaetsgrenze, kein bestandener E2E.

## Historical Premium Membership Visual Baseline 2026-07-26

This section records the previously reviewed APK. It remains valid historical
evidence, but it is not the current final-hierarchy binary.

| Gate | Ergebnis |
| --- | --- |
| `npm.cmd test -- ...membership...` | Exit 0; 5 Dateien, 36 Tests |
| `npm.cmd test` | Exit 0; 129 Dateien, 631 Tests |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; 48/48 statische Seiten generiert |
| `npm.cmd run build --workspace mobile` | Exit 0; 367 Module |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets, 7 Android-Plugins |
| `gradlew.bat assembleDebug` mit prozesslokalem JBR/SDK | Exit 0; 309 Tasks |

Nicht blockierende Hinweise:

- Vite meldet `kryvio-product-ui` mit 509.53 kB (171.78 kB gzip) als Chunk
  ueber 500 kB.
- Capacitor meldet fuer den iOS-SPM-Pfad, dass der Barcode-Plugin kein
  `Package.swift` besitzt.
- Gradle meldet bestehende `flatDir`- und Gradle-9-Deprecation-Hinweise.

Visual-/Interaction-Matrix:

- 21 gezielte Browserzustande; alle mit genau einem selektierten Plan, ohne
  horizontalen Overflow und mit erfolgreichem CDP-Planwechsel.
- `elementsFromPoint` lieferte fuer alle sichtbaren geprueften Controls das
  echte Control oder ein Kind des Controls; dekorative Layer blockierten nicht.
- Vier MP4-Dateien wurden mit FFmpeg dekodiert; alle Exit 0.
- Android-Debug-APK: 54,619,151 Bytes; SHA-256
  `9284C213C199F587E4ED4001BC6EF038AF847437E45774458114A4D6B24C6FC4`.

This initial automated pass had no attached device. The same APK was installed
and physically reviewed in the later baseline run documented under
`output/android/membership-premium-physical-2026-07-26/`.

## Historical predecessor: Membership Final Hierarchy and Transition Polish 2026-07-26

| Gate | Ergebnis |
| --- | --- |
| `npm.cmd test -- --run packages/product-ui/src/membership-premium-experience.test.ts lib/subscriptionIntegration.test.ts` | Exit 0; 2 Dateien, 17/17 Tests |
| `npm.cmd test` | Exit 0; 129/129 Dateien, 631/631 Tests; 8,01 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19 |
| `npm.cmd run build --workspace mobile` | Exit 0; Vite-Build erfolgreich |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android, iOS und Web synchronisiert |
| `mobile/android/gradlew.bat assembleDebug` mit lokaler JBR/SDK | Exit 0; 309 Tasks |
| `adb install -r app-debug.apk` | Exit 0; `Success` auf Samsung SM-S931B |

Predecessor APK:

- Path: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Size: 54,619,806 bytes
- SHA-256:
  `43CF915B8408F62C51790E541409CB6820D41A8F51FFD5CC96EEE570A11AB98E`

Browser visual and transition evidence:

- Path: `output/playwright/membership-final-polish-2026-07-26/`
- Free 360 x 780, Pro 390 x 844, Ultra 412 x 915, DE Font Scale 1.3 and
  TR Font Scale 1.5 passed without horizontal overflow or blocked pointer hits.
- Selector buttons measured 66 CSS px; the complete selector measured roughly
  74 CSS px.
- Normal, rapid, Font Scale 1.3/1.5 and Reduced-Motion 60-fps traces recorded
  zero blank frames, zero selector/hero mismatch, zero settled-height delta and
  the correct final selected plan.

Physical Samsung evidence:

- Path: `output/android/membership-final-polish-physical-2026-07-26/`
- Device: Samsung SM-S931B, Android 16, serial `RFCY30S2LDW`.
- Free, Pro, Ultra and Free -> Pro -> Ultra -> Pro -> Free passed.
- Fair Use opened and returned with Android Back.
- Manage Subscription opened the existing Google Play management destination.
- Restore Purchases remained visible and returned
  `No restorable purchase was found.` without entitlement mutation.
- A 30-second idle period and background/foreground preserved the coherent
  selected-plan presentation.
- Font Scale 1.3 and 1.5 retained readable, unclipped controls. The selector
  stayed physically tappable at both scales.
- With all three Android animation scales set to zero, the 80-ms Pro capture
  contained only the final Pro hero. No empty or outgoing hero remained.
- Selector, Fair Use, Manage and Restore taps reached the intended controls
  through all gradient, glow and signature layers.
- Original font and animation settings were restored: Font Scale 1.0 and
  window/transition/animator scales 0.5.

Video evidence:

- `membership-plan-switches-60fps.mp4` is the physical scrcpy source and is
  variable-frame-rate because static frames are not continuously emitted.
- `membership-plan-switches-60fps-cfr.mp4` is the verified 60-fps derivative
  used for frame inspection.
- `membership-plan-switches-transition-15fps-contact.png` samples the actual
  transition interval. No blank hero is visible.
- Browser traces are direct 60-fps screencasts and contain the machine-readable
  mismatch/height results beside each MP4.

Runtime evidence:

- `runtime-logcat.txt` contains no crash, ANR or TypeError from
  `com.kryvio.app`.
- The sole `FATAL EXCEPTION` belongs to PID 6167, the external
  `UiAutomation` helper, after its Binder descriptor was closed.
- `exit-info.txt` contains only owner-requested force stops, package update and
  normal isolated WebView cleanup for the current QA window.
- Native `gfxinfo` covers only five Activity frames for the controlled WebView
  plan sequence. It reports 0 missed VSyncs, 0 high-input-latency frames and
  0 slow UI-thread frames; all five are marked slow draw-command frames.
  Because WebView composition is not fully represented by that sample, it is
  not promoted as a transition FPS benchmark.

Historical installed baseline:

- SHA-256:
  `9284C213C199F587E4ED4001BC6EF038AF847437E45774458114A4D6B24C6FC4`
- Evidence:
  `output/android/membership-premium-physical-2026-07-26/`

Non-blocking toolchain notes:

- Vite reports the Product UI chunk at 511.16 kB (172.41 kB gzip).
- Capacitor retains the existing iOS SPM compatibility warning for the ML Kit
  barcode plugin.

Open gates:

- Google Play Internal Testing: real purchase, restore, pending, grace,
  expiration, refund and account-conflict states.
- External legal approval for Fair Use and subscription terms.
- Physical TalkBack traversal.

## Historical Membership Micro-Polish Evidence 2026-07-26

| Gate | Ergebnis |
| --- | --- |
| `npm.cmd test -- packages/product-ui/src/membership-premium-experience.test.ts packages/product-ui/src/membership-experience.test.ts` | Exit 0; 2 Dateien, 20/20 Tests; 1,15 s |
| `npm.cmd test` | Exit 0; 129/129 Dateien, 631/631 Tests; 8,34 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; Compile in 20,3 s; 48/48 statische Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; Vite 8.1.2; 367 Module |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android, iOS und Web synchronisiert; 7 Android-Plugins |
| `mobile/android/gradlew.bat assembleDebug` mit Android-Studio-JBR und lokalem SDK | Exit 0; Build in 3 s; 309 Tasks |
| `adb install -r app-debug.apk` | Exit 0; `Success` auf Samsung SM-S931B |

Historisches finales Membership-APK:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.619.593 Bytes
- SHA-256:
  `48982F46748F651700544156863910C94264E2399AA8AE4D92011A159FF6BD9B`

Browser-Evidenz:

- Pfad: `output/playwright/membership-micro-polish-2026-07-26/`
- 18/18 finale Renderzustaende bei 360, 390 und 412 CSS px, DE/EN/TR,
  Font Scale 1.3/1.5 und Reduced Motion bestanden.
- Normale Hero-Hoehe: 304 CSS px. Vorgaenger: 355,83 CSS px.
  Reduktion: 51,83 CSS px.
- Font Scale 1.3: 395,19 CSS px; Font Scale 1.5: 456 CSS px.
- 0 horizontaler Overflow, 0 Pointer-Fehler und 0 unendliche Animationen.
- Normaler Free -> Pro-Trace: 33 Samples, 0 Blank Frames,
  0 Selector-/Hero-Mismatches, stabile 304-CSS-px-Hoehe.
- Schneller Free -> Pro -> Ultra-Trace: 33 Samples, 0 Blank Frames,
  0 Selector-/Hero-Mismatches, Latest-Wins auf Ultra.
- Reduced Motion commitete den Zielplan unmittelbar mit genau einer
  aktiven Hero-Layer.

Physische Samsung-Evidenz:

- Pfad: `output/samsung/membership-micro-polish-2026-07-26/`
- Geraet: Samsung SM-S931B, Android 16, ADB `RFCY30S2LDW`.
- Current Ultra wiederholt `Current` und `Trial` nicht im Hero.
- Pro- und Free-Preview behalten Preview- und Current-Plan-Kontext.
- Font Scale 1.3 und 1.5 blieben ohne Ellipsis oder horizontalen Overflow
  bedienbar. Ein im ersten 1.5-Lauf sichtbarer Einzelbuchstaben-Umbruch wurde
  behoben und mit dem finalen APK erneut aufgenommen.
- Reduced Motion und schnelle Free-/Pro-/Ultra-Auswahl endeten kohärent auf
  dem letzten Plan.
- Fair Use und Android Back sowie sichtbare Manage-/Restore-Aktionen wurden
  im Micro-Polish-Pass verifiziert. Die finale reine Typografiekorrektur
  veraenderte diese Controls nicht; der exakte Stand ist im Browser-Fullpage-
  Render belegt.
- Der gefilterte Prozesslog fuer `com.kryvio.app` enthielt keinen Crash, ANR,
  `TypeError`, Chromium-Error oder ungefangenen Runtimefehler.
- Font Scale wurde auf 1.0 und alle drei Animationsskalen auf 0.5
  zurueckgesetzt.

Nicht blockierende Hinweise:

- Vite meldet den bestehenden Product-UI-Chunk mit 510,54 kB
  (172,18 kB gzip) oberhalb des 500-kB-Hinweiswerts.
- Capacitor meldet weiterhin die bestehende iOS-SPM-Inkompatibilitaet des
  ML-Kit-Barcode-Plugins.

Offen:

- Google Play Internal Testing fuer echte Kauf-, Restore-, Pending-, Grace-,
  Expired-, Refund- und Account-Konflikt-Zustaende.
- Externe Legal-Freigabe fuer Fair Use und Subscription Terms.
- Physischer TalkBack-Durchlauf.

## Golden Paths, Data Durability und Multi-Account Gate 2026-07-27

### Automatisierte Gates

| Kommando | Ergebnis |
| --- | --- |
| fokussierte Durability-Suite | Exit 0; 12 Dateien, 51/51 Tests |
| ergaenzende fokussierte Suite | Exit 0; 9 Dateien, 48/48 Tests |
| `npm.cmd test -- mobile/src/rootNavigation.test.ts` | Exit 0; 1 Datei, 8/8 Tests; 262 ms |
| `npm.cmd test` | Exit 0; 134/134 Dateien, 662/662 Tests; 9,57 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; Compile in 20,5 s; 48/48 statische Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; Vite 8.1.2; 369 Module |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android, iOS und Web synchronisiert; 7 Android-Plugins |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; 309 Tasks; 4 s |
| `adb install -r app-debug.apk` | Exit 0; `Success` |

### Aktuelles APK

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.620.613 Bytes
- Version: 45.1, Code 46
- SHA-256:
  `24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C`
- Installation: 2026-07-27 11:30:14 in der Device-Zeitzone.

### Samsung Runtime

- Device: Samsung SM-S931B, Android 16, SDK 36.
- WebView: 150.0.7871.181.
- Locale / Zeitzone: de-AT / Europe/Istanbul.
- Font Scale: 1.0.
- Window-, Transition- und Animator-Scale: jeweils 0.5.
- Backend: `https://kryvio-v24-adaptive-i18n.vercel.app`.
- Root-Tabs: Today, Nutrition, Training, Recovery und Coach 5/5 erreichbar.
- Membership Preview: Free, Pro und Ultra 3/3 selektierbar; Current blieb
  serverseitig Ultra.
- Android Back: ein gefundener Training-zu-Account-Rueckkehrfehler wurde
  behoben; der aktuelle Build stellt Training wieder her.
- Background/Foreground: bestanden.
- Prozesslog: 0 Crash-, ANR-, `TypeError`-, `ReferenceError`- oder
  ungefangene Runtimefehler.
- Das 50-Transition-QA-Harness war im normalen APK nicht aktiviert und
  meldete `qa_runtime_not_enabled`; kein falscher Pass.

### Zehn Kaltstarts

| Metrik | Median | Langsamster Lauf |
| --- | ---: | ---: |
| Time to App Shell | 115,6 ms | 122,4 ms |
| Time to First Meaningful Content | 228,6 ms | 243,8 ms |
| Time to Today Decision | 228,6 ms | 243,8 ms |
| Time to Interactive | 228,6 ms | 243,8 ms |
| Bootstrap Network Duration | 2.735,3 ms | 4.368,6 ms |
| Activity Total Time | 328 ms | 340 ms |

Alle zehn ersten interaktiven Zustaende verwendeten den accountgebundenen
Cache mit sichtbarer Shell und Decision. Die Messung enthaelt keine
mutierenden Save- oder Providerlatenzen.

### Neue Vertragsabdeckung

- Workout: eine Live-Session, stabile IDs, geordnete Writes, Replay, stale
  Write, Double Finish, terminale Completion und Offline Queue.
- Coach: canonical Recommendation, Proposal Diff, stale Reject, Replay und
  Account Scope.
- Onboarding: Draft/Step Resume, Legacy-Migration, Locale-Erhalt und
  idempotenter Completion-Vertrag.
- Privacy: Export-Vollstaendigkeit, Redaction, Account Scope, Reauth Delete
  und kein Plan-Gate.

### Historische Evidenzgrenze vor Preview-Provisionierung

Zum damaligen Stand waren QA-Secrets und ein bestaetigter Preview-Ref noch
nicht lokal verfuegbar. Die folgende Liste dokumentiert diese historische
Grenze und wird durch den Post-Apply-Nachweis am Dateiende ersetzt:

- Fresh Signup bis Relaunch.
- Nutrition Search, Barcode und Food Scan bis Save/Reload/History.
- Workout Process Death, Restore, Finish und History.
- Coach Apply und Reload; zudem existiert keine produktive mutierende
  Coach-Action.
- Zwei-Account-, Offline-, Logout- und Retry-Isolation.
- Privacy Export und Account Delete.

Damals zusaetzlich `BLOCKED`:

- Remote-Anwendung der Migration
  `20260727102000_workout_session_durability.sql`.
- Google Play Internal Testing und RTDN.
- Betreiberangaben und externe Legal-/Datenschutzpruefung.

Vollstaendige Matrix:
[GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md).

## Historischer Controlled Preview QA Preflight - 2026-07-27

| Kommando / Pruefung | Ergebnis |
| --- | --- |
| `git status --porcelain=v1 -uall` | 117 tracked, 203 untracked, 0 staged |
| Backup-Patch lesen und hashen | Exit 0; 1.109.675 Bytes; SHA-256 `A6C859B3B08C6EF63C13A029561D27F65F7B735355E866B821FBEC735AD77DEA` |
| QA-Variablen in Process/User/Machine und ignorierten Dateien | 0/7 vorhanden; keine Werte ausgegeben |
| `npx.cmd supabase migration list --linked` | Exit 0; read-only; umfangreiche Local/Remote-Abweichung; `20260727102000` nur lokal |
| `npm.cmd test` | Exit 0; 134/134 Dateien; 662/662 Tests; 7,17 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; 48/48 Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; 369 Module; Product-UI-Chunk-Warnung |
| `npm.cmd run sync --workspace mobile` | Exit 0; Android/iOS/Web; iOS-SPM-Warnung |
| `gradlew.bat assembleDebug` | Exit 0; 309 Tasks; 5 s; Gradle-Warnungen |
| `adb install -r app-debug.apk` | Success |
| lokaler und installierter APK-Hash | exakt identisch: `24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C` |

Zu diesem historischen Preflight wurde keine Fresh-/Nutrition-/Workout-/
Multi-Account-/Offline-/Privacy-Mutation ausgefuehrt. Der damals fehlende
Preview-Ref wurde spaeter durch die isolierte Preview-Provisionierung
geschlossen.

## Preview Baseline Application und Post-Apply QA - 2026-07-27

Owner-Freigabe:

- exakter Baseline-SHA-256
  `DEC96A635DB75EE698E2CD20759B8800A354B6A2A5D66EB4F28331524B6304DC`;
- Legal- und Usage-Additionen;
- Workout-Verifikation;
- ausschliesslich `Kryvio Preview`;
- Production unveraendert.

### Target und Anwendung

Vor der Anwendung wurden CLI, Web, Mobile QA, Auth, lokale Link-Metadaten und
der erwartete Preview-Ref erneut verglichen, ohne Werte auszugeben. Preview
hatte 0 Migrationen und 0 `public` Tabellen; Production hatte 35 Migrationen
und 51 `public` Tabellen.

Das isolierte Supabase-Workdir enthielt exakt:

1. `20260719000000_preview_schema_baseline_v1.sql`
2. `20260721120000_legal_privacy_protection.sql`
3. `20260721210000_subscription_usage_policy.sql`
4. `20260727102000_workout_session_durability.sql`

| Kommando / Pruefung | Ergebnis |
| --- | --- |
| Baseline-Datei gegen freigegebenen SHA | PASS; byte-for-byte identisch |
| isolierter `supabase db push --linked --dry-run` | Exit 0; exakt vier Migrationen |
| isolierter `supabase db push --linked --yes` | Exit 0; exakt vier Migrationen angewendet |
| `supabase migration list --linked` im isolierten Workdir | Exit 0; lokal/remote 4/4 identisch |
| Post-Apply `supabase db push --linked --dry-run` | Exit 0; Remote database is up to date |

Die CLI konnte ohne Docker Desktop den lokalen Migration-Catalog-Cache nicht
erzeugen. Das war eine lokale Cache-Warnung; Remote-Transaktion, History,
Katalog und Folgepruefungen waren erfolgreich. Es wurde kein blindes Retry
ausgefuehrt.

### Remote-Katalog

| Objekt | Preview-Ergebnis |
| --- | ---: |
| Migrationen | 4 |
| `public` Tabellen | 52 |
| Tabellen mit RLS | 52 |
| `public` Functions | 17 |
| `SECURITY DEFINER` Functions | 13 |
| davon ohne expliziten `search_path` | 0 |
| Trigger | 16 |
| `public`/`storage` Policies | 107 |
| `public` Indexes | 131 |
| Storage Buckets | 2 |
| Views / Enums | 0 / 0 |

Die beiden Buckets und drei Storage-Policies entsprechen dem freigegebenen
Paket. `ai_usage_events`, `api_rate_limit_events` und
`billing_purchase_events` sind service-only: `anon` und `authenticated` haben
kein CRUD-Recht, `service_role` besitzt die benoetigten Rechte.

### QA A/B-Vertrag

`node scripts/preview-schema-post-apply.mjs`:

- Target Guard: PASS;
- zwei unterschiedliche QA-Accounts: PASS;
- Legal Own Read und A/B-Isolation: PASS;
- authentifizierte Legal-Mutation blockiert: PASS;
- Usage First Use, Request-Idempotenz und A/B-Isolation: PASS;
- direkter Clientzugriff auf Usage Events blockiert: PASS;
- erste Live-Workout-Session: PASS;
- zweite aktive/pausierte Session desselben Accounts blockiert: PASS;
- Workout-A/B-Isolation: PASS;
- Cleanup: PASS.

Keine E-Mail, kein Passwort, kein Token, kein User-ID-Wert und kein voller
Project Ref wurde ausgegeben. Nach dem Test blieben 0 passende synthetische
Legal-, Legal-Gate- oder Workout-Zeilen zurueck; vorhandene QA-Usage-Aggregate
wurden exakt wiederhergestellt.

### Advisors

Security:

- 3 INFO `rls_enabled_no_policy`; verifiziert service-only und ohne Client-
  Grants, daher bewusst ohne Client-Policy;
- 1 WARN: Leaked-password protection ist im Preview-Auth-Projekt deaktiviert.

Performance:

- 9 INFO unindexed foreign keys;
- 57 INFO unused indexes im neuen leeren Projekt;
- 53 WARN legacy `auth_rls_initplan`;
- 1 WARN duplicate index.

Remediation-Referenzen:

- [RLS ohne Policy](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy)
- [Leaked-password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
- [RLS InitPlan](https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select)
- [Duplicate index](https://supabase.com/docs/guides/database/database-linter?lint=0009_duplicate_index)

### Lokale Regression nach Anwendung

| Kommando | Ergebnis |
| --- | --- |
| `node scripts/preview-schema-baseline.mjs audit` | Exit 0; freigegebener SHA; 0 Verstoesse |
| `node scripts/preview-schema-post-apply.mjs` | Exit 0; alle 13 Checks plus Cleanup PASS |
| `npm.cmd test` | Exit 0; 134/134 Dateien; 662/662 Tests; 4,92 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; 48/48 Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; 369 Module; bestehende Product-UI-Chunk-Warnung |

### Unveraenderte Grenzen

- Production nach der Anwendung: weiterhin 35 Migrationen, 51 `public`
  Tabellen, 51 mit RLS.
- Keine Production-Migration, kein Production-SQL und keine
  Production-Datenmutation.
- Kein Deployment, Commit, Push, Store-Upload oder Kauf.
- Privacy Export/Delete, vollstaendige Produkt-Golden-Paths, Google Play
  Internal Testing, Auth-Leaked-Password-Setting und externe Legal-Pruefung
  bleiben offen.

## Mutating Preview Golden Paths - 2026-07-27

### Automatisierte und Remote-Evidenz

- `scripts/preview-golden-paths.mjs` lief mit synthetischen QA-A/B-Daten und
  Preview-Guard vor Remote-Phasen.
- Nutrition Confirm/Replay, Barcode Confirm/Replay, Workout Ordering/Restore/
  Finish und Privacy Export A/B bestanden.
- Food Scan lieferte HTTP 503 vom konfigurierten Provider; es wurde keine
  Mahlzeit gespeichert.
- Kein Account Delete, Production-Zugriff, Kauf, Deployment, Commit oder Push.

### Physische Evidenz

- Device: SM-S931B, Android 16; WebView 150.0.7871.181.
- Workout: erster Satz 31 kg gespeichert, Pause, Force Stop, APK-Reinstall,
  Restore, weiterer Satz, Finish, History.
- Touch-Fix: ein Continue-Tap nach Input-Blur funktioniert; Hintergrundsave
  deaktiviert die sichtbare Pause-/Continue-Aktion nicht mehr.
- Offline: `navigatorOnline=false`, Bootstrap aus accountgebundenem Cache,
  Today-Decision sichtbar, Session gueltig; Reconnect ueber Primary Retry.
- Accountwechsel: QA A ausgeloggt, QA B eingeloggt; eigener Accountname,
  eigenes `QA Test Food B`, kein aktiver A-Workout-Zustand.
- Finales APK: 50/50 Root-Tab-Taps, 0 Crash, 0 ANR, 0 `TypeError`,
  0 `ReferenceError`.

### Finale Gates

| Kommando | Ergebnis |
| --- | --- |
| `npm.cmd test` | Exit 0; 137 Dateien; 665 Tests; 5,10 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; 48/48 Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; 369 Module |
| `npm.cmd run sync --workspace mobile` | Exit 0 |
| `npm.cmd run sync:qa --workspace mobile` | Exit 0 |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; 309 Tasks |
| `adb install -r` | Exit 0 |

Bekannte nicht-blockierende Buildwarnungen: Product-UI-Chunk 512,99 kB,
iOS-SPM-Kompatibilitaet des MLKit-Plugins, Gradle `flatDir` und
Gradle-9-Deprecations. Der erste Gradle-Aufruf ohne `JAVA_HOME`/`ANDROID_HOME`
war ein Shell-Environment-Fehlstart; der konfigurierte Wiederholungslauf war
gruen.

Finales APK:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 55.957.459 Bytes
- Version: 45.1 (46)
- SHA-256:
  `561273DEE4C4EB9B79B043D28038BDF578C270E84D070A08968DD1E198AFAED7`
- Installierter Device-Hash: exakt gleich.
- Cold Activity Launch nach finalem Install: 362 ms; nicht als TTFMC
  ausgegeben.

## Remaining Preview Blockers - Test Evidence 2026-07-27

### Golden Paths

- Food Scan: HTTP 200, vier Komponenten, Portion 120 g -> 130 g, Confirm,
  Bootstrap-Reload und Persistenz nach Force Stop.
- Automatisierter Food Scan: Quota Delta 1, Confirm-Replay duplicate, Non-Food
  ohne Meal.
- Offline Check-in: persistent pending ueber Force Stop, danach genau ein
  POST und leere Queue; QA A und QA B je ein Tagesdatensatz.
- Test Clock: sichtbarer Preview-Marker, N -> N+1 nach Force Stop, N-History
  erhalten, keine Meal-Verschiebung oder Starterduplikate.

### Finale Gates

| Kommando | Ergebnis |
| --- | --- |
| fokussierte Provider-/Queue-/Clock-Tests | 10 Dateien; 54 Tests; Exit 0 |
| `npm.cmd test` | 143 Dateien; 699 Tests; 6,61 s; Exit 0 |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; 48/48 Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; 371 Module |
| `npm.cmd run sync:qa --workspace mobile` | Exit 0 |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; 309 Tasks |
| `adb install -r` | Exit 0; `Success` |

Finales APK:

- Version: 45.2 (47)
- Groesse: 54.485.512 Bytes
- SHA-256:
  `6E38D5364A55A33402A2182BC5DC25AFF0DE9BD3ABF06AE60B99799B3FB0CB68`
- Samsung-Start: PASS
- Root-Tab-Touch: 5/5 PASS
- Crash/ANR/ungefangener TypeError: 0/0/0

Evidenz:
`docs/kryvio-wow/evidence/preview-remaining-blockers-2026-07-27/`.

Detailbericht:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md).
