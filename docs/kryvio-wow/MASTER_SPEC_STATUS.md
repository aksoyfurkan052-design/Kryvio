# Kryvio WOW - Master Spec Status

Stand: 2026-07-29

Diese Datei ist die zentrale Fortschrittswahrheit fuer den zwoelfteiligen WOW-Overhaul. Ein sichtbarer Screen, ein vorhandener API-Handler oder ein bestandener Build gilt nicht automatisch als end-to-end fertig.

## Aktuelle Release-Wahrheit

Kanonische Quellen:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md)
und
[COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md](./COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md).

| Gate | Aktueller Status |
| --- | --- |
| Food Scan | **PASS** |
| Mutating Offline Replay | **PASS** |
| Safe Day Rollover | **PASS** |
| Produktive reversible Coach-Action - Code | **PASS** |
| Produktive Coach-Action - Preview Apply/Undo | **PASS** |
| Produktive Coach-Action - QA-A/B-Isolation | **PASS** |
| Vollstaendige Regression | **151/151 Testdateien, 750/750 Tests** |
| Android-Artefakt | **45.2 (47)**, 54.533.706 Bytes |
| SHA-256 | `10B6108A22B4885BFE3C66F3CEE5371F560420F1D98AC4B7F6EDACCC3FC3E043` |
| Samsung-Installation | **PASS** |
| Coach Home | **PASS** |
| Root-Tabs | **5/5 PASS** |
| Crash / ANR / ungefangener TypeError | **0 / 0 / 0** |

Die drei vorherigen Preview-Blocker und der produktive reversible
Coach-Action-Golden-Path sind geschlossen. Offen bleiben:

1. der nur mit eigener Owner-Freigabe zulaessige QA Account Delete;
2. Google Play Internal Testing;
3. externe Legal- und Betreiberfreigaben.

Aktueller Coach-Block:

- Action: `adjust_calorie_target`;
- serverautoritativ, account- und environmentgebunden;
- maximal 75 kcal, nur bei gueltiger canonical Product Truth;
- explizites Confirm, kein optimistischer Erfolg;
- transaktionales Apply und konfliktsicheres Undo;
- Migration ausschliesslich auf `Kryvio Preview` angewendet, SHA-256
  `EAFF62F7A038B65C6EAA5037805B8444A83352037FDC2FA4E997AED4D5DAAC32`;
- Apply/Reload/Replay/Undo/Reload/Replay und QA-A/B-Isolation bestanden;
- Result-Version 2, exakter Ausgangswert nach Undo und vollstaendiger
  Fixture-Cleanup;
- Production unveraendert; kein Deployment, kein Commit und kein Push.

**Release-Urteil: NOT READY - BLOCKERS REMAIN.**

Abweichende Testzahlen, APK-Hashes oder Blockerangaben in der nachfolgenden
Fortschrittschronik sind historische Momentaufnahmen und nicht die aktuelle
Release-Wahrheit.

## Historischer Zwischenstand vor Abschluss der drei Preview-Blocker

- **Aktueller Review-Gate:** Preview Golden Paths und verbleibende externe
  Release-Gates fuer das isolierte Projekt `Kryvio Preview`.
- **Meilenstein:** 137/137 Testdateien und 665/665 Tests sind gruen.
  Typecheck, ESLint, Next.js, Mobile Vite, Capacitor Sync und Android Debug
  sind bestanden. Das exakte APK ist auf dem Samsung SM-S931B installiert.
  Nutrition-/Barcode-Persistenz, Workout Process-Death-Restore und Finish,
  Offline Cached Start/Reconnect sowie der physische Accountwechsel A -> B
  sind gegen Preview belegt. Das finale APK besteht 50/50 Root-Tab-Wechsel.
- **Historische Membership-Evidenz:** Der Membership-Micro-Polish-Build
  `48982F46748F651700544156863910C94264E2399AA8AE4D92011A159FF6BD9B`,
  der vorherige Final-Hierarchy-Build mit SHA-256
  `43CF915B8408F62C51790E541409CB6820D41A8F51FFD5CC96EEE570A11AB98E`
  und das zuvor installierte Premium-Baseline-APK mit SHA-256
  `9284C213C199F587E4ED4001BC6EF038AF847437E45774458114A4D6B24C6FC4`
  bleiben getrennt und gelten nicht als aktuelles Golden-Path-Artefakt.
- **Release-Urteil:** **NOT READY - BLOCKERS REMAIN.** Preview, CLI, Web,
  Mobile QA und Auth sind isoliert und die sieben QA-Variablen liegen
  vollstaendig in einer ignorierten Datei. Die 36 lokalen und 35
  Production-History-Eintraege wurden reconciliiert. Die freigegebene
  Baseline, Legal, Usage und Workout-Verifikation wurden ausschliesslich auf
  Preview angewendet. Katalog, RLS, Grants, Storage und die kritischen QA-A/B-
  Vertraege sind bestanden. Food Scan ist durch den Provider blockiert;
  mutierendes Offline Replay, sicherer Day-Rollover, QA Delete, Google Play
  und externe Legal-Pruefung bleiben offen.
- **Naechste exakte Aktion:** Food-Scan-Provider in Preview reparieren und den
  synthetischen Scan bis Confirm/Reload wiederholen; danach eine unterstuetzte
  Offline-Mutation mit A/B-Queue-Isolation und einen sicheren Test-Clock-
  Day-Rollover ausfuehren. QA Delete benoetigt weiterhin eine eigene
  Freigabe. Commit, Push, Deployment, Production-Migration und Store-Aktion
  bleiben ausgeschlossen.

## Abgeschlossene Aufgaben

