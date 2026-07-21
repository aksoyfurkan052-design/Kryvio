# Kryvio WOW Overhaul - Status

Stand: 2026-07-21

Die zentrale Fortschrittsdatei ist ab jetzt [MASTER_SPEC_STATUS.md](./MASTER_SPEC_STATUS.md). Dieses Dokument bleibt als Kurzstatus erhalten. Aeltere Dokumente unter `docs/kryvio-overhaul/` und `docs/kryvio-quality/` sind historische Nachweise und gelten bei Widerspruechen nicht als aktuelle Wahrheit.

## Phasen

| Teil | Status | Abnahmekriterium |
| --- | --- | --- |
| 1. Baseline, Audit, Produktinventar und Release-Wahrheit | Abgeschlossen, Blocker offen | Repository, Samsung, Vercel, Supabase, Builds, Tests, Screens und Kernflows inventarisiert; keine Produktlogik geaendert |
| 2 | Code abgeschlossen, Geraete-E2E offen | Account-isolierte, verschluesselte Offline-/Sync-Foundation |
| 3 | Foundation abgeschlossen, mutierende Golden-Path-E2E offen | Authoritative Bootstrap, canonical Product Truth, Locale-Prioritaet, Day-Key und idempotenter Live Replan sind implementiert und automatisiert belegt; Samsung-Smoke ist gruen, persistierende E2E brauchen dedizierte QA-Konten |
| 4 | Abgeschlossen; Production-CORS-Gate geschlossen | i18n, Navigation, Accessibility und Design Foundation inklusive physischer Samsung-Abnahme |
| 5 | Kernabnahme bestanden; Readiness-Code abgeschlossen; neue Geraete-QA offen | Time-aware Briefing, gemeinsame Today-/Recovery-Decision, progressive Evidence und echte Prepared Activity sind belegt; der gemeinsame Readiness Meter ist automatisiert gruen, aber die neue APK noch nicht physisch installiert |
| 6 | Nicht begonnen | Nutrition, Search, Barcode und gemeinsamer Food Review |
| 7 | Nicht begonnen | Food Vision und Coach Meal Review |
| 8 | Nicht begonnen | Training OS Golden Path inklusive Restore |
| 9 | Nicht begonnen | Action Coach mit bestaetigten Mutationen |
| 10 | Privacy-Codepass abgeschlossen; destruktive E2E offen | Export, Reauth-geschuetzte Account-Loeschung und Analytics-Consent sind gehaertet; Devices, Supplements und Zwei-Account-/Delete-E2E bleiben offen |
| 11 | Legal-/Protection-Codepass abgeschlossen; externe Gates offen | Versionierte DE/EN/TR-Texte, oeffentliche und offline mobile Routen, Release-Gate und Draft-Dokumentation existieren; Migration, Betreiberangaben, Legal Review, Billing und Store-Abnahme bleiben offen |
| 12 | Nicht begonnen | automatisierte Release-QA und zweite Scorecard |

## Teil 1 - Checkliste

- [x] Projektwurzel und Stack verifiziert
- [x] Web-, Native-, API- und Datenarchitektur inventarisiert
- [x] Alle 34 Web-Seiten und 56 API-Routen erfasst
- [x] Native Root- und Sekundaerscreens erfasst
- [x] Authentifizierte Android-Hauptnavigation auf Samsung SM-S931B geprueft
- [x] Quick Add, AI-Scan-Einstieg, Barcode-Kamera, Devices, Supplements und Profil geprueft
- [x] Internationale Food-Suche, Barcode-Aufloesung und 100/200-g-Skalierung runtime-verifiziert
- [x] Reale Coach-Antwort und sicherer Coach-/Food-Non-food-Fallback runtime-verifiziert
- [x] Grossschrift 1.3, 320x568-WebView, Tastatur und kontrollierter Offlinefall geprueft
- [x] Vollstaendige 37-Screen-, 36-Flow- und 39-Feature-Matrizen erstellt
- [x] 42-Punkte-Ausgangsscorecard mit 5.04/10 erstellt
- [x] Reale Health-Connect-Zustaende erfasst
- [x] Supabase-Schema, RLS, Grants, Advisor-Befunde und Migrationsdrift erfasst
- [x] Vercel Production/Preview und oeffentliche Route-Smokes geprueft
- [x] 60 Testdateien / 247 Tests bestanden
- [x] TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Android-Release-Bundle lokal gebaut; fehlende Release-Signatur als externer Konfigurationsblocker dokumentiert
- [x] Exakte Kommandos, Exit Codes, Laufzeiten, Warnungen und Testzaehlungen dokumentiert
- [x] Physischen Android-Kaltstart inklusive Screenshot und Startlog erneut verifiziert
- [x] Production-Dependency-Audit ohne bekannte Schwachstellen
- [x] Release-Blocker und Evidenzgrenzen dokumentiert
- [x] Vollstaendigen Repository-Deep-Audit fuer Architektur, Domainen, Storage, Security, Tests und CI erstellt
- [x] Monolithen, Duplikate, Hardcodes, Plan-Drift, Race Conditions und Double-Submit-Risiken erfasst
- [x] Kritische konto-ungebundene Native Offline-/Health-Queues als Multi-Account-Blocker dokumentiert
- [x] Kamera-Lifecycle geprueft; kein konkretes Ressourcenleck gefunden
- [x] Git-Provenienzgrenze dokumentiert: Checkout besitzt keine verwendbare Git-Metadatenbank

