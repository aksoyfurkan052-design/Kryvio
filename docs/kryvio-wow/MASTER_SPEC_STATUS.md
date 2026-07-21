# Kryvio WOW - Master Spec Status

Stand: 2026-07-21

Diese Datei ist die zentrale Fortschrittswahrheit fuer den zwoelfteiligen WOW-Overhaul. Ein sichtbarer Screen, ein vorhandener API-Handler oder ein bestandener Build gilt nicht automatisch als end-to-end fertig.

## Aktueller Teil

- **Teil:** 5/12 - Time-aware Briefing, Today Decision und Recovery Intelligence
- **Meilenstein:** Der exakt im Shadow getestete Serverstand wurde nach Stable Production promoviert. Native CORS, authentifizierter Stable-Bootstrap, Morning Briefing, Today, Recovery, Evidence und Android Back wurden ohne Client-Wrapper auf dem Samsung belegt. Zwei bei der Geraeteabnahme gefundene Datenfehler wurden repariert, automatisiert abgesichert und mit der finalen APK physisch nachgeprueft.
- **Release-Urteil:** Owner-Single-Account lokal testbar; externe Multi-Account-Beta, Public Beta und Paid Launch bleiben bis zur Geraete-E2E-Abnahme No-Go
- **Naechste exakte Aktion:** Die additive Legal-/Privacy-Migration kontrolliert in Preview anwenden und Acceptance, Export sowie Reauth-Delete mit zwei dedizierten QA-Konten pruefen. Readiness- und Legal-/Protection-APK bleiben bis zur erneuten Samsung-Verbindung ohne physische After-Evidenz.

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
- [ ] P1: neue Readiness-APK installieren und Meter-Zustaende physisch erfassen; Samsung ist derzeit nicht verbunden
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
5. Play Billing, Store-Produkte, RTDN und Restore sind nicht im Internal Track belegt.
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
- [Plans and Entitlements](./PLAN_AND_ENTITLEMENTS.md)
- [Release Scorecard](./RELEASE_SCORECARD.md)
- [Legal, Privacy und App Protection Drafts](../kryvio-legal/README.md)