- [x] Projektwurzel und fehlende Git-Metadaten verifiziert; vorhandene `AGENTS.md` gelesen und befolgt
- [x] Framework, Routing, State, Storage, APIs, Supabase, AI, Health, Billing, Tests und CI inventarisiert
- [x] Baseline fuer Lint, TypeScript, Unit-Tests, Next, Mobile, Capacitor und Android erstellt
- [x] Physisches Samsung SM-S931B mit installierter App 45.1 / Code 46 geprueft
- [x] Today, Nutrition, Training, Recovery, Coach, Account, Settings und Membership live geprueft
- [x] Quick Add, AI Food Scan, Barcode, globale Food-Suche, Body Map, Plan-Builder, Devices und Supplements geprueft
- [x] Health Connect manuell synchronisiert; reale Signaldiagnose dokumentiert
- [x] Coach-Textantwort und Coach-Foto-Fallback live ausgefuehrt
- [x] 100-g- auf 200-g-Barcodeskalierung ohne Speichern verifiziert
- [x] grosse Systemschrift, 320x568-WebView-Simulation, Tastatur und Provider-Offlinefall geprueft
- [x] Screen-, Flow-, Feature-, Scorecard-, Blocker- und Evidenzdokumente erstellt
- [x] 37 Screens in zwei Matrizen, 36 kritische Flows, 39 Features und 42 Scorecard-Bereiche vollstaendig gezaehlt
- [x] Alle lokalen Markdown-Links der Audit-Dokumentation erfolgreich aufgeloest
- [x] Keine Mahlzeit, kein Check-in, kein Workout, kein Kauf und keine Accountmutation gespeichert
- [x] Offline-Operationen auf Nutzer, API-Environment und Supabase-Projekt gebunden
- [x] Legacy-Queue ohne Owner verworfen statt in einen Account zu migrieren
- [x] Health-/Weight-Retry in accountgebundenes Android-Keystore-Storage verschoben; kein unsicherer Fallback
- [x] Atomaren Native-Logout mit sofortiger Memory-Invalidierung und best-effort Gesamtbereinigung implementiert
- [x] Web-Logout bereinigt nutzerbezogene Provider-Caches und faellt bei globalem Sign-out lokal zurueck
- [x] Persistenz- und Netzwerkseiteneffekte aus dem zentralen React-State-Updater entfernt
- [x] Account-/Environment-Isolation, Restart, Idempotenz, Legacy-Discard und Logout-Cleanup automatisiert getestet
- [x] Neue Debug-APK gebaut: 55.424.660 Bytes, SHA-256 `D6E79AD9C7BE1D3D04E75567EE9191F318CF0435BC8AE0FA5A944F6A4A63457E`
- [x] Neue Debug-APK per `adb install -r` installiert; bestehende App-Daten erhalten
- [x] Physischer Android-Kaltstart in 561 ms; keine `FATAL EXCEPTION` und kein ANR im kontrollierten Startfenster
- [x] Canonical `ProductTruthSnapshot` und `BootstrapPayloadV8` in Core/API eingefuehrt
- [x] Bootstrap waehlt heutige Recovery-, Check-in- und Decision-Daten exakt nach `date_key`
- [x] Per-Signal-Health-Permissions werden korrekt aus JSON-Status gemappt
- [x] Web und Android konsumieren zuerst `truth`; V7-Felder bleiben nur fuer Kompatibilitaet
- [x] Intelligence-Snapshot liefert Plan Adjustments an den Bootstrap
- [x] 272/272 Tests nach Teil 3 bestanden; Lint, TypeScript, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Debug-APK nach Teil 3 gebaut: 55.424.660 Bytes, SHA-256 `CB51D211C7B68E854193C73E07BEBFBA7F4CA2E801CE8AB8183F494067053975`
- [x] Debug-APK per `adb install -r` auf Samsung SM-S931B installiert; `lastUpdateTime=2026-07-19 15:35:43`
- [x] Physischer Launch nach Teil 3 mit laufendem Prozess `com.kryvio.app`; kein Crash/ANR im Logfenster; Screenshot `artifacts/android-v47-launch-pull.png`
- [x] Locale-Aufloesung auf `selected -> profile -> storage -> English` vereinheitlicht; Browser-/Geraete-Locale erzwingt kein Deutsch
- [x] Gemeinsamen zeitzonenbewussten `DayContext` inklusive DST-, Mitternachts- und Timezone-Change-Tests eingefuehrt
- [x] Meal, Workout, Check-in, Health Sync und Supplement Log auf denselben idempotenten Live-Replan-Vertrag gefuehrt; Weight verwendet den separaten Intelligence-Refresh
- [x] V7-Kompatibilitaet und Sunset-Gate dokumentiert; V8 `truth` bleibt canonical
- [x] Foundation-APK 55.424.660 Bytes, SHA-256 `833844C70EB95B7CE0556E7925A2AC4EE9BA0294003C8BF7EC5217917C157C51`, auf Samsung installiert
- [x] Today, Nutrition, Training, Recovery und Coach per WebView-DOM-Navigation geprueft; keine API-Fehler, Netzwerkabbrueche oder Runtime-Ausnahmen
- [x] Temporare Vercel-QA-Lockerung nach dem Smoke-Test auf `all_except_custom_domains` zurueckgesetzt, QA-Bypass widerrufen und Alias entfernt
- [x] Semantische Part-4-Tokens und gemeinsame Foundation-Komponenten fuer Web und Android eingefuehrt
- [x] Root- und Detail-Topbars sowie exakte Fuenf-Tab-Navigation in Web- und Native-Shell vereinheitlicht
- [x] Gemeinsame Overlay-Basis und deterministische Android-Back-Prioritaet eingefuehrt
- [x] Foundation-, Quick-Add-, Auth-, Sync-, Onboarding-, Diagramm- und Legal-Copy als DE/EN/TR-Datensaetze strukturiert
- [x] Reduced Motion, zugreifbare Chart-Zusammenfassungen und semantische Native-Haptics implementiert
- [x] Drei reversible interne Brand-Konzepte erzeugt und dokumentiert; Production-Icon blieb unveraendert
- [x] Part-4-Dokumente fuer Accessibility, i18n, Navigation und Motion erstellt
- [x] Viewport-basierte Schriftgroessen aus Web- und Native-Foundation entfernt; feste mobile Rollen und kontrollierte Desktop-Stufen eingefuehrt
- [x] Finale Part-4-APK auf Samsung installiert; Root-Tabs, Quick Add, Account, Check-in und Overlay-Back physisch geprueft
- [x] Schriftfaktor 1.3 und 1.5 sowie deaktivierte Systemanimationen physisch geprueft und anschliessend zurueckgesetzt
- [x] Identischen Today-Vorher-/Nachher-Vergleich und Root-Screen-Contact-Sheet visuell abgenommen
- [x] Gemeinsames Teil-5-View-Model fuer Morning Briefing, Today und Recovery aus `BootstrapPayloadV8.truth` eingefuehrt
- [x] Briefing-Trigger und accountgebundene Receipts fuer Day Key, Recommendation-/Briefing-Version, gesehen, uebersprungen und optionale Frage implementiert
- [x] Briefing zeigt nur reale Preparation Steps, maximal eine Frage und genau eine Decision; es bleibt jederzeit ueberspringbar
- [x] Today auf eine Decision, kompakte Readiness, Tagesplan-Rows, priorisierte Signale und progressive Evidence reduziert
- [x] Recovery meaning-first aufgebaut und auf maximal vier zentral gerankte Treiber begrenzt
- [x] Recommendation, Evidence, Readiness und Confidence zwischen Today und Recovery konsistent gemacht; kein 100-Prozent-Confidence-State
- [x] Permission Coverage, Data Availability, verwendete Signale, Freshness und Sync getrennt dargestellt
- [x] Prepared Activity und Plan Update auf reale Plan-/Recommendation-Ereignisse begrenzt
- [x] Teil-5-Copy in DE/EN/TR, Reduced Motion, semantischer Plan-Update-Status und privacy-safe Analytics-Vertrag implementiert
- [x] Teil-5-Code-Gate mit 81/81 Testdateien, 354/354 Tests, TypeScript, ESLint, Web-, Mobile-, Capacitor- und Android-Build abgeschlossen
- [x] Teil-5-Debug-APK gebaut: 52,86 MB, SHA-256 `5EEAD02D13BD291B51A87DEFEC5895F128F3F6719FE7CB241AE176C6FDCCEB11`
- [x] Teil-5-Debug-APK per `adb install -r` auf Samsung SM-S931B installiert; bestehende App-Daten erhalten
- [x] Kaltstart mit `LaunchState COLD`, `TotalTime 505 ms`, aktivem Prozess und ohne Crash/ANR im kontrollierten Startfenster
- [x] Kompakten gueltige-Session-Datenfehler physisch erfasst und Bootstrap-Retry per WebView-CDP reproduziert
- [x] Getesteten Shadow-Build `dpl_7xCRCREDrc83hKbV6xgmsWvjuH4d` kontrolliert als Stable-Deployment `dpl_BZazqJX6DqJUivaVF86HeBU87gXL` promoviert; Rollback-Ziel `dpl_6U7f381BK27LmAvLhKmjLrPf3Xhp` dokumentiert
- [x] Stable Native-CORS fuer `capacitor://localhost` und `https://localhost` mit allen erforderlichen Headern einschliesslich `X-Kryvio-Timezone` belegt
- [x] Authentifizierten Stable-Bootstrap ohne Client-Wrapper auf Samsung in `Europe/Istanbul` belegt
- [x] Morning Briefing mit korrekter Tageszeit, Nutzername, echten Preparation Steps, maximal einer Frage, Skip und direkter Decision physisch belegt
- [x] Today mit genau einer Decision, einer Primary Action, kompakter Readiness und sichtbaren Tagesplan-Rows physisch belegt
- [x] Authentifizierten Same-Viewport-Today-Vorher-/Nachher-Vergleich unter `artifacts/kryvio-wow-part-05/samsung/today-before-after-stable.png` erstellt
- [x] Current-Day-Health-Sync korrigiert: der Server berechnet den aktuellen lokalen Tag statt einen historischen Upload-Tag zu verwenden
- [x] Finale Reparatur-APK installiert und kalt gestartet; Briefing bleibt nach echtem Skip und 25-Sekunden-Cold-Relaunch geschlossen
- [x] Explizites Briefing, korrigierte Recovery, Evidence Sheet und Android Back physisch belegt
- [x] Technische Quellenkennungen in Today und Evidence zentral nach DE/EN/TR lokalisiert; `meal_log`, `health_connect` und `manual` erscheinen nicht mehr als Roh-IDs
- [x] Teil-5-Today bei Schriftfaktor 1.3 ohne horizontalen Overflow belegt; Systemschrift danach auf 1.0 zurueckgesetzt
- [x] Briefing-Repeat nach Skip korrigiert: ein lediglich neu erzeugter Weekly-Review-Zeitstempel oeffnet das Briefing nicht erneut
- [x] Brand-Metadaten auf `Kryvio` bereinigt; `Kryvio AI Coach OS` bleibt nur als explizit historische Evidenz in alten Nachweisen erhalten
- [x] Gemeinsamen Readiness Meter fuer Today, Recovery, Morning Briefing, Evidence, Coach Preview und Legacy-Fallbacks implementiert
- [x] Midpoint-Fallback entfernt: Range-only erzeugt weder einen Score noch einen Analytics-Trendpunkt
- [x] Readiness-Zustaende fuer exakten Score, Range-only, unavailable, Missing HRV, stale, Confidence, Trend und DE/EN/TR getestet
- [x] Readiness-Regressionsgate mit 84/84 Testdateien und 372/372 Tests sowie TypeScript, ESLint, Web-, Mobile-, Capacitor- und Android-Build abgeschlossen
- [x] Neue Readiness-Debug-APK gebaut: 55.424.660 Bytes, SHA-256 `942D9F17C3616DE24BAD0C52064747B23BC1B91C8FC8AFA0A0A46C853F935B86`
- [x] Gemeinsame versionierte DE-/EN-/TR-Legalquelle fuer Web und offline mobile Nutzung eingefuehrt
- [x] Public/Paid-Release-Gate fuer fehlende Betreiberangaben und serverseitige Processor-Erkennung eingefuehrt
- [x] Versionierte Legal-Acceptance mit Locale, Quelle, Zeitpunkt und Dokument-Hash atomar ueber eine service-only Datenbankfunktion implementiert
- [x] Analytics-Opt-in, Property-Allowlist und serverseitige Plan-/Range-Pruefung implementiert
- [x] Privacy Export auf Schema V2 und die relevanten Nutzer-, Intelligence- und Legal-Tabellen erweitert; Secrets werden redigiert
- [x] Account-Loeschung mit frischer Reauth, privaten Feedback-Artefakten und Auth-Identity-Cleanup gehaertet
- [x] Legal-/Privacy-/Google-Play-/Protection-Draft-Paket unter `docs/kryvio-legal/` erstellt
- [x] Legal-/Protection-Regressionsgate mit 92/92 Testdateien und 397/397 Tests sowie TypeScript, ESLint, Web-, Mobile-, Capacitor- und Android-Build abgeschlossen
- [x] Alten React-Hook-Dependency-Hinweis im Web-Session-Bootstrap durch stabile Callbacks beseitigt
- [x] Production-Dependency-Audit: 0 bekannte Schwachstellen
- [x] Legal-/Protection-Debug-APK gebaut: 55.424.660 Bytes, SHA-256 `780428BE8F6E9AD1E27EA303AC98150DFEFE0016A8198C2C9796C03681A980D9`
- [x] Free-/Pro-/Ultra-Capabilities, Food-Scan-Policies, Analytics-Ranges, Coach-Gates und Downgrade-Vertrag zentralisiert
- [x] Subscription-Regression mit 98/98 Testdateien und 435/435 Tests sowie TypeScript, ESLint, Web-, Mobile-, Capacitor- und Android-Build abgeschlossen
- [x] Finale Subscription-APK 54.590.772 Bytes, SHA-256 `A9D30FC2643F6F4AB16C0A34023360FE1C08D310DDCAF83491808D9A9FE041FE`, auf Samsung installiert
- [x] Membership, Fair Use, Coach und Recovery Analytics 7/30/90 physisch geprueft; Fair-Use-Titel und Android-Back-Rueckkehr bestanden