## Aktuelles Urteil

- **Owner-Test mit genau einem Account:** lokal freigabefaehig; Foundation-APK wurde auf dem Samsung installiert, kalt gestartet und ueber alle fuenf Root-Bereiche ohne API-, Netzwerk- oder Runtime-Fehler geprueft.
- **Teil-5-Build:** Stable Production akzeptiert den nativen Timezone-Vertrag. Die finale Reparatur-APK ist installiert; Morning Briefing, Skip/Relaunch, Today, Recovery, Evidence und Android Back liefen authentifiziert ohne Client-Wrapper auf Samsung.
- **Fuenf externe Tester / Multi-Account-Beta:** No-Go bis die implementierte Account-Isolation, Health-/Weight-Retry- und Notification-Bereinigung mit zwei QA-Konten physisch belegt sind.
- **Bezahlter oeffentlicher Launch:** No-Go.
- **Grund:** Build, Stable-CORS und die reale Teil-5-Kernabnahme sind gesund. Export, Account-Delete und Legal sind im lokalen Code gehaertet, aber ihre additive Migration, destruktive Zwei-Account-Abnahme, finale Betreiberangaben, fachliche Legal-Pruefung, Entitlements und Billing bleiben Release-Gates.

## Teil 2 - Checkliste

- [x] Queue-Schema mit Nutzer, Environment, Projekt, Version, Idempotenz und Retry-Metadaten
- [x] Owner- und Environment-Isolation vor jedem Flush
- [x] Legacy-Queue ohne Owner sicher verworfen
- [x] Health-/Weight-Retry ausschliesslich im Keystore-gestuetzten Secure Storage
- [x] Kein LocalStorage-Fallback bei Secure-Storage-Ausfall
- [x] Atomarer Logout fuer Memory, Session, Queues, Health Retry, Caches, Drafts und Notifications
- [x] React-State-Updates von Persistenz- und Netzwerkseiteneffekten getrennt
- [x] 18 neue P0-Tests; Gesamtsuite 265/265
- [x] Web-, Mobile- und Android-Debug-Build erfolgreich
- [x] Neue APK physisch installiert und ohne Crash/ANR kalt gestartet
- [ ] Zwei-Account-, Reminder- und Account-Delete-E2E auf dedizierten QA-Konten

## Teil 3 - Checkliste

- [x] `BootstrapPayloadV8` mit canonical `truth` Snapshot eingefuehrt
- [x] Server baut `ProductTruthSnapshot` aus Profil, Capabilities, Entitlement, Nutrition, Recovery, Check-in, Workout, Health-Signalen und Empfehlungen
- [x] Same-day Recovery, Check-in und Daily Decision werden exakt nach `date_key` gewaehlt; alte Tagesdaten werden nicht mehr als heutige Wahrheit praesentiert
- [x] Per-Signal-Health-Permissions werden aus JSON-Status gemappt statt als `[object Object]`
- [x] Web und Android lesen zuerst `truth`; V7 bleibt nur als Kompatibilitaets-Fallback
- [x] Today, Recovery, Training und Coach verwenden auf Android die canonical Truth fuer Empfehlung, Readiness und wichtige Signale
- [x] Dashboard und Recovery verwenden auf Web die canonical Truth, sobald V8 geladen ist
- [x] Locale-Vertrag `selected -> profile -> storage -> English` fuer Web und Android zentralisiert und getestet
- [x] Zeitzonenbewusster `DayContext` fuer day-bound APIs, Bootstrap und Native Requests zentralisiert und getestet
- [x] Meal, Workout, Check-in, Health Sync und Supplement Log besitzen einen zentralen, idempotenten Live-Replan-Vertrag; Weight invalidiert die Intelligence separat
- [x] V7 ist als eingefrorener Read-only-Fallback dokumentiert; V8 `truth` bleibt canonical
- [x] 297/297 Tests bestanden; TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Foundation-APK `833844C70EB95B7CE0556E7925A2AC4EE9BA0294003C8BF7EC5217917C157C51` auf Samsung installiert und gestartet
- [x] Root-Smoke fuer Today, Nutrition, Training, Recovery und Coach ohne API-Fehler, Netzwerkfehler oder Runtime-Ausnahme
- [x] Screenshots und Startlog unter `artifacts/v47-foundation/` gespeichert
- [ ] Voller Live-Replan nach Meal Save, Workout Finish, Check-in, Health Sync und Supplement Log end-to-end belegt
- [ ] DE/EN/TR Runtime-Wechsel inklusive Reload, Logout und Google-Callback mit dedizierten QA-Profilen belegt
- [ ] Physischer Zeitzonenwechsel ueber Mitternacht mit dediziertem QA-Datensatz belegt

