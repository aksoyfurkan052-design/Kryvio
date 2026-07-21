# Kryvio - Test Evidence

Stand: 2026-07-21

## Testumgebung

- Projektwurzel: `C:\Users\aksoy\Downloads\kryvio-v24-adaptive-i18n\kryvio-v24-adaptive-i18n`
- Betriebssystem: Windows, PowerShell
- Android-Geraet: Samsung SM-S931B, ADB `RFCY30S2LDW`
- Paket: `com.kryvio.app`, installierte Version 45.1, Code 46
- Runtime: physische Android-App plus Chrome DevTools Protocol fuer kontrollierte WebView-Zustaende
- Web: Next Production Build und Production HTTP Smokes
- Keine produktiven Datenmutationen im visuellen Audit: kein Meal Save/Delete, kein Check-in Submit, kein Workout Start/Finish, kein Kauf, kein Logout, kein Account Delete.

## Baseline-Kommandos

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

Die neue Migration wurde nicht remote angewendet, es erfolgte keine Production-Promotion und kein Google-Play-Formular wurde eingereicht. Das Samsung ist nicht verbunden; APK-Installation, Legal-/Privacy-Runtime, Reauth-Delete, Zwei-Account-Isolation und physische Offline-Legalansicht sind daher nicht als bestanden markiert. Die Texte bleiben ausdruecklich Drafts bis Betreiberangaben, Rechtsgrundlagen, Aufbewahrungsfristen, Processor-Vertraege und fachliche Legal-Pruefung abgeschlossen sind.