## Offene Aufgaben

- [ ] P0-Abnahme: Zwei-Account-E2E mit pending Queue und absichtlich fehlschlagendem Cleanup auf physischem Android
- [ ] P0-Abnahme: Supplement-Notification-Cleanup und Health-/Weight-Retry nach Logout auf physischem Android
- [ ] P0-Abnahme: Account-Delete-Cleanup mit dediziertem loeschbarem QA-Konto
- [ ] P1: Fresh-account Golden Path auf Web und Android
- [ ] P1: echtes Food-Foto bis bestaetigte Mahlzeit und Live Replan
- [ ] P1: Workout Start, Satz, Pause, Neustart, Restore und Finish auf realem Geraet
- [ ] P1: Coach-Action bestaetigen, anwenden, persistieren und wieder laden
- [ ] P1: Partial/Revoked Health Permissions und Zeitzonenwechsel
- [ ] P1: Accountwechsel mit pending Queue als Zwei-Account-E2E
- [ ] P1: Play Billing Internal Testing und Stripe-Testmatrix
- [ ] P1: Privacy-Export-V2 und Delete-Cleanup nach Preview-Migration mit zwei dedizierten QA-Konten end-to-end pruefen; lokaler Code und automatisierte Vertraege sind gruen
- [ ] P1: TalkBack, Reduced Motion und grosse Schrift fuer alle Kernflows
- [ ] P1: DE/EN/TR Runtime-Persistenz ueber Reload, Logout und Google-Callback mit dedizierten QA-Profilen
- [ ] P1: physischer Zeitzonenwechsel ueber Mitternacht mit kontrolliertem QA-Datensatz
- [x] P1: finale Reparatur-APK installieren und Briefing-Skip/Relaunch, explizites Oeffnen, korrigierte Recovery, Evidence und Android Back physisch nachpruefen
- [ ] P1: kontrollierte Offline-/no-Health-/stale-Zustaende, Notification-Einstieg, TalkBack sowie Schriftfaktor 1.5 fuer Teil 5 physisch pruefen; Missing HRV, reale stale-Signale und Schriftfaktor 1.3 sind belegt
- [ ] P1: exakte Pixel-/Scrollmetriken fuer Today und Recovery erfassen; Same-Viewport-Today-Evidenz existiert bereits
- [x] P1: aktuellen kombinierten Readiness-/Subscription-Build installieren; Today-/Recovery-Meter und Missing HRV physisch erfassen
- [ ] P1: kontrollierte Readiness-Zustandsmatrix fuer Range-only, stale, offline, Grossschrift 1.5 und TalkBack physisch erfassen
- [x] `20260721210000_subscription_usage_policy.sql` auf Preview angewendet;
  Request-Idempotenz, A/B-Isolation und Client-Deny remote bestanden
- [ ] P1: Free-/Pro-/Ultra-Quota-Grenzen und Day-Key-Rollover mit dedizierten
  QA-Konten pruefen
- [ ] Extern: finale Betreiberangaben, Legal-Review, Supportprozess und Release-Signatur

## Letzte Kommandos und Ergebnisse