## Teil 4 - Checkliste

- [x] Gemeinsame semantische Tokens fuer Background, Surfaces, Text, Accent, Status, Daten, Fokus, Disabled, Typografie, Safe Areas und Motion
- [x] Gemeinsame Root-/Detail-Scaffolds, Topbars und exakte Fuenf-Tab-Navigation fuer Web und Android
- [x] Gemeinsame Overlay-Basis fuer Sheets, Modals, Fullscreen-Flows, Confirmation, Loading und Error
- [x] Android-Back-Prioritaet fuer Picker, Kamera, Sheet, Modal, Fullscreen und Detailroute automatisiert getestet
- [x] Foundation-, Quick-Add-, Auth-, Sync-, Onboarding- und Status-Copy in DE/EN/TR zentralisiert; Englisch bleibt Fallback
- [x] Direkte Locale-Verzweigungen aus Web-/Mobile-Shell sowie Legal- und Diagrammkomponenten entfernt
- [x] Canvas-Trends besitzen zugreifbare Textzusammenfassungen; Body Map behaelt die textuelle Alternative
- [x] Reduced Motion und semantische Native-Haptics implementiert
- [x] Drei reversible interne Brand-Konzepte dokumentiert, ohne das Production-Icon zu ersetzen
- [x] Part-4-Vertraege fuer Accessibility, i18n, Navigation und Motion dokumentiert
- [x] 21/21 Foundation-Fokustests und TypeScript bestanden
- [x] Vollstaendige Tests, ESLint, Next-, Mobile-, Capacitor- und Android-Build erneut ausfuehren
- [x] Finale APK auf Samsung installiert; alle Root-Bereiche, Quick Add, Account und Check-in physisch geprueft
- [x] Android Back schliesst Quick Add, Check-in, Plan-Editor und Coach-Foto-Picker vor der App-Navigation
- [x] Grossschrift 1.3/1.5 und Reduced Motion physisch geprueft; Systemwerte anschliessend zurueckgesetzt
- [x] Viewport-abhaengige Schriftgroessen aus der gemeinsamen Foundation entfernt
- [x] Vorher-/Nachher-Vergleich bei identischem Today-Viewport und Root-Screen-Contact-Sheet abgenommen
- [x] Finale Debug-APK mit SHA-256 `6E3BF14BFF4F2ED8A35A0E5C0E3BC5C0BFA6DDE63DB912306AEE6DDCE42D2414` installiert und kalt gestartet

## Teil 5 - Checkliste