| Kommando | Ergebnis |
| --- | --- |
| `npm.cmd run lint` | Exit 0; 12.153 s; 0 Fehler, 19 Warnungen |
| `npm.cmd run typecheck` | Exit 0; 9.251 s |
| `npm.cmd test` | Exit 0; 60/60 Dateien, 247/247 Tests; 5.655 s Wrapper |
| `npm.cmd run build` | Exit 0; 48 Seiten; 68.192 s |
| `npm.cmd run build --workspace mobile` | Exit 0; 304 Module; 14.303 s |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets |
| `npx.cmd cap sync android` | Exit 0; 7 Plugins |
| `mobile/android/gradlew.bat assembleDebug` | Exit 0; APK 55,424,660 Bytes |
| `mobile/android/gradlew.bat bundleRelease` | Exit 0; AAB 35,681,245 Bytes, nicht release-signiert |
| `npm.cmd audit --omit=dev --json` | 0 bekannte Production-Schwachstellen |
| P0-Fokustests | Exit 0; 5 Dateien, 18 Tests |
| `npm.cmd test` nach P0 | Exit 0; 65/65 Dateien, 265/265 Tests |
| `npm.cmd run lint -- --quiet` nach P0 | Exit 0; keine ESLint-Fehler |
| `npm.cmd run typecheck` nach P0 | Exit 0 |
| `npm.cmd run build` nach P0 | Exit 0; Next 15.5.19, 48 Seiten; ein bekannter Hook-Warnhinweis |
| `npm.cmd run build --workspace mobile` nach P0 | Exit 0; 309 Module; groesster Chunk unter 500 KB |
| `npx.cmd cap sync android` nach P0 | Exit 0; 7 Plugins |
| `mobile/android/gradlew.bat assembleDebug` nach P0 | Exit 0; APK 55.424.660 Bytes |
| `npm.cmd test` nach Teil 3 | Exit 0; 66/66 Dateien, 272/272 Tests |
| `npm.cmd run lint -- --quiet` nach Teil 3 | Exit 0; keine ESLint-Fehler |
| `npm.cmd run typecheck` nach Teil 3 | Exit 0 |
| `npm.cmd run build` nach Teil 3 | Exit 0; Next 15.5.19, 48 Seiten; bekannter Hook-Warnhinweis |
| `npm.cmd run build --workspace mobile` nach Teil 3 | Exit 0; 310 Module; groesster Chunk 326.29 KB |
| `npx.cmd cap sync android` nach Teil 3 | Exit 0; 7 Plugins |
| `mobile/android/gradlew.bat assembleDebug` nach Teil 3 | Exit 0; APK 55.424.660 Bytes; SHA-256 `CB51D211C7B68E854193C73E07BEBFBA7F4CA2E801CE8AB8183F494067053975` |
| `adb install -r app-debug.apk` nach Teil 3 | Exit 0; `Success`; bestehende App-Daten erhalten |
| `adb shell am start -n com.kryvio.app/.MainActivity` nach Teil 3 | Exit 0; Prozess `24295`; WebView gerendert; kein Crash im kontrollierten Logfenster |
| Foundation-Fokustests | Exit 0; 6 Dateien, 32/32 Tests |
| `npm.cmd test` nach Foundation | Exit 0; 70/70 Dateien, 297/297 Tests; Vitest 4.69 s |
| `npm.cmd run typecheck` nach Foundation | Exit 0; 12.333 s |
| `npm.cmd run lint -- --quiet` nach Foundation | Exit 0; 15.506 s; keine ESLint-Fehler |
| `npm.cmd run build` nach Foundation | Exit 0; Next 15.5.19, 48 Seiten; bekannter Hook-Warnhinweis |
| `npm.cmd run build --workspace mobile` nach Foundation | Exit 0; 313 Module; groesster JS-Chunk 328.42 KB |
| `mobile/android/gradlew.bat assembleDebug` nach Foundation | Exit 0; APK 55.424.660 Bytes; SHA-256 `833844C70EB95B7CE0556E7925A2AC4EE9BA0294003C8BF7EC5217917C157C51` |
| `adb install -r` und Cold Start nach Foundation | Exit 0; `Success`; `TotalTime 399 ms`; fuenf Root-Tabs ohne API-/Runtime-Fehler |
| Dokument-Matrix-Validierung | 74 Screenzeilen, 72 Flowzeilen, 78 Featurezeilen und 42 Scorezeilen wie erwartet |
| Markdown-Link-Validierung | 0 defekte lokale Links unter `docs/kryvio-wow` |
| Part-4-Fokustests | Exit 0; 6 Dateien, 21/21 Tests |
| `npm.cmd test` nach finaler Part-4-Abnahme | Exit 0; 76/76 Dateien, 318/318 Tests; Vitest 2.86 s |
| `npm.cmd run typecheck` nach Part 4 | Exit 0 |
| `npm.cmd run lint -- --quiet` nach Part 4 | Exit 0; keine ESLint-Fehler |
| `npm.cmd run build` nach Part 4 | Exit 0; Next 15.5.19, 48 Seiten; bekannter Hook-Hinweis |
| `npm.cmd run build --workspace mobile` nach Part 4 | Exit 0; 322 Module; groesster JS-Chunk 344.57 kB |
| Capacitor-Sync nach Part 4 | Exit 0; 107 Assets, sieben Android-Plugins |
| `mobile/android/gradlew.bat assembleDebug` nach finaler Part-4-Abnahme | Exit 0; APK 55.424.660 Bytes; SHA-256 `6E3BF14BFF4F2ED8A35A0E5C0E3BC5C0BFA6DDE63DB912306AEE6DDCE42D2414` |
| `adb install -r` und finaler Cold Start | Exit 0; `Success`; `LaunchState COLD`; `TotalTime 426 ms` |
| Physische Part-4-Abnahme | Root 5/5, Quick Add, Account, Check-in, Plan-Editor und Coach-Foto-Overlay; Android Back schliesst jeweils zuerst den sichtbaren Layer |
| Grossschrift/Reduced Motion | Schriftfaktor 1.3 und 1.5 ohne abgeschnittene Root-Labels; Systemanimationen 0 mit unterdrueckten CSS-Dauern; Werte danach auf 1.0/0.5 zurueckgesetzt |
| Teil-5-Fokustests | Exit 0; Briefing-, Daily-Intelligence-, Recovery-, State- und Bootstrap-Vertraege gruen |
| `npm.cmd test` nach Teil 5 | Exit 0; 81/81 Testdateien, 354/354 Tests; Vitest 5.76 s |
| `npm.cmd run typecheck` nach Teil 5 | Exit 0; 9.1 s |
| `npm.cmd run lint -- --quiet` nach Teil 5 | Exit 0; 11.4 s; keine ESLint-Fehler |
| `npm.cmd run build` nach Teil 5 | Exit 0; 39.8 s; Next 15.5.19, 48 Seiten; nur bekannter Hook-Hinweis in `FitCoreProvider` |
| `npm.cmd run build --workspace mobile` nach Teil 5 | Exit 0; 330 Module; groesster JS-Chunk 371.92 kB |
| `npm.cmd run sync --workspace mobile` nach Teil 5 | Exit 0; 107 Assets; sieben Android-Plugins; iOS-SPM-Warnung fuer Barcode-Plugin |
| `mobile/android/gradlew.bat assembleDebug` nach Teil 5 | Exit 0 mit Android-Studio-JBR; APK 52,86 MB; SHA-256 `5EEAD02D13BD291B51A87DEFEC5895F128F3F6719FE7CB241AE176C6FDCCEB11` |
| Historischer lokaler Teil-5-Preview vom 2026-07-20 | `http://localhost:3000`; HTTP 200; damaliger Titel `Kryvio AI Coach OS`; aktuelle Metadata verwendet `Kryvio` |
| `adb install -r` nach Teil 5 | Exit 0; `Success`; App-Daten erhalten; `lastUpdateTime=2026-07-20 22:49:03` |
| Samsung-Kaltstart nach Teil 5 | Exit 0; `LaunchState COLD`; `TotalTime 505 ms`; PID 29429; kein Crash/ANR |
| Teil-5-Bootstrap-Retry | reproduzierbar blockiert; CORS `HeaderDisallowedByPreflightResponse` fuer `x-kryvio-timezone`; kompakter gueltige-Session-Fehler bleibt bedienbar |
| Stable-Promotion | Shadow `dpl_7xCRCREDrc83hKbV6xgmsWvjuH4d` -> Production `dpl_BZazqJX6DqJUivaVF86HeBU87gXL`; Stable Alias Ready; Rollback `dpl_6U7f381BK27LmAvLhKmjLrPf3Xhp` |
| Stable Native-CORS | HTTP 204 fuer `capacitor://localhost` und `https://localhost`; alle sieben angeforderten Header erlaubt |
| Physischer Stable-Smoke | Authentifiziertes Briefing und Today ohne Wrapper; kein CORS-Fehler, kein Crash/ANR im kontrollierten Fenster |
| Finale Teil-5-Regression | Exit 0; 83/83 Testdateien, 360/360 Tests; TypeScript und ESLint gruen |
| Finale Web-/Mobile-Builds | Next 15.5.19 mit 48 Seiten; Mobile 331 Module, groesster Product-UI-Chunk 375.63 kB; Capacitor 107 Assets/7 Android-Plugins |
| Finaler Android-Debug-Build | Exit 0; 55.424.660 Bytes; SHA-256 `3645B301084206AD545EE4015EC735528F3EFEEDF77EC597BAD0CBB1BF0CC85C`; Installation `Success`, `lastUpdateTime=2026-07-21 11:46:15` |
| Finale Samsung-Abnahme | Cold Start 352 ms; Skip/Relaunch 25 s ohne Reopen; explizites Briefing; Recovery 72-94 mit einem verwendeten Signal; Evidence mit lokalisierter Quelle `Meal log`; Android Back schliesst Sheet |
| Readiness-Meter-Regression | Exit 0; 84/84 Testdateien, 372/372 Tests; TypeScript, ESLint, Next- und Mobile-Build gruen |
| Readiness Android-Artefakt | Exit 0; 55.424.660 Bytes; SHA-256 `942D9F17C3616DE24BAD0C52064747B23BC1B91C8FC8AFA0A0A46C853F935B86`; noch nicht installiert, weil Samsung getrennt ist |
| Premium Refinement Regression | Exit 0; 93/93 Testdateien, 405/405 Tests; TypeScript, ESLint und Next-Production-Build gruen |
| Premium Refinement Mobile/Android | Exit 0; 338 Mobile-Module, 107 synchronisierte Assets, Android Debug erfolgreich; APK SHA-256 `A6DB89CAA958D14DAF7AF17C183EBEB4B0A5AF6EA39C1085BDD8100AC9E14C4C` |
| Premium Refinement Visual QA | `/demo` fuer 360/390/1440 px sowie Reduced Motion gerendert; authentifizierte und physische App-Matrix mangels verbundenem Samsung offen |
| Subscription Architecture Regression | Exit 0; 98/98 Testdateien, 435/435 Tests; TypeScript, ESLint und Next-Production-Build gruen |
| Subscription Mobile/Android | Exit 0; 339 Mobile-Module, 107 synchronisierte Assets, Android Debug erfolgreich; groesster JS-Chunk 424,39 kB |
| Finale Subscription APK | 54.590.772 Bytes; SHA-256 `A9D30FC2643F6F4AB16C0A34023360FE1C08D310DDCAF83491808D9A9FE041FE`; `adb install -r` erfolgreich auf SM-S931B |
| Subscription Samsung QA | Today, Account, Membership, Fair Use, Coach und Recovery 7/30/90; Titel/Back-Fix bestanden; kein erkannter Kryvio-Runtimefehler |
| Morning Briefing Reveal Regression | Exit 0; 98/98 Testdateien, 445/445 Tests; TypeScript, ESLint und Next-Production-Build gruen |
| Morning Briefing Reveal Mobile/Android | Exit 0; 339 Mobile-Module; Capacitor Android/iOS/Web synchronisiert; Android `BUILD SUCCESSFUL in 3s` |
| Morning Briefing Reveal APK | 54.448.686 Bytes; SHA-256 `141A3388891E1DD09EC700C717FFCD767B590E0BA3C00908201D29A40B6DED09`; physische Installation offen, weil Samsung nicht angeschlossen |

## Buildstatus

- Web: **gruen**
- Mobile TypeScript/Vite: **gruen**
- Android Debug: **gruen**
- Android Release-Artefakt: **gelb**, Signaturkonfiguration fehlt
- iOS Runtime: **extern offen**, kein Mac/Testgeraet
- E2E-Gate: **rot**, keine automatisierte Browser-/Android-Suite

## Aktuelle Blocker

1. Die neue Account-Isolation ist automatisiert belegt, aber noch nicht mit zwei dedizierten Konten auf einem physischen Android-Geraet abgenommen.
2. Stable Production, Bootstrap und Reparatur-APK sind fuer Briefing-Repeat, Recovery, Evidence und Android Back freigeprueft. Kontrollierte Offline-/no-Health-Zustaende, TalkBack, Notification-Einstieg und die vollstaendige Accessibility-Matrix bleiben offen.
3. Externe Beta-Kernflows sind noch nicht vollstaendig bis Persistenz und Reload belegt.
4. Legal-Code und Release-Gate sind vorhanden; Production besitzt weiterhin keine final freigegebenen Betreiberangaben, Rechtsgrundlagen, Retention und fachlich geprueften Texte.
5. Membership-, Fair-Use- und Restore-Einstieg sind physisch sichtbar. Play Billing, echter Restore, Store-Produkte, RTDN, Pending, Grace Period und Account-Konflikt sind nicht im Internal Track belegt.
6. Die explizite Stable-Promotion ist abgeschlossen; offen bleibt nur die authentifizierte Vienna-/UTC-Matrix, weil beim finalen Token-Nachweis die USB-Verbindung getrennt war.

## Teile 2 bis 12

| Teil | Reviewbarer Meilenstein | Status |
| --- | --- | --- |
| 2 | Account-isolierte, verschluesselte Offline-/Sync-Foundation | Code und Tests abgeschlossen; physische Abnahme offen |
| 3 | Authoritative Bootstrap, reiner State und eindeutiger Live Replan | Code-Gate abgeschlossen; Golden-Path-E2E offen |
| 4 | i18n-, Navigation-, Accessibility- und Designsystem-Konsolidierung | Abgeschlossen; Stable-Production-CORS-Gate geschlossen |
| 5 | Today und Recovery als konsistente Decision-Erfahrung | Reparatur-APK physisch bestanden fuer Briefing-Repeat, Today, Recovery, Evidence und Back; kontrollierte Offline-/Accessibility-Restmatrix offen |
| 6 | Nutrition, Suche, Barcode und Food Review end-to-end | Nicht begonnen |
| 7 | Food Vision und Coach Meal Review mit echtem Food-E2E | Nicht begonnen |
| 8 | Training OS inklusive Restore und kontrollierter Anpassung | Nicht begonnen |
| 9 | Action Coach, Evidence und bestaetigte Mutationen | Nicht begonnen |
| 10 | Account, Privacy Export/Delete, Devices und Supplements | Privacy-Codepass abgeschlossen; destruktive/two-account E2E sowie Devices/Supplements offen |
| 11 | Billing, Legal, Entitlements und Store-Release-Gates | Legal-/Protection-Codepass und Drafts abgeschlossen; Migration, Betreiberangaben, Review, Billing und Store-Abnahme offen |
| 12 | Automatisierte E2E-, Accessibility-, Performance- und Release-Abnahme | Nicht begonnen |

## Dokumente

- [Current State Audit](./CURRENT_STATE_AUDIT.md)
- [Screen Inventory](./SCREEN_INVENTORY.md)
- [Flow Matrix](./FLOW_MATRIX.md)
- [Feature Decision Matrix](./FEATURE_DECISION_MATRIX.md)
- [Initial Scorecard](./INITIAL_SCORECARD.md)
- [Release Blockers](./RELEASE_BLOCKERS.md)
- [External Blockers](./EXTERNAL_BLOCKERS.md)
- [Test Evidence](./TEST_EVIDENCE.md)
- [Visual QA](./VISUAL_QA.md)
- [Execution Plan](./EXECUTION_PLAN.md)
- [Information Architecture](./INFORMATION_ARCHITECTURE.md)
- [Data Trust](./DATA_TRUST.md)
- [Design System](./DESIGN_SYSTEM.md)
- [Brand System](./BRAND_SYSTEM.md)
- [Accessibility](./ACCESSIBILITY.md)
- [i18n und Terminologie](./I18N_TERMINOLOGY.md)
- [Navigation Contract](./NAVIGATION_CONTRACT.md)
- [Motion System](./MOTION_SYSTEM.md)
- [Experience System](./EXPERIENCE_SYSTEM.md)
- [Ultra Concierge](./ULTRA_CONCIERGE.md)
- [Morning Briefing Contract](./MORNING_BRIEFING.md)
- [Today Contract](./TODAY_CONTRACT.md)
- [Recovery Contract](./RECOVERY_CONTRACT.md)
- [Readiness Meter Contract](./READINESS_METER.md)
- [Premium UI/UX Refinement](./PREMIUM_REFINEMENT.md)
- [Plans and Entitlements](./PLAN_AND_ENTITLEMENTS.md)
- [Subscription Architecture](./SUBSCRIPTION_ARCHITECTURE.md)
- [Documentation Index](./DOCUMENTATION_INDEX.md)
- [Release Scorecard](./RELEASE_SCORECARD.md)
- [Legal, Privacy und App Protection Drafts](../kryvio-legal/README.md)

## Coach-Trust-Auslieferungsgrenze 2026-07-22

- Coach Web und Android konsumieren nun denselben canonical Daily-/Readiness-/Evidence-Vertrag wie Today und Recovery.
- Ein reiner `CoachExperienceViewModel`-Adapter uebernimmt Decision, Recommendation ID/Version, Readiness und Evidence ohne neue Berechnung.
- Range-only erzeugt keinen Score. Die sichtbare Confidence stammt nur aus canonical Evidence; numerische Provider-Confidence wird nicht als zweiter Status gerendert.
- Quick Questions senden direkt; synchrone In-flight-Refs blockieren Doppeltaps vor einem Re-Render.
- Strukturierte Antwort, Disclosure, echte Processing-, Offline-, Error- und Retry-Zustaende sind fuer Web und Android gemeinsam umgesetzt.
- Fokussierte Regression: 4 Testdateien, 39/39 Tests. Gesamtsuite: 100 Testdateien, 456/456 Tests.
- TypeScript, ESLint, Next 15.5.19, Mobile Vite, Capacitor Sync und Android Debug sind gruen.
- APK: 54.467.653 Bytes; SHA-256 `B1F81817F1D91D122750E9666BCC641736D8CA748CB4D5BAB49AD637C0A5092F`.
- Physische Samsung-Abnahme ist offen, weil laut Nutzer kein Telefon angeschlossen ist. `adb devices` lieferte keine Device-Zeile.
- Authentifizierte Chrome-Screenshots sind offen, weil die ChatGPT-Chrome-Erweiterung nach dem erlaubten Retry nicht erreichbar war. Keine visuelle Abnahme wurde vorgetaeuscht.
- Keine Product-Truth-, Recommendation-, Readiness-, Confidence-, Entitlement-, Provider- oder API-Vertragsaenderung; kein Deployment.

## Membership-Hierarchy-Auslieferungsgrenze 2026-07-22

- Web und Android verwenden gemeinsame Membership-Komponenten fuer Current Plan, Status, Capabilities, Vergleich, Prepared Activity, Storeangebote, Manage, Restore und Legal Links.
- Plan und aktueller Capability-Snapshot stammen primaer aus `BootstrapPayloadV8.truth`; Preise stammen ausschliesslich aus dem Billing-Katalog.
- Prepared Activity rendert nur bei Ultra, vorhandener Capability und mindestens einem realen canonical Event. Empty Activity erzeugt keinen Block.
- Vergleichsstruktur: Tracking, Analytics, Coach, Adaptation und Preparation. Fair Use steht direkt bei der Unlimited-Presentation.
- Fokussiert 24/24 Tests; gesamt 101 Testdateien und 464/464 Tests. TypeScript, ESLint, Next, Mobile, Capacitor und Android Debug sind gruen.
- APK: 54.644.677 Bytes; SHA-256 `CC0B8681530CE8FE64E3C02357331B7564B4F7BFA335E09CFB5099B227991159`.
- Physische Installation und neue Membership-Screenshots sind offen: ADB hatte kein Geraet; Chrome konnte nach dem erlaubten Retry nicht mit der ChatGPT Chrome Extension kommunizieren.
- Kein Deployment, keine Store-Aktion und keine Entitlement-, Billing-, Preis-, Usage- oder Fair-Use-Vertragsaenderung.

## Account-/Profile-Auslieferungsgrenze 2026-07-22

- Account Root und Profile verwenden gemeinsame Presentation-Komponenten fuer Header, Weight/Goal Summary, Sections und Account Rows.
- Der aktuelle Plan bleibt serverautoritativ; Mobile liest primaer aus `BootstrapPayloadV8.truth`. Keine Entitlement- oder Billinglogik wurde veraendert.
- Gewichtstrends werden nicht aus einem Einzelwert erfunden. Mindestens zwei echte Messungen im aktuellen Sieben-Tage-Fenster sind erforderlich.
- Systemzieltypen sind DE/EN/TR lokalisiert; nutzergenerierte Werte bleiben unveraendert.
- Export und Account-Loeschung bleiben sichtbar, erreichbar und ungegated. Die bestehenden Privacy- und Reauth-Vertraege wurden nicht geaendert.
- Fokussiert 8/8 Tests; gesamt 103 Testdateien und 472/472 Tests. TypeScript, ESLint, Next, Mobile, Capacitor und Android Debug sind gruen.
- APK: 54.467.834 Bytes; SHA-256 `766BF4259453363752ED49CEE5EBF750F1870E579DDE2C8B954DCD860300965E`.
- Physische Installation und Screenshots bleiben offen: ADB hatte kein Geraet; Chrome war geschlossen und die Extension-Native-Host-Registrierung nicht gueltig.
- Kein Deployment, keine Production-Promotion und keine Profil-, Gewichts-, Ziel-, Auth-, Delete-, Export- oder Billing-Vertragsaenderung.

## Devices-Trust-Auslieferungsgrenze 2026-07-22

- Web und Android verwenden ein gemeinsames Health-Trust-View-Model fuer Connection, Permission Coverage, Data Availability, Current Data, Decision Evidence, Freshness und Sync.
- Der Adapter konsumiert vorhandene `HealthSignalState`, native Read-Diagnostics und canonical Recommendation-Evidence; Health Reads, Product Truth, Readiness, Recovery, Permissions, Sync Backend und Datenbankvertraege bleiben unveraendert.
- Echte Phasen sind `preparing`, `requesting_permission`, `reading`, `processing`, `complete`, `partial`, `failed` und `offline`; es gibt keine Fake-Prozentwerte.
- Missing-Werte bleiben null und werden lokalisiert als nicht vorhanden dargestellt. Unknown technische Source IDs werden nicht an Nutzer ausgegeben.
- Fokussiert 25/25 Tests; gesamt 106 Testdateien und 497/497 Tests. TypeScript, ESLint, Next, Mobile, Capacitor und Android Debug sind gruen.
- APK: 54.607.082 Bytes; SHA-256 `FBDEF913F1995EFB131E082F079F893065A4A8D8FE3CF94335D3687306319518`.
- Physische Installation sowie current-/partial-/stale-Screenshots sind offen: `adb devices -l` lieferte keine Device-Zeile. Automatisierte Zustandsvertraege ersetzen diese visuelle Abnahme nicht.
- Kein Deployment, keine Production-Promotion und keine Health-, Permission-, Sync- oder Datenbank-Vertragsaenderung.