- [x] Gemeinsames `DailyIntelligenceViewModel` fuer Morning Briefing, Today und Recovery aus `BootstrapPayloadV8.truth`
- [x] Accountgebundene Briefing-Persistenz fuer Day Key, Recommendation-Version, Briefing-Version, gesehen, uebersprungen und optionale Frage
- [x] Trigger fuer ersten sinnvollen Tagesstart, expliziten Einstieg, Notification und echte neue Prepared Activity; kein Wiederholen bei jedem Tabwechsel
- [x] Briefing bleibt ueberspringbar, zeigt maximal eine Frage und ausschliesslich echte Preparation Steps
- [x] Today zeigt genau eine dominante Decision, kompakte Readiness, Tagesplan-Rows und priorisierte Signale
- [x] Recovery ist meaning-first und erhaelt maximal vier zentral gerankte Haupttreiber
- [x] Recommendation ID/Version, Reason, Evidence, Readiness und Confidence sind zwischen Today und Recovery konsistent
- [x] Confidence ist `low`, `medium` oder `high`; kein 100-Prozent-Zustand
- [x] Berechtigung, verfuegbare Daten, verwendete Signale, Freshness und Sync-Status sind getrennt
- [x] Missing-/stale-Signale behalten konkrete Repair Actions; keine erfundenen Nullwerte
- [x] `Von Kryvio vorbereitet` und Plan-Update erscheinen nur fuer echte Plan-/Recommendation-Ereignisse
- [x] Free bleibt brauchbar, Pro bleibt vollstaendiges Tracking und Ultra zeigt nur belegbare adaptive Arbeit
- [x] Cached Product Truth bleibt bei Refresh-/Offline-Fehler sichtbar; gueltige Session wird nicht wie Auth-Fehler behandelt
- [x] DE-/EN-/TR-Daily-Copy, Reduced Motion, Screenreader-Status und privacy-safe Analytics-Vertrag implementiert
- [x] 81/81 Testdateien und 354/354 Tests bestanden
- [x] TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Teil-5-Debug-APK gebaut: 52,86 MB, SHA-256 `5EEAD02D13BD291B51A87DEFEC5895F128F3F6719FE7CB241AE176C6FDCCEB11`
- [x] Teil-5-APK per `adb install -r` auf Samsung SM-S931B installiert; bestehende App-Daten erhalten
- [x] Kaltstart erfolgreich: `LaunchState COLD`, `TotalTime 505 ms`, Prozess aktiv, kein Crash/ANR im kontrollierten Startfenster
- [x] Kompakter Datenfehler mit gueltiger Session und Retry/anderem Konto physisch sichtbar; Screenshot `artifacts/kryvio-wow-part-05/samsung/01-installed-launch.png`
- [x] Historischen Bootstrap-Retry ueber WebView-CDP reproduziert: alter Stable-Stand blockierte `x-kryvio-timezone`
- [x] Exakt getesteten Shadow-Stand kontrolliert promotet; Stable Native-CORS fuer beide erlaubten Native Origins gruen
- [x] Authentifizierten Stable-Bootstrap ohne Client-Wrapper sowie Morning Briefing und Today physisch belegt
- [x] Same-Viewport-Today-Vorher-/Nachher-Evidenz erstellt
- [x] Physisch gefundene Current-Day-Health- und Briefing-Repeat-Fehler repariert; 83/83 Testdateien und 359/359 Tests gruen
- [x] Finale Reparatur-APK installiert; Skip/Relaunch, explizites Briefing, Recovery, Evidence und Android Back nachgeprueft
- [x] Missing HRV, reale stale-Signale und Schriftfaktor 1.3 physisch sichtbar; technische Quellenkennungen lokalisiert
- [ ] no Health Connect, Offline, kontrollierte stale-/Live-Replan-Zustaende, TalkBack, Schriftfaktor 1.5 und Reduced Motion fuer Teil 5 physisch pruefen
- [ ] Pixelhoehe bis Primary Action und Scrollhoehen aus echter gerenderter Teil-5-App messen; keine Schaetzwerte verwenden

## Readiness Meter Pass 2026-07-21

- [x] Ein gemeinsames `ReadinessMeterViewModel` fuer Today, Recovery, Morning Briefing, Evidence, Coach Preview und Legacy-Fallbacks eingefuehrt
- [x] Midpoint-Fallback aus Range-only-Zustaenden entfernt; eine Spanne erzeugt keinen Score
- [x] Readiness-Trends verwenden nur reale gespeicherte Scores
- [x] Kompakte, Hero-, Briefing- und Evidence-Varianten aus derselben Product Truth umgesetzt
- [x] Missing, stale, offline-cache, low/medium/high confidence und DE/EN/TR automatisiert getestet
- [x] 84/84 Testdateien und 372/372 Tests bestanden
- [x] TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Debug-APK gebaut: 55.424.660 Bytes, SHA-256 `942D9F17C3616DE24BAD0C52064747B23BC1B91C8FC8AFA0A0A46C853F935B86`
- [ ] Neue Readiness-APK installieren und physische Zustandsmatrix pruefen; Geraet ist derzeit nicht verbunden
- [ ] After-Screenshots und exakte Same-Viewport-Metriken fuer den neuen Meter erfassen

## Legal, Privacy, Support & App Protection Pass 2026-07-21