## Offline-/Cold-Error-Auslieferungsgrenze 2026-07-22

- Die bestehende Fehlerklassifikation bleibt unveraendert; Presentation unterscheidet Cold Offline, Timeout, Datenfehler, Auth-Fehler, gecachte stale Daten und erfolgreichen Reconnect.
- Cold States verwenden Safe-Area-Padding, eine kompakte obere Position, eine dominante Retry-Aktion und einen tertiaeren Accountwechsel. Gecachte Today-/Recovery-Daten bleiben sichtbar.
- Retry ist single-flight und busy-gesperrt. Ein Update-Hinweis entsteht nur nach erfolgreichem, realem Bootstrap-Refresh und nicht durch Timer oder simulierte Daten.
- Fokussiert 20/20 Tests; gesamt 115 Testdateien und 553/553 Tests. TypeScript, ESLint, Next, Mobile, Capacitor und Android Debug sind gruen.
- APK: 54.494.900 Bytes; SHA-256 `0DCC1B5065FD652891DB107C0CF3A3908B52B2A131B72D7C8BA9053E77E85BB7`.
- Die gerenderte Matrix belegt 360/390/412 CSS px, geringe Hoehe, Schriftfaktor 1.5 und Reduced Motion ohne horizontalen Overflow. Physische Samsung-Nachpruefung bleibt offen, weil das Telefon laut Nutzer nicht angeschlossen ist.
- Kein Deployment, keine Production-Promotion und keine Aenderung an Auth, Session, Offline Queue, Product Truth, Account-Isolation oder API-Vertraegen.

## Morning-Briefing-Physical-Motion-Gate 2026-07-22

- Der aktuelle kombinierte Stand ist lokal vollstaendig gruen. Briefing-fokussiert 55/55 Tests; gesamt 115 Testdateien und 553/553 Tests; TypeScript, ESLint, Next, Mobile, Capacitor und Android Debug bestanden.
- Branch `main`, HEAD `cb9c3d5e99489476cc07a00260143fe62ddebb0a`; der Arbeitsbaum bleibt mit 149 vorhandenen Aenderungen bewusst unveraendert und uncommitted.
- Zielartefakt: `com.kryvio.app`, Version Name 45.1, Version Code 46, 54.494.900 Bytes, SHA-256 `0DCC1B5065FD652891DB107C0CF3A3908B52B2A131B72D7C8BA9053E77E85BB7`.
- `adb devices -l` lieferte keine Device-Zeile. Installation, Device ID, Animatorwerte, Font Scale, Locale, 60-FPS-Video, TalkBack und Runtime-Log sind deshalb nicht physisch belegt.
- Full, Compact und Reduced Motion bleiben code- und automatisiert belegt. Update bleibt physisch zusaetzlich von einem echten `reopensBriefing=true`-Ereignis abhaengig; es wurde kein Fake-Event erzeugt.
- Ohne physische Aufnahme wurde keine der bestehenden Motion-Dauern veraendert und keine neue Briefing-Architektur eingefuehrt.

## Atomic-Runtime-Locale-Gate 2026-07-22

- Android verwendet einen unveraenderlichen Presentation-Locale-Snapshot; Web aktualisiert Settings und User-Locale atomar in einem Reducer-Commit.
- Daily Intelligence akzeptiert eine explizite `presentationLocale`. Today, Recovery, Coach und Membership rendern dadurch unmittelbar in der aktiven Locale, auch wenn Product Truth noch mit dem vorherigen Locale-Wert geladen wurde.
- Der Locale-Wechsel benoetigt keinen Bootstrap-Refetch. Persistierung bleibt accountgebunden und asynchron; Nutzerinhalte und externe Inhalte bleiben unveraendert.
- Ein React-Commit-Trace belegt EN -> DE -> TR -> EN ohne gemischte Systemcopy. Restart, OAuth und Logout/Login sind als Resolver-Vertraege abgedeckt.
- Fokussiert 42/42 Tests; gesamt 116 Testdateien und 561/561 Tests. TypeScript, ESLint, Next, Mobile, Capacitor und Android Debug sind gruen.
- APK: 54.521.841 Bytes; SHA-256 `D4C729D1232BC34AE9A19DC93A855F320EB44BD951DFE33F7294846499CE1A73`.
- Physische Samsung-Abnahme ist offen: ADB, Windows PnP und mDNS fanden kein Geraet. Kein 120-FPS- oder Frame-Perfect-Nachweis wurde behauptet.

## P0 Runtime Touch Fix 2026-07-23

- Root Navigation ist nach echter Android-WebView-Touch-Eingabe wieder
  bedienbar. Die Ursache war ein ungebundenes `requestAnimationFrame` im
  atomaren Root-Navigation-Scheduler, nicht Product Truth oder ein fachlicher
  Datenfluss.
- Der Fix ist mit einem Window-Receiver-Regressionstest, der kompletten
  Vitest-Suite sowie einem neu gebauten und auf Samsung installierten Debug-APK
  belegt.
- Der physische Test deckt alle Root-Tabs, Account-Back, Android-Back und
  Quick Add ab. Er schreibt keine persoenlichen Gesundheits- oder Trackingdaten.
- Aktuelle Today-, Nutrition- und Recovery-Screenshots aus dem Samsung-Lauf
  liegen unter `output/android/p0-touch-fix-2026-07-23/`.
- Details: [P0 Runtime Touch Audit](./P0_RUNTIME_TOUCH_AUDIT.md).

## P0 Reliability Recovery - aktuelle Wahrheit 2026-07-25

- Der Android-Touch-/Root-Navigation-P0 ist auf dem finalen installierten
  QA-Debug-Build physisch geschlossen: 50/50 Root-Uebergaenge, 0 Fehler.
- Route, aktiver Tab, Screen und Content Key waren bei jedem Uebergang
  atomar kohaerent; es blieb kein unsichtbarer Overlay-Layer aktiv.
- Morning Briefing, Quick Add und Account wurden mit trusted Android-Touches
  geoeffnet. Android Back schloss Fullscreen/Sheet beziehungsweise kehrte
  atomar zu Today zurueck.
- Action Single Flight, Barcode-Kamera-Handoff, Workout-Latest-Write und
  Check-in-Offline-Persistenz sind gehaertet und automatisiert belegt.
- 128/128 Testdateien und 619/619 Tests, Typecheck, ESLint, Next, Mobile,
  Capacitor und Android Debug sind gruen.
- Zehn gecachte Force-Stop-Kaltstarts zeigen TTFMC/Decision/Interactive im
  Median nach 229,1 ms; der Hintergrund-Bootstrap benoetigt median 2,80 s.
- Ein kontrollierter Offline-Kaltstart zeigt Cached Today und Decision. Nach
  Reconnect stellt der sichtbare Primary Retry Root Today und alle Tabs wieder
  her; der finale Status ist `reconnected`.
- Das finale APK ist installiert: 54.688.563 Bytes, SHA-256
  `F1C766063582693B7957FB10679BF970B3669C293A774E2AB7C4DBD59982C878`.
- Nicht-destruktive Owner-QA ist Go. Externe Multi-Account-Beta und Paid/Public
  Launch bleiben No-Go, bis mutierende Zwei-Account-E2E, Store Billing und
  externe Legal-Gates abgeschlossen sind.
- Details und nicht-sensitive Evidenz:
  [P0 Reliability Recovery](./P0_RELIABILITY_RECOVERY.md).

## Historische Premium Membership Visual Baseline 2026-07-26

- Dieser Abschnitt beschreibt das zuvor physisch gepruefte APK mit SHA-256
  `9284C213C199F587E4ED4001BC6EF038AF847437E45774458114A4D6B24C6FC4`.
  Er bleibt als historische Baseline erhalten und ist nicht das aktuelle
  Final-Hierarchy-Binary.
- Current Plan, Selector, ein ausgewaehlter Plan-Hero, Aufgabenvergleich,
  Providerbereich, Manage, Restore, Fair Use und kontextuelle Paywalls verwenden
  jetzt eine gemeinsame Product-UI-Praesentation.
- Free bleibt neutral und funktional; Pro besitzt eine kontrollierte
  violette 30-Day-Identitaet; Ultra besitzt eine kontrollierte cyanfarbene
  90-Day-Intelligence-Identitaet.
- Die Darstellung liest weiterhin serverautoritative Product Truth,
  Capabilities, Policies und `BillingCatalogItem.formattedPrice`. Es wurde
  keine Access-, Billing-, Quota- oder Store-Entscheidung veraendert.
- Prepared by Kryvio bleibt ohne canonical Activity vollstaendig verborgen.
- 129/129 Testdateien und 631/631 Tests, Typecheck, ESLint, Next, Mobile,
  Capacitor und Android Debug sind gruen.
- 21 Browserzustande sowie vier 60-fps-Planwechsel-Artefakte belegen
  Einzelauswahl, Pointer-Sicherheit, Reduced Motion, grosse Schrift und
  DE/EN/TR ohne horizontalen Overflow.
- Debug-APK: 54,619,151 Bytes; SHA-256
  `9284C213C199F587E4ED4001BC6EF038AF847437E45774458114A4D6B24C6FC4`.
- Das exakte APK wurde ohne vorherige Codeaenderung per `adb install -r` auf
  Samsung SM-S931B, Android 16, installiert. Installierte App: Version 45.1,
  Code 46; bestehende App-Daten und Session blieben erhalten.
- Physisch bestanden: Free, Pro, Ultra, Free -> Pro, Pro -> Ultra,
  Ultra -> Pro, Scrollen, Fair Use, Manage Subscription, Restore Purchases,
  Android Back, 30 Sekunden Inaktivitaet sowie Background/Foreground.
- Manage Subscription oeffnete die offizielle Google-Play-Aboseite. Restore
  blieb im Closed-Beta-Vertrag und meldete ohne Entitlement-Aenderung:
  `No restorable purchase was found.`
- Font Scale 1.3 und 1.5 zeigten keine horizontale Seitenausdehnung und keine
  Touchziele unter 48 dp. Die Planwahl blieb bei beiden Skalen bedienbar.
- Reduced Motion wurde mit deaktivierten Systemanimationen physisch geprueft:
  `prefers-reduced-motion` war aktiv, es liefen keine CSS-/Web-Animationen.
  Font Scale und alle drei System-Animationsskalen wurden danach auf die
  vorherigen Werte 1.0 beziehungsweise 0.5 zurueckgesetzt.
- Gradient-, Glow- und Intelligence-Layer verwenden `pointer-events: none`.
  Hit-Tests ueber allen sichtbaren Planwahltasten trafen jeweils die erwartete
  Taste; es blieb kein Overlay aktiv.
- Der fokussierte Kryvio-PID-Lauf enthielt keinen Crash-, ANR- oder
  TypeError-Treffer. Planwechsel: 236 Frames, 5 janky Frames (2,12 Prozent),
  P95 8 ms, P99 12 ms, 0 verpasste VSyncs.
- Die physische Aufnahme liegt unter
  `output/android/membership-premium-physical-2026-07-26/`.
  `membership-plan-transitions-60fps.mp4` ist als konstante 60-fps-Datei
  verifiziert. Die Android-Quellaufnahme ist variabel, weil der Systemrecorder
  statische Frames nicht kontinuierlich schreibt.
- Die sichtbare Ultra-Aktivitaet stammte aus einem vorhandenen canonical
  Prepared Event (`Weekly review prepared`); es wurde kein QA-Event erzeugt.
- Im physischen Video wurde kein belastbarer Fehler an Motion, Glow, Abstand
  oder Typografie gefunden. Deshalb wurde kein Produktcode nachjustiert.
- Offen bleiben Google Play Internal Testing mit echtem Kauf/Restore, Pending,
  Grace Period, Cancel/Refund und Account-Konflikt, mutierende
  Zwei-Account-E2E sowie externe Legal-Pruefung. Paid/Public Launch bleibt
  No-Go.
- Es wurde kein Commit und kein Push erstellt. Beides wartet auf die
  ausdrueckliche Owner-Freigabe.

## Historical predecessor: Membership Final Hierarchy and Transition Polish 2026-07-26

- Current Plan und canonical Status sind jetzt eine kompakte Gruppe ohne
  doppeltes Statusmodul. Preview und aktueller Plan werden eindeutig getrennt.
- Der Plan Selector bleibt ein zugaengliches `tablist`; die Gesamthoehe liegt
  bei normaler Schrift rund um 74 CSS px, alle Touchziele bleiben ueber 48 dp.
- Free zeigt die capability-basierte Tages-Scan-Metrik, Pro die 30-Tage-
  Analyse und Ultra die 90-Tage-Intelligence vor dem Planversprechen.
- Der Hero verwendet einen echten 210-ms-Crossfade in einem stabilen
  Container. Browser-Traces fuer normal, rapid, Font Scale 1.3/1.5 und Reduced
  Motion zeigen 0 leere Frames, 0 Selector-/Hero-Mismatches und 0 px
  Hoehendifferenz.
- Full regression: 129/129 Testdateien und 631/631 Tests. Fokussiert: 2
  Dateien und 17/17 Tests. Typecheck, ESLint quiet, Next.js 15.5.19, Mobile
  Vite, Capacitor Sync und Android Debug Build sind gruen.
- Vorgaenger-APK: 54,619,806 Bytes; SHA-256
  `43CF915B8408F62C51790E541409CB6820D41A8F51FFD5CC96EEE570A11AB98E`.
- Das APK wurde per `adb install -r` auf Samsung SM-S931B mit Android 16
  installiert. Free -> Pro -> Ultra -> Pro -> Free, Scrollen, Fair Use,
  Manage Subscription, Restore, Android Back, 30 Sekunden Inaktivitaet,
  Background/Foreground, Font Scale 1.3/1.5, Reduced Motion und Pointer-Hits
  wurden physisch geprueft.
- Die physische Quellaufnahme ist VFR, weil statische Android-Frames nicht
  kontinuierlich geschrieben werden. Die abgeleitete CFR-Datei ist mit 60 fps
  verifiziert und dient der Frame-Inspektion; der Browser-Screencast ist
  direkt als 60-fps-Trace aufgezeichnet.
- Der App-Prozess zeigte keinen Crash, ANR oder TypeError. Ein
  `FATAL EXCEPTION: UiAutomation` gehoerte zum externen ADB-Hilfsprozess.
- Die bei der QA geaenderten Geraeteeinstellungen wurden auf Font Scale 1.0
  und die drei vorherigen Animationsskalen 0.5 zurueckgesetzt.
- Offen bleiben echte Google-Play-Internal-Testing-Kaeufe und Restore,
  Pending, Grace Period, Cancel/Refund, Account-Konflikt, mutierende
  Zwei-Account-E2E, physisches TalkBack und externe Legal-Pruefung.
- Es wurde kein Commit, Push oder Deployment erstellt.

## Historische Membership Micro-Polish Evidence 2026-07-26

- Der Hero wiederholt `Current plan` und `Trial` nicht mehr, wenn der
  ausgewaehlte Plan dem aktuellen Plan entspricht. Summary und Selector
  bleiben die autoritativen Statusorte.
- Preview-Heros behalten `Previewing <plan>` und `Current plan: <plan>`.
- Capability-basierte Copy verwendet zentral `30-Day Analytics` und
  `90-Day Intelligence`; DE und TR bleiben zentral lokalisiert.
- Zwei abgetrennte Supporting-Absaetze wurden entfernt, weil sie das
  Planversprechen nur wiederholten.
- Die normale Hero-Hoehe sank von 355,83 auf 304 CSS px. Font Scale 1.3 und
  1.5 vergroessern den Hero weiterhin natuerlich und ohne Ellipsis.
- Ein auf dem Samsung bei Font Scale 1.5 sichtbarer Einzelbuchstaben-Umbruch
  wurde durch eine begrenzte Membership-Metrikskalierung behoben. Die finale
  physische Aufnahme zeigt `90-Day Intelligence` vollstaendig.
- Browsermatrix: 18/18 Zustaende bestanden; 360/390/412 CSS px, DE/EN/TR,
  Font Scale 1.3/1.5, Reduced Motion, 0 horizontaler Overflow und 0
  Pointer-Fehler.
- Normaler und schneller Free -> Pro -> Ultra-Trace: jeweils 0 Blank Frames,
  0 Selector-/Hero-Mismatches und stabile Hero-Hoehe. Der bestehende
  210-ms-Crossfade blieb unveraendert.
- Fokussiert: 2 Testdateien, 20/20 Tests. Gesamt: 129/129 Testdateien,
  631/631 Tests. Typecheck, ESLint quiet, Next.js 15.5.19, Mobile Vite,
  Capacitor Sync und Android Debug Build sind gruen.
- Finales APK: 54.619.593 Bytes; SHA-256
  `48982F46748F651700544156863910C94264E2399AA8AE4D92011A159FF6BD9B`.
- `adb install -r` war erfolgreich. Der gefilterte App-Log enthielt keinen
  Crash, ANR, `TypeError` oder ungefangenen Runtimefehler.
- Die Geraeteeinstellungen wurden auf Font Scale 1.0 und
  window/transition/animator scale 0.5 zurueckgesetzt.
- Google Play Internal Testing, physisches TalkBack und externe Legal-Pruefung
  bleiben offen. Es wurde kein Commit, Push, Deployment oder Store-Upload
  erstellt.

## Golden Paths, Data Durability und Multi-Account Gate 2026-07-27

- Workout-Mutationen besitzen stabile IDs, geordnete Zeitpunkte,
  Replay-/Stale-Schutz, terminales Double-Finish-Verhalten und eine
  accountgebundene Offline-Completion.
- Die additive Migration
  `20260727102000_workout_session_durability.sql` begrenzt Live-Sessions
  serverseitig auf eine pro Account. Sie ist lokal und auf Preview angewendet;
  der One-Live-Session-Guard und die A/B-Isolation sind remote bestanden.
- Coach-Proposals sind an die canonical Recommendation gebunden, zeigen einen
  Diff und werden bei stale beziehungsweise wiederholtem Resolve sicher
  abgelehnt oder als Replay gelesen.