- [x] Eine gemeinsame versionierte DE-/EN-/TR-Legalquelle fuer Impressum, Datenschutz, AGB, Widerruf, Support, Privacy Requests, Security, Billing, Account-Loeschung, Subscription Terms, Fair Use und Health/AI eingefuehrt
- [x] Oeffentliche Web-Routen und eine offline verfuergbare mobile Legal-Ansicht an dieselbe Quelle gebunden
- [x] Server-only Betreiberkonfiguration und Release-Gate eingefuehrt: unvollstaendige Closed Beta ist sichtbar markiert; Public/Paid Release wird bei fehlenden Pflichtangaben blockiert
- [x] Versionierte Terms-/Privacy-/Health-AI-Acceptance mit Locale, Quelle, Zeitpunkt und deterministischem Dokument-Hash atomar ueber eine service-only Datenbankfunktion implementiert
- [x] Analytics auf explizites Opt-in, query-freie Pageviews und eine strikte nicht-sensitive Property-Allowlist begrenzt
- [x] Analytics-Zeitraeume serverseitig nach Entitlement geprueft: Free gesperrt, Pro 7/30 Tage, Ultra 7/30/90 Tage
- [x] Privacy Export auf Schema V2 und die relevanten User-Tabellen einschliesslich Baselines, Recommendations, Plan Adjustments, Weekly Reviews und Legal Acceptances erweitert; Secrets werden redigiert
- [x] Account-Loeschung mit 15-Minuten-Reauth-Gate, privaten Feedback-Dateien, Billing-/Invite-Cleanup und Auth-Identity-Loeschung gehaertet
- [x] Additive Migration `20260721120000_legal_privacy_protection.sql` fuer Legal-Acceptances und Grants erstellt
- [x] Draft-Paket unter `docs/kryvio-legal/` fuer Dateninventar, Processor Inventory, Betreiberangaben, Impressum, Datenschutz, AGB, Subscription, Fair Use, Health/AI, Retention, Google Play Data Safety, App Protection und Review-Gates erstellt
- [x] 92/92 Testdateien und 397/397 Tests, TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync, Android-Debug-Build und Production-Dependency-Audit bestanden
- [x] Den alten React-Hook-Dependency-Hinweis im Session-Bootstrap durch stabile Callbacks beseitigt
- [x] Legal-/Protection-Debug-APK gebaut: 55.424.660 Bytes, SHA-256 `780428BE8F6E9AD1E27EA303AC98150DFEFE0016A8198C2C9796C03681A980D9`
- [ ] Additive Migration auf einer kontrollierten Preview anwenden und Legal Acceptance, Export sowie Delete mit zwei dedizierten QA-Konten pruefen
- [ ] Finale Betreiberangaben, Supportprozesse, Auftragsverarbeiter, Rechtsgrundlagen, Aufbewahrungsfristen und Texte fachlich freigeben
- [ ] Google-Play-Data-Safety- und Health-Apps-Formulare im Play Console Account einreichen und gegen den finalen Build abgleichen
- [ ] Neue APK installieren und Legal-/Privacy-Flows physisch pruefen; das Samsung ist derzeit nicht verbunden

## Dokumente

- [Master Spec Status](./MASTER_SPEC_STATUS.md)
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
- [Baseline Audit](./PART_01_BASELINE_AUDIT.md)
- [Repository Deep Audit](./REPOSITORY_AUDIT.md)
- [Produktinventar](./PRODUCT_INVENTORY.md)
- [Screens und Flows](./SCREEN_AND_FLOW_INVENTORY.md)
- [Qualitaetsbaseline](./QUALITY_BASELINE.md)
- [Baseline-Kommandos](./BASELINE_COMMANDS.md)
- [Release-Wahrheit](./RELEASE_TRUTH.md)
- [Evidenzindex](./EVIDENCE_INDEX.md)
- [Information Architecture](./INFORMATION_ARCHITECTURE.md)
- [Data Trust](./DATA_TRUST.md)
- [Design System](./DESIGN_SYSTEM.md)
- [Brand System](./BRAND_SYSTEM.md)
- [Experience System](./EXPERIENCE_SYSTEM.md)
- [Ultra Concierge](./ULTRA_CONCIERGE.md)
- [Plans and Entitlements](./PLAN_AND_ENTITLEMENTS.md)
- [Release Scorecard](./RELEASE_SCORECARD.md)
- [V7 Compatibility](./V7_COMPATIBILITY.md)
- [Accessibility](./ACCESSIBILITY.md)
- [i18n und Terminologie](./I18N_TERMINOLOGY.md)
- [Navigation Contract](./NAVIGATION_CONTRACT.md)
- [Motion System](./MOTION_SYSTEM.md)
- [Morning Briefing Contract](./MORNING_BRIEFING.md)
- [Today Contract](./TODAY_CONTRACT.md)
- [Recovery Contract](./RECOVERY_CONTRACT.md)
- [Readiness Meter Contract](./READINESS_METER.md)
- [Legal, Privacy und App Protection Drafts](../kryvio-legal/README.md)