- Onboarding speichert Draft und Schritt accountgebunden; Privacy-Export und
  Delete besitzen erweiterte Scope-, Redaction-, Reauth- und
  Isolationstests.
- Ein physisch gefundener Android-Back-Fehler wurde behoben:
  `Training -> Account -> Back` stellt Training wieder her.
- Final: 134/134 Testdateien, 662/662 Tests, Typecheck, ESLint, Next.js,
  Mobile Vite, Capacitor Sync und Android Debug gruen.
- Aktuelles APK: 54.620.613 Bytes; SHA-256
  `24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C`.
- Physisch gruen: Installation, fuenf Root-Tabs, Account, Membership
  Free/Pro/Ultra-Preview, Scroll, Background/Foreground, reparierter Android
  Back und Runtime-Log ohne schwere Fehler.
- Zehn Kaltstarts: Time to First Meaningful Content Median 228,6 ms,
  langsamster Lauf 243,8 ms; Network Bootstrap Median 2.735,3 ms,
  langsamster Lauf 4.368,6 ms.
- Mutierende Fresh-, Nutrition-, Workout-, Coach-, Offline-, Privacy- und
  Store-E2E bleiben trotz angewendeter Preview-Baseline bis zu ihrer
  physischen Ausfuehrung beziehungsweise wegen fehlendem Internal-Track-Zugriff
  `BLOCKED`.
- Detaillierte Wahrheit:
  [GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md).

## Controlled Preview QA Gate - 2026-07-27

- [x] Working Tree, Backup, Secret Scan und Samsung-Verbindung read-only
  geprueft.
- [x] App-, Mobile- und CLI-Zielref ohne Ausgabe von Secrets ermittelt.
- [x] Remote-Migrationshistorie read-only gelistet.
- [x] Keine Remote-Mutation bei fehlendem erwarteten Preview-Ref.
- [x] Vollstaendige lokale Regression und alle Builds erneut bestanden.
- [x] Exaktes APK installiert und Device-Hash bestaetigt.
- [x] Lokale ignorierte QA-Secret-Quelle mit sieben freigegebenen Variablen.
- [x] Exakte Ref-Uebereinstimmung vor erster Preview-Mutation.
- [x] Migration-History-Reconciliation und sicherer lokaler Preview-Dry-Run.
- [x] Ausdrueckliche Owner-Freigabe fuer die Preview-Baseline-Anwendung.
- [x] Baseline und additive Migrationen ausschliesslich auf Preview angewendet.
- [x] Post-Apply-Katalog, RLS, Grants, Storage, Advisors und kritische
  QA-A/B-Vertraege geprueft.
- [ ] Mutierende Golden Paths mit QA A, QA B und QA Delete.

Aktuelles Urteil: **NOT READY - BLOCKERS REMAIN**.

## Preview Schema Baseline Review - 2026-07-27

- [x] Preview Target ueber CLI, Web, Mobile QA und Auth erneut bestaetigt.
- [x] Production und Preview eindeutig getrennt; Production nur read-only.
- [x] Preview-Prestate: 0 Migrationen, 0 `public` Tabellen, 0 RPCs und 0
  Storage-Buckets.
- [x] Production-Referenz: 35 History-Eintraege, 51 `public` Tabellen, alle
  mit RLS.
- [x] 36 lokale Migrationen und 35 Remote-History-Eintraege semantisch
  klassifiziert: 32 partielle Paare, vier local-only und drei remote-only.
- [x] Production-only Owner-Binding, Legacy-Health-Cleanup und redundanten
  Workout-Delta aus der Baseline ausgeschlossen.
- [x] Deterministische 51-Tabellen-Baseline erzeugt und gehasht.
- [x] Legacy-E-Mail- und personenbezogene Profildefaults aus der
  Baseline-Quelle entfernt; statischer Literal-Guard und Dry Run bestanden.
- [x] Legal und Usage als getrennte additive Migrationen erhalten.
- [x] App/API-Abdeckung: 35 referenzierte Tabellen und sieben RPCs vorhanden.
- [x] Statischer SQL-Audit ohne destructive DDL, Top-Level-Delete, Secret,
  URL oder fehlenden `SECURITY DEFINER`-Search-Path.
- [x] Lokaler PostgreSQL-Dry-Run zweimal bestanden; resultierend 52 Tabellen,
  17 Kryvio-Funktionen, 16 Trigger, 107 RLS-Policies und zwei Buckets.
- [x] Zwei-Account-RLS, Legal-Mutationsschutz, Usage-Idempotenz und
  One-Live-Workout-Guard lokal bestanden.
- [x] Owner-Freigabe fuer Remote-Anwendung auf `Kryvio Preview`.
- [x] Exakt vier freigegebene Migrationen auf Preview angewendet; Follow-up
  Dry Run meldet den Remote-Stand als aktuell.
- [x] Supabase-Preview-Post-Apply-Katalog, RLS, Grants, Storage und Advisors.
- [x] QA A/B Legal-Isolation, Legal-Mutationsschutz, Usage-Idempotenz,
  Client-Deny und One-Live-Workout-Guard remote bestanden; Testdaten entfernt.
- [ ] Mutierende Golden Paths.

Aktuelles Schema-Gate:
**PREVIEW BASELINE APPLIED - CORE CONTRACTS PASS; GOLDEN PATHS PENDING**.

Review-Paket:

- [PREVIEW_SCHEMA_BASELINE_PLAN.md](./PREVIEW_SCHEMA_BASELINE_PLAN.md)
- [MIGRATION_RECONCILIATION_MATRIX.md](./MIGRATION_RECONCILIATION_MATRIX.md)
- [PREVIEW_RLS_TEST_PLAN.md](./PREVIEW_RLS_TEST_PLAN.md)
- [PREVIEW_SCHEMA_ROLLBACK.md](./PREVIEW_SCHEMA_ROLLBACK.md)

## Mutating Preview Golden Paths - Final 2026-07-27

- [x] Preview-Target vor jeder Remote-Phase erneut bestaetigt; Production
  unveraendert.
- [x] QA-APK mit sichtbarem `PREVIEW`-Marker und lokalem Preview-API-Adapter
  gebaut und auf SM-S931B installiert.
- [x] Nutrition Search/Review/Save/Replay/Reload gegen Preview.
- [x] Barcode Review/Scaling/Save/Replay/Reload sowie Kamera/Torch/Back.
- [x] Workout Start, Double-Start-Guard, Satz, Pause, Process Death, Restore,
  weiterer Satz, Finish und History.
- [x] Workout Blur/Pause-Touch-Race behoben und physisch erneut bestanden.
- [x] Cached Offline Today, gueltige Session, Retry und Reconnect physisch.
- [x] Logout QA A, Login QA B und sichtbare Account-/Datenisolation physisch.
- [x] Privacy Export V2 fuer A und B ohne Fremddaten oder Secrets.
- [x] Finale Regression: 137/137 Dateien und 665/665 Tests; Typecheck, Lint,
  Web, Mobile, regulaerer und QA-Capacitor-Sync sowie Android Debug gruen.
- [x] Finales APK: 55.957.459 Bytes; SHA-256
  `561273DEE4C4EB9B79B043D28038BDF578C270E84D070A08968DD1E198AFAED7`.
- [x] Finales APK: 50/50 Root-Tab-Taps; 0 Crash/ANR/TypeError/ReferenceError.
- [ ] Food Scan Happy Path: Preview-Provider antwortet HTTP 503.
- [ ] Mutierendes Offline Replay mit A/B-Queue-Isolation physisch.
- [ ] Kontrollierter Next-Day-Lauf ueber sicheren Test Clock.
- [ ] Produktive reversible Coach-Action; aktuell nicht im Product Scope.
- [ ] Privacy Delete nur nach eigener Owner-Freigabe.
- [ ] Google Play Internal Testing und externe Legal-/Betreiberfreigabe.

Aktuelles Urteil: **NOT READY - BLOCKERS REMAIN**.

Kanonischer Detailbericht:
[GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md).

## Remaining Preview Blockers - Abschluss 2026-07-27

- [x] Food Scan Provider und lokale Preview-Reconciliation repariert.
- [x] Analyze -> Review -> Portion Edit -> Confirm -> Reload -> History.
- [x] Quota/Idempotency exakt einmal; Non-Food sicher abgelehnt.
- [x] Mutierendes Offline Check-in Replay ueber Force Stop fuer A und B.
- [x] Account-/Environment-/Project-Isolation und Exactly-once Replay.
- [x] Development-/QA-only Test Clock mit sichtbarem Preview-Marker.
- [x] N+1-Relaunch, N-History erhalten, Queue-Day-Key erhalten,
  keine Starterduplikate.
- [x] 143/143 Testdateien, 699/699 Tests und alle technischen Gates.
- [x] Finales APK 45.2 (47), 54.485.512 Bytes, SHA-256
  `6E38D5364A55A33402A2182BC5DC25AFF0DE9BD3ABF06AE60B99799B3FB0CB68`
  installiert; 5/5 Root-Tabs und Runtime-Audit gruen.
- [ ] Coach Apply bleibt ausserhalb des vorhandenen mutierenden Product Scope.
- [ ] Privacy Delete bleibt bis eigener Owner-Freigabe offen.
- [ ] Store Internal Testing und externe Legal-/Betreiberfreigaben.

Kanonischer Detailbericht:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md).

Aktuelles Urteil: **NOT READY - BLOCKERS REMAIN**.
