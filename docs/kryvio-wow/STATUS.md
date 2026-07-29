# Kryvio WOW Overhaul - Status

Stand: 2026-07-29

Die zentrale Fortschrittsdatei ist ab jetzt [MASTER_SPEC_STATUS.md](./MASTER_SPEC_STATUS.md). Dieses Dokument bleibt als Kurzstatus erhalten. Aeltere Dokumente unter `docs/kryvio-overhaul/` und `docs/kryvio-quality/` sind historische Nachweise und gelten bei Widerspruechen nicht als aktuelle Wahrheit.

## Aktuelle Release-Wahrheit

Kanonische Quellen:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md)
und
[COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md](./COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md).

- Food Scan: **PASS**
- Mutating Offline Replay: **PASS**
- Safe Day Rollover: **PASS**
- Produktive reversible Coach-Action - Code: **PASS**
- Produktive Coach-Action - Preview Apply/Undo: **PASS**
- Produktive Coach-Action - QA-A/B-Isolation: **PASS**
- Regression: **151/151 Testdateien, 750/750 Tests**
- APK: **45.2 (47)**, **54.533.706 Bytes**
- SHA-256:
  `10B6108A22B4885BFE3C66F3CEE5371F560420F1D98AC4B7F6EDACCC3FC3E043`
- Samsung-Installation: **PASS**
- Coach Home: **PASS**
- Root-Tabs: **5/5 PASS**
- Crash / ANR / ungefangener TypeError: **0 / 0 / 0**

Implementiert ist `adjust_calorie_target` mit canonical Product Truth,
Before-/After-Diff, Confirmation, serverseitigem Apply, Reload-Vertrag,
idempotentem Undo, Stale-Schutz, Account-/Environment-Isolation und
Audit-Historie. Die bytegenau freigegebene additive Migration wurde
ausschliesslich auf `Kryvio Preview` angewendet. Apply, Reload, Replays, Undo,
exakte Wiederherstellung, QA-A/B-Isolation und Cleanup sind bestanden.

Weiter offen sind der nicht autorisierte QA Account Delete, Google Play
Internal Testing sowie externe Legal- und Betreiberfreigaben.

**Release-Urteil: NOT READY - BLOCKERS REMAIN.**

Abweichende Zahlen oder Blocker in der folgenden Phasenchronik sind
historische Momentaufnahmen und keine aktuelle Release-Wahrheit.

## Historischer Phasenverlauf

| Teil | Status | Abnahmekriterium |
| --- | --- | --- |
| 1. Baseline, Audit, Produktinventar und Release-Wahrheit | Abgeschlossen, Blocker offen | Repository, Samsung, Vercel, Supabase, Builds, Tests, Screens und Kernflows inventarisiert; keine Produktlogik geaendert |
| 2 | Code abgeschlossen, Geraete-E2E offen | Account-isolierte, verschluesselte Offline-/Sync-Foundation |
| 3 | Foundation und wesentliche Preview-Persistenz-E2E bestanden | Authoritative Bootstrap, canonical Product Truth, Locale-Prioritaet, Day-Key und idempotenter Live Replan sind implementiert; Nutrition, Workout und A/B-Isolation sind auf Preview belegt |
| 4 | Abgeschlossen; Production-CORS-Gate geschlossen | i18n, Navigation, Accessibility und Design Foundation inklusive physischer Samsung-Abnahme |
| 5 | Kernabnahme bestanden; Readiness-Code abgeschlossen; neue Geraete-QA offen | Time-aware Briefing, gemeinsame Today-/Recovery-Decision, progressive Evidence und echte Prepared Activity sind belegt; der gemeinsame Readiness Meter ist automatisiert gruen, aber die neue APK noch nicht physisch installiert |
| 6 | PASS WITH WARNINGS | Nutrition Search/Review/Save/Replay/Reload und Barcode Review/Scaling/Save/Reload sind gegen Preview belegt; Day-Rollover bleibt offen |
| 7 | BLOCKED - Provider | Synthetisches QA-Bild erreicht den Food-Scan-Endpunkt, der Provider antwortet 503; es wird keine Mahlzeit gespeichert |
| 8 | PASS WITH WARNINGS | Start, Ordering, Pause, Process Death, Restore, weitere Sets, Finish und History sind physisch belegt; mutierendes Offline Replay bleibt offen |
| 9 | Produktive reversible Action und Preview-E2E abgeschlossen | `adjust_calorie_target`, Diff, Confirmation, Apply/Undo, Reload, Replays, stale Product Truth, Audit und QA-A/B-Isolation sind gegen Preview belegt |
| 10 | Export und A/B-Scope bestanden; Delete bewusst offen | Privacy Export V2 ist fuer QA A/B belegt; Account Delete wurde gemaess Auftrag nicht ausgefuehrt |
| 11 | Legal-/Protection-Codepass abgeschlossen; externe Gates offen | Versionierte DE/EN/TR-Texte, oeffentliche und offline mobile Routen, Release-Gate und Draft-Dokumentation existieren; Migration, Betreiberangaben, Legal Review, Billing und Store-Abnahme bleiben offen |
| 12 | Automatisierte und zentrale physische QA gruen; Restblocker offen | 137/137 Dateien und 665/665 Tests sowie alle Builds sind gruen; Store, Legal, Food Scan, Day-Rollover und mutierendes Offline Replay fehlen |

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

## Historisches Urteil vor Abschluss der drei Preview-Blocker

- **Release-Urteil:** **NOT READY - BLOCKERS REMAIN.**
- **Nicht-destruktive Owner-QA:** aktuelles APK ist installiert; alle fuenf
  Root-Tabs, Account, Membership Preview, Background/Foreground und
  reparierter Android Back sind physisch gruen.
- **Mutierende Golden Paths:** Fresh Account, Nutrition Save, Barcode Save,
  Food Scan Save, Workout Restore/Finish, Zwei-Account, Offline-Replay,
  Privacy Export und Delete bleiben bis zur physischen Ausfuehrung blockiert.
  Coach Apply bleibt zusaetzlich ausserhalb des aktuellen mutierenden Product
  Scope.
- **Remote Gate:** Preview-Ref, CLI, Web, Mobile QA und Auth stimmen ueberein.
  Reconciliation, lokaler Dry Run, exakt vier Preview-Migrationen,
  Post-Apply-Katalog und kritische QA-A/B-Vertraege sind bestanden.
- **Paid/Public:** Google Play Internal Testing, Providerpreise, RTDN,
  Betreiberangaben und externe Legal-/Datenschutzpruefung sind offen.
- **Aktuelles Artefakt:** 54.620.613 Bytes, SHA-256
  `24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C`.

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
- [x] Aktuellen kombinierten Build installieren; Today-/Recovery-Meter und Missing HRV physisch pruefen
- [ ] Vollstaendige Readiness-Zustandsmatrix fuer Range-only, stale, offline, Grossschrift 1.5 und TalkBack pruefen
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
- [x] Additive Legal-Migration auf kontrollierter Preview angewendet; Legal
  Acceptance, A/B-RLS und direkter Mutationsschutz remote bestanden
- [ ] Finale Betreiberangaben, Supportprozesse, Auftragsverarbeiter, Rechtsgrundlagen, Aufbewahrungsfristen und Texte fachlich freigeben
- [ ] Google-Play-Data-Safety- und Health-Apps-Formulare im Play Console Account einreichen und gegen den finalen Build abgleichen
- [x] Aktuellen Build installieren und Membership/Fair-Use-Legalansicht sowie Android Back physisch pruefen
- [ ] Reauth-Delete, Export, Legal Acceptance und Zwei-Account-Isolation nach Preview-Migration physisch pruefen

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
- [Coach Contract](./COACH_CONTRACT.md)
- [Readiness Meter Contract](./READINESS_METER.md)
- [Premium UI/UX Refinement](./PREMIUM_REFINEMENT.md)
- [Documentation Index](./DOCUMENTATION_INDEX.md)
- [Subscription Architecture](./SUBSCRIPTION_ARCHITECTURE.md)
- [Legal, Privacy und App Protection Drafts](../kryvio-legal/README.md)

## Premium Refinement 2026-07-21

- App-weite Hierarchie-, Card-, Border-, Typografie- und Dichtekorrekturen sind lokal implementiert.
- Today/Recovery bleiben auf dem gemeinsamen Product-Truth-Vertrag; keine Domain- oder Abo-Logik wurde dupliziert.
- Nutrition, Training, Coach, Analytics, Account, Devices, Settings und Supplements wurden verdichtet, ohne Kernfunktionen zu entfernen.
- DE/EN/TR-Copy und die oeffentliche Demo wurden auf sichtbare Sprachmischung geprueft und korrigiert.
- 93 Testdateien und 405 Tests, TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build sind gruen.
- Der aktuelle Production-Demo-Render ist fuer 360, 390 und 1440 px sowie Reduced Motion belegt.
- Der damalige Premium-Refinement-Build wurde spaeter durch den finalen Subscription-Build ersetzt und auf dem erneut verbundenen Samsung installiert. Die historischen Buildwerte bleiben als Pass-Evidenz erhalten.
- Keine Production-Promotion und kein Store-Release wurden ausgefuehrt.

## Free, Pro & Ultra Architecture 2026-07-21

- [x] Plan-, Capability-, Analytics- und AI-Policies in `packages/core/src/entitlements.ts` zentralisiert
- [x] Free Food Scan auf exakt drei abrechenbare Analysen pro Account und lokalem Day Key festgelegt; Kameraabbruch und Fehler vor der Analyse zaehlen nicht
- [x] Pro als vollstaendiges Trackingprodukt mit Analyse bis 30 Tage und bestehender sicherer Food-Scan-Policy von 60/Monat erhalten
- [x] Ultra als adaptive Intelligence-Schicht mit Analyse bis 90 Tage und `fair_use_unlimited` ohne versteckte normale Tages-/Monatsquote umgesetzt
- [x] Serverautoritatives Usage-Gate mit Account-, Environment-, Day-Key- und Request-ID-Isolation sowie idempotenter Consumption-Migration erstellt
- [x] Legacy-V7-Capability- und Quota-Snapshots am Mobile-API-Rand ehrlich auf den aktuellen Vertrag normalisiert
- [x] Coach, Recovery Analytics, Membership, Scan-Fehler und Fair-Use-Copy auf zentrale Capabilities und Policies migriert
- [x] Downgrade-Vertrag bewahrt Nutzerdaten, Export und Account-Loeschung; neue Premium-Berechnungen folgen dem aktuellen Snapshot
- [x] Membership zeigt Fair Use direkt, Restore sichtbar und Closed-Beta-Purchasing ohne erfundene Storepreise
- [x] 98/98 Testdateien und 435/435 Tests, TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Finale APK auf Samsung SM-S931B installiert; Today, Account, Membership, Fair Use, Coach und Recovery/7-30-90-Tage-Analytics physisch geprueft
- [x] Fair-Use-Detailtitel und Android-Back-Rueckkehr zur Membership nach physischem Befund repariert und erneut geprueft
- [x] Kontrolliertes Runtime-Log des Kryvio-Prozesses ohne FATAL-, Uncaught-, TypeError- oder ReferenceError-Treffer
- [x] Migration `20260721210000_subscription_usage_policy.sql` auf Preview
  angewendet; Request-Idempotenz, A/B-Isolation und Client-Deny bestanden
- [ ] Vollstaendige Free-/Pro-/Ultra-Quota-Grenzen und Day-Key-Rollover mit
  dedizierten QA-Konten ausfuehren
- [ ] Google Play Internal Testing fuer Kauf, Pending, Acknowledgement, Restore, Grace Period, Ablauf und Account-Konflikt durchfuehren
- [ ] Pro-Quota 60/Monat fachlich final freigeben (`PRODUCT_DECISION_REQUIRED`)
- [ ] Fair-Use-, Subscription- und Betreibertexte professionell pruefen; Production Checkout bleibt deaktiviert

## Today Secondary Information Cleanup 2026-07-21

- [x] Today auf eine Begruessung, einen Fokus, genau eine Primary Action, kompakte Readiness und Tagesplan-Rows verdichtet
- [x] `Why?` tertiaer; Berechnungszeitpunkt nur noch im Evidence Sheet
- [x] `Important signals` und standalone `Data basis` zu einem geschlossenen Signals-/Explanation-Disclosure zusammengefuehrt
- [x] `Prepared by Kryvio` nur bei echten Events; Empty-State ohne Placeholder physisch und automatisiert geprueft
- [x] Evening Reflection auf den echten Evening-Period-State begrenzt
- [x] DE-/EN-/TR-Copy fuer Signals und Decision-Erklaerung zentralisiert
- [x] Unavailable-Readiness-Overflow nach physischem Befund neutral und ohne Fake-Score repariert
- [x] 360, 390 und 412 px sowie Font Scale 1.3 und 1.5 im Komponentenrender ohne horizontalen Overflow geprueft
- [x] 98/98 Testdateien und 441/441 Tests, TypeScript, ESLint und Next-Build bestanden
- [x] Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] APK auf Samsung SM-S931B installiert; Today, Signals, Evidence und Android Back physisch geprueft
- [x] Runtime-Log ohne FATAL-, AndroidRuntime-, Uncaught-, TypeError-, ReferenceError- oder ANR-Treffer
- [ ] TalkBack und kontrollierten physischen Offline-State fuer Today pruefen
- [x] Production bleibt unveraendert; keine Promotion oder Store-Veroeffentlichung erfolgt

## Morning Briefing Satisfying Reveal 2026-07-22

- [x] `full`, `compact` und `update` als reine Presentation Modes auf dem bestehenden Trigger-/Receipt-Vertrag eingefuehrt
- [x] Full Reveal auf Greeting, Intelligence Marker, ausschliesslich reale Preparation Steps, Decision und Primary Action sequenziert
- [x] Health partial/stale/missing als Attention statt als falschen Erfolgscheck dargestellt
- [x] Compact Reopen ohne wiederholte Vorbereitung und Update Reopen nur aus echtem `reopensBriefing`-Event umgesetzt
- [x] Reduced Motion, Page-Visibility-Pause, Offline-Copy und einmalige finale Screenreader-Ankuendigung umgesetzt
- [x] Briefing-to-Today-Uebergang mit nativer View Transition und unmittelbarem Fallback verbunden
- [x] Web und Mobile verwenden denselben Presentation-Mode-Resolver vor dem unveraenderten Receipt-Write
- [x] 390x844 Before-/After-Vergleich sowie 360/390/412 und Schriftfaktor 1.3/1.5 lokal gerendert
- [x] 98/98 Testdateien und 445/445 Tests, TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Finale APK gebaut: 54.448.686 Bytes, SHA-256 `141A3388891E1DD09EC700C717FFCD767B590E0BA3C00908201D29A40B6DED09`
- [ ] APK installieren und Full/Compact/Update, Skip, Hardware-Back, Haptik, Notification-Einstieg, TalkBack und Normal Motion physisch pruefen; laut Nutzer ist das Samsung aktuell nicht angeschlossen
- [x] Keine Product-Truth-, Trigger-, Persistenz-, Subscription-, API- oder Production-Aenderung vorgenommen

## Coach Trust Pass 2026-07-22

- [x] Web und Android leiten Coach aus `BootstrapPayloadV8.truth`, dem gemeinsamen `DailyIntelligenceViewModel` und einem reinen `CoachExperienceViewModel` ab
- [x] Decision, Recommendation ID/Version, Readiness, Evidence und Confidence werden ohne zweite Clientberechnung uebernommen
- [x] Range-only Readiness erzeugt keinen Score; Missing HRV und stale Signale bleiben canonical sichtbar
- [x] Provider-Confidence wird nicht mehr als konkurrierender Coach-Header gerendert
- [x] Quick Questions senden mit einem Tap; synchrone Refs verhindern Doppeltaps
- [x] Strukturierte Antwort, Evidence Disclosure, echte Processing-, Offline-, Error- und Retry-Zustaende sind gemeinsam umgesetzt
- [x] Action-Vorschlaege werden in der Presentation auf die aktuelle Recommendation-Kategorie begrenzt und bleiben bestaetigungspflichtig
- [x] DE-/EN-/TR-Copy, Reduced Motion, Live-Region und Android-Back-Vertrag sind automatisiert belegt
- [x] 4 fokussierte Testdateien mit 39/39 Tests sowie Gesamtsuite mit 100 Testdateien und 456/456 Tests bestanden
- [x] TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Debug-APK gebaut: 54.467.653 Bytes, SHA-256 `B1F81817F1D91D122750E9666BCC641736D8CA748CB4D5BAB49AD637C0A5092F`
- [ ] APK installieren und Coach Home, echte strukturierte Antwort, Hardware Back, Schriftfaktor 1.3/1.5 und Reduced Motion auf Samsung pruefen; Telefon ist laut Nutzer nicht angeschlossen
- [ ] Authentifizierte Web-Screenshots erfassen; ChatGPT-Chrome-Erweiterung war in dieser Sitzung nicht erreichbar

## Membership Hierarchy Pass 2026-07-22

- [x] Current Plan, Status und Capabilities auf Web und Android aus dem serverautoritativen V8-Truth-Snapshot abgeleitet
- [x] Free, Pro und Ultra nach Tracking, Analytics, Coach, Adaptation und Preparation statt als Feature-Card-Wand verglichen
- [x] Planpositionierung auf fairen Free-Einstieg, vollstaendiges Pro-Tracking und vorbereitende Ultra-Intelligence verdichtet
- [x] `Prepared by Kryvio today` ausschliesslich fuer Ultra, vorhandene Capability und mindestens ein echtes canonical Activity-Event gerendert
- [x] Empty Prepared Activity vollstaendig ausgeblendet; kein Placeholder und keine Fake-Aktivitaet
- [x] Storepreise ausschliesslich aus `BillingCatalogItem.formattedPrice`; keine Zielpreise in UI eingefuehrt
- [x] Manage Subscription und Restore Purchases auf Web und Android sichtbar; bestehende Billing-/Restore-Vertraege unveraendert
- [x] Fair Use direkt neben `fair_use_unlimited` und in der Legal-Navigation erreichbar
- [x] DE-/EN-/TR-Copy, Pending/Grace/Expired/Error-Praesentation und responsive Langtextregeln implementiert
- [x] 4 fokussierte Testdateien mit 24/24 Tests sowie Gesamtsuite mit 101 Testdateien und 464/464 Tests bestanden
- [x] TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Debug-APK gebaut: 54.644.677 Bytes, SHA-256 `CC0B8681530CE8FE64E3C02357331B7564B4F7BFA335E09CFB5099B227991159`
- [ ] APK installieren und Membership Free/Pro/Ultra, Android Back sowie Font Scale 1.3/1.5 physisch pruefen; `adb devices` zeigte kein verbundenes Geraet
- [ ] Free-, Pro-, Ultra-ohne-Activity- und Ultra-mit-echter-Activity-Screenshots erfassen; Chrome-Erweiterung war nach dem erlaubten Retry nicht erreichbar
- [x] Keine Entitlement-, Billing-, Preis-, Usage-, Fair-Use-, Kaufstatus- oder Store-Vertragslogik geaendert

## Account und Profile System Refinement 2026-07-22

- [x] Account Root und Profile auf gemeinsame typografische Gruppen und kompakte Rows statt Marketing-Hero und Card-Stack migriert
- [x] Current Plan ruhig als `Current plan · Kryvio <Plan>` aus dem bestehenden serverseitigen Snapshot dargestellt
- [x] Weight Summary lokalisiert und ohne erfundenen Wochenvergleich umgesetzt; ein Trend erscheint nur aus mindestens zwei echten Messungen im aktuellen Sieben-Tage-Fenster
- [x] Goal Summary lokalisiert bekannte Systemziele, laesst nutzergenerierte Zieltexte aber unveraendert
- [x] Membership, Devices, Berechtigungen, Sync, Export, Account-Loeschung, Support und Legal logisch gruppiert; Export und Loeschung bleiben ungegated sichtbar
- [x] Bestehende Profil-, Gewichts-, Ziel-, Auth-, Privacy-, Delete-, Export- und Billing-Vertraege unveraendert erhalten
- [x] DE-/EN-/TR-Systemcopy, 48-dp-Zeilen, responsive Reflow-Regeln und sekundare Edit-Aktionen implementiert
- [x] 2 fokussierte Testdateien mit 8/8 Tests sowie Gesamtsuite mit 103 Testdateien und 472/472 Tests bestanden
- [x] TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Debug-APK gebaut: 54.467.834 Bytes, SHA-256 `766BF4259453363752ED49CEE5EBF750F1870E579DDE2C8B954DCD860300965E`
- [ ] APK installieren und Account/Profile, Android Back, Offline sowie Font Scale 1.3/1.5 physisch pruefen; `adb devices` zeigte kein verbundenes Geraet
- [ ] Authentifizierte Account-/Profile-Screenshots erfassen; Chrome war geschlossen und die vorhandene Extension-Native-Host-Registrierung war nicht gueltig

## Devices, Health Signal Trust und Sync Status 2026-07-22

- [x] Gemeinsames, reines Devices-View-Model fuer Web und Android eingefuehrt
- [x] Berechtigungen, verfuegbare Daten, aktuelle Daten, fuer die aktuelle Decision verwendete Signale, letzter Sync und Freshness getrennt
- [x] Missing wird nie als numerische Null und stale nie als current dargestellt
- [x] Globale `Health is current`-Aussage aus dem Devices-Flow entfernt; Sync-Status verwendet ausschliesslich echte Phasen
- [x] Pro Signal lokalisierte Quelle, Permission, Freshness und vorhandene Repair Action dargestellt
- [x] Recommendation-Evidence bestimmt die Anzeige `fuer die aktuelle Entscheidung verwendet`; keine UI-Inferenz
- [x] DE-/EN-/TR-Copy, Screenreader-Summary, 48-dp-Aktionen und responsive 360-/390-/412-Basis implementiert
- [x] 3 fokussierte Testdateien mit 25/25 Tests sowie Gesamtsuite mit 106 Testdateien und 497/497 Tests bestanden
- [x] TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Debug-APK gebaut: 54.607.082 Bytes, SHA-256 `FBDEF913F1995EFB131E082F079F893065A4A8D8FE3CF94335D3687306319518`
- [ ] APK installieren und current, partial und stale auf Samsung physisch aufnehmen; `adb devices -l` zeigte keine Device-Zeile
- [ ] TalkBack, Font Scale 1.3/1.5 und Android Back im aktuellen Devices-Build physisch pruefen

## Final Visible Localization und Number Formatting Sweep 2026-07-22

- [x] Auth-, Onboarding- und Profile-Fehlercopy aus direkten Screen-Branches in zentrale `lib/i18n.ts`-Keys migriert
- [x] DE-/EN-/TR-Keys fuer Security Check, Onboarding-Save-Fehler, Body-Data-Consent und Weight-Save-Fehler vollstaendig ergaenzt
- [x] Mobile Health Summary nutzt fuer Schlaf, HRV, Ruhepuls, Schritte und aktive Energie die zentralen Core-Formatter statt lokaler Stringbildung
- [x] Membership-/Prepared-Activity-Zeiten verwenden den zentralen `formatTime`-Formatter statt einer lokalen Locale-Auswahl
- [x] Neuer Guard-Test `lib/i18n-visible-copy.test.ts` prueft bekannte sichtbare Hardcodes ausserhalb zentraler Copy-Quellen
- [x] Guard-Test prueft EN-/DE-/TR-Vollstaendigkeit der neuen Keys und Locale-spezifische Zahlen-, Einheiten- und Uhrzeitformatierung
- [x] Fokussierte i18n-/Formatter-/Membership-Tests bestanden: 4 Testdateien, 17/17 Tests
- [x] Vollstaendige Testsuite bestanden: 109/109 Testdateien, 511/511 Tests
- [x] TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Android-Debug-APK vorhanden, installiert und auf Samsung SM-S931B kalt gestartet
- [x] Samsung-Screenshot der aktuell aktiven Locale erfasst: `docs/kryvio-wow/evidence/i18n-final-2026-07-22/samsung-current-locale.png`
- [ ] Vollstaendige visuelle EN-/DE-/TR-Screenshotserie bleibt offen; automatisierte Tests belegen die Copy-/Formatter-Vertraege, aber der Runtime-Locale-Wechsel wurde nicht durch drei physische Screenshots belegt
- [ ] `mobile/src/secondary.tsx` enthaelt weiterhin einen bestehenden lokalen Mobile-Secondary-Copy-Block; er ist nicht direkte JSX-Copy, sollte in einem spaeteren Architekturpass aber in eine dedizierte zentrale Copy-Datei wandern
- [x] Keine Nutzerinhalte, externen Lebensmitteltexte, Product Truth, Fachlogik oder API-Vertraege geaendert

## Today Root Geometry, Safe Area und Transition-Endzustand 2026-07-22

- [x] Gemeinsamen `RootContent`-Container fuer den nativen Today-Root eingefuehrt
- [x] RootTopBar, Greeting, Decision, CTA, Readiness und Tagesplan auf dieselben safe-area-faehigen Inline-Tokens ausgerichtet
- [x] Full-Bleed fuer Today-Text und Primary CTA entfernt; Background- und Overlay-Flaechen bleiben bewusst unabhaengig
- [x] Flexible Kinder mit `box-sizing: border-box`, `min-width: 0` und begrenzter Inhaltsbreite abgesichert
- [x] Briefing- und Screen-Transition-Endzustaende auf `transform: none` normalisiert; Cleanup laeuft auch bei abgelehnter oder geworfener View Transition
- [x] Historischer P1-Befund auf Samsung belegt: Greeting, Hero, CTA und Tagesplan starteten bei x=0, waehrend der Header bei x=17,28 CSS px lag
- [x] Finaler Samsung-Befund belegt eine gemeinsame linke Grundlinie von x=17,28 CSS px und eine CTA von x=17,28 bis x=342,72 bei 360 CSS px
- [x] Programmatische Geometrie bei 360, 390 und 412 CSS px bestanden; `scrollWidth === clientWidth` in allen drei Zustaenden
- [x] Android Font Scale 1.0, 1.3 und 1.5 physisch ohne linkes Clipping geprueft und anschliessend auf 1.0 zurueckgesetzt
- [x] DE, EN und TR kalt gestartet, physisch aufgenommen und mit demselben Geometrie-Checker bestanden; die Ausgangs-Locale TR wurde wiederhergestellt
- [x] Compact Reopen und Skip bei normaler Motion physisch geprueft; kein Rest-Transform und keine aktive Transition-Klasse
- [x] Reduced Motion per WebView-Emulation in derselben CDP-Session geprueft; alle Briefing-Endelemente lagen bei `transform: none`
- [x] 4 fokussierte Testdateien mit 33/33 Tests sowie Gesamtsuite mit 110/110 Testdateien und 517/517 Tests bestanden
- [x] TypeScript, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Finale APK mit 54.613.550 Bytes und SHA-256 `A7AA6E62FF192CA1FF8A0614C30EEE440224B57C0AC05175C781D20835F148D3` auf Samsung SM-S931B installiert und kalt gestartet
- [x] Kryvio-Prozesslog ohne FATAL-, AndroidRuntime-, Uncaught-, TypeError-, ReferenceError- oder ANR-Treffer
- [ ] Full- und Update-Reopen wurden nicht durch Veraendern von Receipt oder Prepared Activity erzwungen; deren Geometrie bleibt automatisiert und durch die bestehende lokale Reveal-Evidenz belegt
- [x] Keine Product-Truth-, Recommendation-, Readiness-, DayContext-, Trigger-, Persistenz-, Subscription-, Navigation-, Backend- oder API-Logik geaendert

## System Starter Plan Localization 2026-07-22

- [x] Stabilen Key `kryvio.full_body_starter` und zentrale DE-/EN-/TR-Displaynamen eingefuehrt
- [x] Neue Starterplaene speichern einen locale-neutralen kanonischen Titel; keine bestehende Zeile migriert oder umbenannt
- [x] Legacy-Erkennung verlangt bekannten Titel plus stabile Systemherkunft; Name-only-Erkennung ist ausgeschlossen
- [x] Frei benannte Nutzerplaene und Kryvio-aehnliche Nutzernamen bleiben auf allen Locales unveraendert
- [x] Today, Training, Planliste, Verlauf, Plan-Detail und Session verwenden den gemeinsamen Display-Resolver
- [x] Today nutzt beim Locale-Wechsel sofort die aktuelle UI-Locale fuer Systemplannamen, ohne Product Truth zu veraendern
- [x] Unveraendertes Speichern eines lokalisierten Systemlabels behaelt den vorhandenen Rohwert; echte manuelle Umbenennung bleibt moeglich
- [x] Screenreader-Name entspricht dem sichtbaren Planlabel
- [x] Fokustests bestanden: 5 Testdateien, 40/40 Tests
- [x] Gesamtsuite bestanden: 113 Testdateien, 534/534 Tests
- [x] Typecheck, Lint, Web-Build, Mobile-Build, Capacitor Sync und Android Debug Build bestanden
- [x] Finale APK auf Samsung SM-S931B installiert; DE, EN und TR auf Today und Training physisch geprueft
- [x] App-Neustart in TR und Plan-Detail read-only geprueft; Editor ohne Speichern geschlossen
- [ ] Workout-Session physisch mit dediziertem Wegwerf-QA-Konto pruefen; auf dem verbundenen persoenlichen Konto wurde bewusst keine Session erzeugt
- [x] Keine Plan-, Workout- oder Historien-Produktionsdaten, Workout-Inhalte, Uebungen, IDs, Recommendation-, Adaptive-, Product-Truth-, API- oder Subscription-Logik geaendert; QA-Locale auf TR zurueckgesetzt

Vollstaendiger Vertrag und Evidenz: `docs/kryvio-wow/SYSTEM_STARTER_PLAN_LOCALIZATION.md`.

## Offline-, Timeout- und Cold-Error-Kompositionspass 2026-07-22

- [x] Cold Offline, Timeout, Bootstrap-Datenfehler und Auth-Fehler als kompakte Cold-State-Komposition im oberen Mittelfeld umgesetzt; kein Transform-Hack und keine zentrale Mega-Card
- [x] Gueltige Session bleibt bei Offline-, Timeout- und Datenfehlern erhalten; `Anderes Konto` ist tertiaer und Retry die einzige dominante Aktion
- [x] Today und Recovery behalten vorhandene Product Truth bei Refresh-Fehlern sichtbar und zeigen Offline/Freshness als kompakten Inline-Hinweis
- [x] Retry besitzt synchronen Single-Flight-Schutz, Busy-State und mindestens 48 dp; erfolgreicher Reconnect zeigt nur nach real abgeschlossenem Refresh kurz `Aktualisiert`
- [x] DE-/EN-/TR-Copy, lokalisierte Aktualisierungszeit, semantische Rollen, `aria-busy`, Fokus und Reduced Motion umgesetzt
- [x] Gerenderte QA bei 360, 390 und 412 CSS px, 360 x 568, Schriftfaktor 1.5 und Reduced Motion ohne horizontalen Overflow bestanden
- [x] Fokussierte Tests bestanden: 3 Testdateien, 20/20 Tests
- [x] Gesamtsuite bestanden: 115 Testdateien, 553/553 Tests
- [x] Typecheck, Lint, Web-Build, Mobile-Build, Capacitor Sync und Android Debug Build bestanden
- [x] Debug-APK gebaut: 54.494.900 Bytes, SHA-256 `0DCC1B5065FD652891DB107C0CF3A3908B52B2A131B72D7C8BA9053E77E85BB7`
- [ ] Aktuelle APK installieren und Cold Offline, Cached Offline, Timeout, Datenfehler, Auth-Fehler, Reconnect, TalkBack und Rotation physisch auf Samsung pruefen; das Telefon ist laut Nutzer derzeit nicht angeschlossen
- [x] Keine Auth-, Session-, Offline-Queue-, Retry-, Bootstrap-, Product-Truth-, Account-, Navigation- oder Fehlerklassifikationsvertraege geaendert; kein Deployment

## Morning Briefing Physical Motion QA 2026-07-22

- [x] Bestehende `full`-, `compact`- und `update`-Architektur, Receipt-/Day-Key-Vertrag, echte Preparation Steps, Visibility Pause, Reduced Motion und Exit Cleanup erneut geprueft
- [x] Keine Motion-Dauer veraendert: Entry 260 ms, Step 220 ms, Stagger 170 ms, Decision 220 ms, Compact 140 ms, Root Transition 180/200 ms
- [x] Briefing-Fokustests bestanden: 6 Testdateien, 55/55 Tests
- [x] Gesamtsuite bestanden: 115 Testdateien, 553/553 Tests
- [x] Typecheck, Lint, Web-Build, Mobile-Build, Capacitor Sync und Android Debug Build bestanden
- [x] Workspace-Identitaet dokumentiert: Branch `main`, HEAD `cb9c3d5e99489476cc07a00260143fe62ddebb0a`, 149 vorhandene geaenderte/unversionierte Eintraege
- [x] Zielartefakt dokumentiert: Version Name 45.1, Version Code 46, APK 54.494.900 Bytes, SHA-256 `0DCC1B5065FD652891DB107C0CF3A3908B52B2A131B72D7C8BA9053E77E85BB7`
- [ ] APK installieren und Full, Compact, Reduced Motion, Skip, Back, Background/Foreground, Display aus/an, Rotation und TalkBack mit mindestens 60 FPS physisch aufnehmen; `adb devices -l` lieferte keine Device-Zeile
- [ ] Update-Modus physisch nur mit echtem vorhandenen `reopensBriefing=true`-Ereignis pruefen; ohne echten QA-Datensatz bleibt dieser Nachweis blockiert
- [ ] Device ID, Animatorwerte, Font Scale, Locale, installierte Version und Runtime-Log erfassen; ohne verbundenes Samsung nicht abrufbar
- [x] Kein QA-Event, Receipt-Reset, Timing-Workaround, Mock-Step oder Motion-Reparatur ohne sichtbare physische Evidenz eingefuehrt

## Atomic Runtime Locale Switch 2026-07-22

- [x] Einen unveraenderlichen Mobile-Presentation-Snapshot mit monotoner Revision eingefuehrt
- [x] Today, Recovery, Coach, Membership sowie gemeinsame Web-/Android-Daily-View-Models explizit an die aktive `presentationLocale` gebunden
- [x] Web-Provider und Android-Shell aktualisieren `lang`, `dir` und `data-kryvio-locale` vor dem Paint
- [x] Doppeltes Web-Locale-Dispatch entfernt; Mobile-Locale-Persistierung loest keinen Bootstrap-Refetch mehr aus
- [x] Lokalisierter transienter Profile-Status wird vor dem Wechsel geloescht
- [x] `Devices & Privacy`, `Geräte & Datenschutz` und `Cihazlar ve gizlilik` konsistent korrigiert
- [x] Commit-Trace EN -> DE -> TR -> EN sowie Restart-, OAuth-, Logout/Login- und Account-Isolation-Vertraege automatisiert belegt
- [x] Fokussierte Suite bestanden: 4 Testdateien, 42/42 Tests
- [x] Gesamtsuite bestanden: 116/116 Testdateien, 561/561 Tests
- [x] Typecheck, ESLint, Next-Build, Mobile-Build, Capacitor Sync und Android-Debug-Build bestanden
- [x] APK: 54.521.841 Bytes, SHA-256 `D4C729D1232BC34AE9A19DC93A855F320EB44BD951DFE33F7294846499CE1A73`
- [ ] 120-FPS-Samsung-Aufnahme EN -> DE -> TR -> EN, Frame-fuer-Frame-Pruefung, Scrollposition und Netzwerk-Trace: extern blockiert; ADB und Windows PnP zeigten nach Transport-Neustart kein angeschlossenes Geraet
- [x] Keine Product-Truth-, Recommendation-, Readiness-, Confidence-, Entitlement-, API- oder Datenbanklogik geaendert; kein Deployment und kein Commit

## Decision-scoped Confidence Presentation 2026-07-23

- [x] Confidence auf Today, Recovery, Coach und im Evidence Sheet eindeutig auf die konkrete canonical Recommendation begrenzt
- [x] Empfehlungstitel steht unmittelbar vor `Sicherheit dieser Empfehlung`; Prozentwerte und globale Confidence-Badges bleiben ausgeschlossen
- [x] `Fuer diese Empfehlung verwendet` zeigt ausschliesslich canonical `recommendation.evidence`
- [x] Verfuegbare, aber nicht verwendete aktuelle oder veraltete Signale werden getrennt und nur bei tatsaechlicher Relevanz gezeigt
- [x] Canonical `missingSignals` bleiben getrennt sichtbar; fehlende nicht verwendete HRV wird bei einer Proteinempfehlung nicht als relevante Luecke dargestellt
- [x] Recovery-Fallback ohne passende canonical Recommendation zeigt keine Recommendation-Confidence
- [x] Today, Recovery und Coach konsumieren denselben Recommendation-/Evidence-Snapshot mit identischer ID und Version
- [x] DE-/EN-/TR-Copy und Screenreader-Zusammenfassung auf den Recommendation-Scope aktualisiert
- [x] Fokussierte Tests bestanden: 6 Testdateien, 77/77 Tests
- [x] Gesamtsuite bestanden: 122 Testdateien, 593/593 Tests
- [x] Typecheck, Lint, Web-Build, Mobile-Build, Capacitor Sync und Android Debug Build bestanden
- [ ] Aktuelle APK auf Samsung installieren und Today-, Recovery-, Coach- sowie Evidence-Sheet-Darstellung physisch pruefen; `adb devices -l` lieferte keine Device-Zeile
- [x] Keine Confidence-Berechnung, Recommendation-Priorisierung, Product Truth, Readiness, Signal Coverage, Health-Logik oder Coach-Provider-Vertraege geaendert; kein Deployment und kein Commit

## Final Runtime Regression: Locale, Startup und Navigation 2026-07-23

- [x] Kombinierten Stand ohne neue Produktentwicklung eingefroren und erneut als Mobile-, Capacitor- und Android-Artefakt gebaut
- [x] Fokussierte Runtime-Vertraege bestanden: 16 Testdateien, 117/117 Tests
- [x] Vollstaendige Suite bestanden: 125/125 Testdateien, 607/607 Tests
- [x] Typecheck, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build bestanden
- [x] Atomare Locale-Commits EN -> DE -> TR -> EN automatisiert ohne gemischten Systemcopy-Snapshot belegt
- [x] Alle 20 gerichteten Root-Tabwechsel, Rapid-Tap-Coalescing und nichtleerer Ziel-Skeleton-Vertrag automatisiert belegt
- [x] Cold-Start-Skeleton, accountgebundener Cache, Single Flight, stale/offline Fallback und Startup-Metrikvertrag automatisiert belegt
- [x] Decision-spezifische Confidence, canonical Evidence sowie Today-/Recovery-/Coach-ID- und Versionskonsistenz automatisiert belegt
- [x] Full-, Compact- und echtes Update-Briefing werden ausschliesslich aus Receipt und realer Prepared Activity aufgeloest; kein QA-Event und kein Receipt-Reset erzeugt
- [x] Locale-sichere System-Food-Aliase und unveraenderte User-/Provider-Namen automatisiert belegt
- [x] Aktuellen synthetischen, nicht persistierenden Meal-Demo-Screen bei 390 x 844 in EN, DE und TR gerendert
- [x] Deutsche Demo-Namen sichtbar belegt: `Gegrilltes Haehnchen`, `Basmatireis`, `Tomatensalat`
- [x] Browser-QA blieb ohne Console Error; keine Mahlzeit wurde bestaetigt oder gespeichert
- [x] Finales APK: 54.688.437 Bytes, SHA-256 `EB7D1314CD353B366DA796DD653F8B060BE418928121CC6A32968E33B421C26D`
- [x] Samsung SM-S931B (`RFCY30S2LDW`) erneut erkannt und dasselbe APK per `adb install -r` mit Exit 0 installiert; bestehende App-Daten und Session blieben erhalten
- [x] Installierte Version 45.1 / Code 46 sowie `com.kryvio.app/.MainActivity` verifiziert
- [x] Kaltstart erfolgreich: Android `LaunchState: COLD`, `TotalTime: 411 ms`; dies ist keine Messung bis First Meaningful Content
- [x] Laufenden Full-Briefing-Zustand auf dem Samsung aufgenommen; kein FATAL-, AndroidRuntime-, ANR- oder Prozessabsturz-Treffer im Installationslog
- [ ] 120-FPS-Aufnahmen fuer Locale und Root Tabs: physisch blockiert
- [ ] 60-FPS-Aufnahmen fuer Briefing und Cold Start: physisch blockiert
- [ ] Cold-/Cached-Start bis First Meaningful Content auf dem aktuellen APK messen: physisch blockiert; keine Activity-Zeit als Ersatz ausgegeben
- [ ] Evidence Sheet, Android Back, Offline/Reconnect, Reduced Motion und Font Scale 1.3/1.5 auf dem aktuellen APK pruefen: physisch blockiert
- [ ] Full/Compact/Update des aktuellen APK aufnehmen; Update bleibt zusaetzlich von einem echten `reopensBriefing=true`-Ereignis abhaengig
- [x] Kein Emulator-AVD war lokal konfiguriert; es wurde kein Ersatz als Samsung-Abnahme ausgegeben
- [x] Keine Product-Truth-, Recommendation-, Readiness-, Confidence-, Persistenz- oder Nutzerdatenmutation vorgenommen
- [x] Kein Deployment, keine Production-Promotion und kein Commit erstellt

Aktueller Release-Status fuer diese Matrix: **automatisierte und gerenderte
Regression sowie Installation/Kaltstart bestanden; die vollstaendige
120-/60-FPS-, Interaktions-, Offline- und Accessibility-Matrix bleibt offen.**

## P0 Runtime Touch Fix 2026-07-23

- [x] Android-WebView-P0 reproduziert: echter Touch erreichte Button und React-Root, aber der ungebundene Root-Frame-Scheduler warf `Illegal invocation`
- [x] Receiver-sichere Frame-Scheduler-Wrappers eingefuehrt; Root-Route, Header, aktiver Tab und Content bleiben ein atomarer Snapshot
- [x] Regression fuer Android-WebView-Receiver hinzugefuegt; fokussiert 6/6 Tests bestanden
- [x] Gesamtsuite: 125/125 Testdateien, 608/608 Tests; Typecheck, ESLint, Web-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build gruen
- [x] Debug-APK auf Samsung SM-S931B installiert; Version 45.1/Code 46; SHA-256 `7DB6B6C1A7346C7F5232FF4EE4FE3EEE580E130882E8B4C59D524CF7D7AF79CC`
- [x] Physisch geprueft: alle fuenf Root-Tabs, Account-Back, Android-Back aus Recovery sowie Quick-Add-Open/Close ohne verbleibendes Overlay
- [x] Aktuelle Samsung-Screenshots fuer Today, Nutrition und Recovery nach dem Fix gesichert; Recovery wurde nach einem kalibrierten echten Bottom-Tab-Tap aufgenommen
- [x] Keine Product-Truth-, Recommendation-, Readiness-, Nutrition-, Training-, API-, Auth- oder Subscription-Logik geaendert; keine Nutzerdaten geschrieben
- [ ] 120-FPS-Video, Full/Compact/Update-Briefing, Offline/Reconnect, Scanner, Health, Kauf und persistente Write-Flows weiterhin nur mit dediziertem QA-Konto pruefen

Vollstaendiger Befund: `docs/kryvio-wow/P0_RUNTIME_TOUCH_AUDIT.md`.

## P0 Reliability Recovery 2026-07-25

- [x] QA-only, privacy-sichere Pointer-, Action-, Navigation-, Lifecycle- und Overlay-Instrumentierung implementiert
- [x] Geschlossene Sheets, Modals und Fullscreen-Flows aus dem DOM entfernt; Backdrop-Close auf echten Backdrop begrenzt
- [x] Zentralen `ActionGate` fuer synchrone Single-Flight-, Cancel-, Timeout- und Error-Freigabe eingefuehrt
- [x] Nutrition, Coach, Training, Workout, Check-in, Reflection, Supplements und Onboarding gegen Doppeltaps gehaertet
- [x] Barcode-Handoff wartet auf Scanner-Cancel und Lifecycle-Settling
- [x] Workout-Drafts serialisiert; Zwischenstaende werden auf den neuesten Write zusammengefasst und beim Backgrounding gespeichert
- [x] Check-in-Offline-Queue account-, environment-, Day-Key- und idempotency-gebunden erweitert
- [x] Gesamtsuite 128/128 Testdateien und 619/619 Tests
- [x] Typecheck, ESLint, Next-Build, Mobile-Build, Capacitor-Sync und Android-Debug-Build gruen
- [x] Finales APK auf Samsung SM-S931B installiert: 54.688.563 Bytes, SHA-256 `F1C766063582693B7957FB10679BF970B3669C293A774E2AB7C4DBD59982C878`
- [x] Exakter physischer Root-Vertrag: 50/50 Uebergaenge, 0 Fehler, genau ein aktiver Tab, kein Overlay-Rest
- [x] Morning Briefing und Quick Add per trusted Android-Touch geoeffnet; Android Back entfernt Fullscreen/Sheet vollstaendig
- [x] Account per Touch geoeffnet; Android Back kehrt atomar zu Today zurueck
- [x] Zehn gecachte Force-Stop-Kaltstarts gemessen: TTFMC/Decision/Interactive Median 229,1 ms, langsamster Lauf 246,9 ms
- [x] Offline-Kaltstart zeigt Cached Today und Decision; Primary Retry nach Reconnect stellt Root Today und alle Tabs wieder her
- [x] Logcat und Process Exit History ohne Kryvio-Crash, ANR oder `Illegal invocation`
- [ ] Mutierende Golden Paths, Zwei-Account-Isolation, Kamera-Rotation und Billing physisch mit dedizierten QA-Konten pruefen
- [ ] 120-FPS-Video und TalkBack-/Grossschrift-Restmatrix erfassen

Vollstaendiger aktueller Befund:
[P0 Reliability Recovery](./P0_RELIABILITY_RECOVERY.md).

## Premium Membership Visual Experience - historical initial pass 2026-07-26

- [x] Semantische Free-/Pro-/Ultra-/Selected-/Current-Tokens zentralisiert
- [x] Kontrollierten Free-/Pro-/Ultra-Selector fuer Web und Mobile integriert
- [x] Genau einen ausgewaehlten Plan-Hero mit capability-basierten 0/30/90 Tagen
- [x] Free-Copy auf manuelles Tracking und grundlegendes Workout-Logging begrenzt
- [x] Pro-Violett- und Ultra-Cyan-Identitaet ohne neue Fachlogik implementiert
- [x] Ultra-Intelligence-Signatur ohne Fake-Daten oder AI-Sternsymbol
- [x] Prepared Activity bleibt bei leerer canonical Activity vollstaendig verborgen
- [x] Providerpreis ausschliesslich aus `formattedPrice`; kein Fallbackpreis
- [x] Loading, Error, Closed Beta, Pending, Current, Grace und Expired gerendert
- [x] Manage Subscription, Restore Purchases, Fair Use und Terms sichtbar
- [x] Kontextuelle Pro-/Ultra-Gates auf dieselbe Planidentitaet migriert
- [x] DE/EN/TR, 360/390/412 px, Font Scale 1.5 und Reduced Motion gerendert
- [x] CDP-Pointer-, Einzelauswahl-, Click- und Overflow-Matrix bestanden
- [x] Vier validierte Desktop-60-fps-Planwechsel-Aufnahmen erstellt
- [x] Fokussiert 36/36, gesamt 631/631 Tests; Typecheck, Lint und alle Builds gruen
- [x] Debug-APK erzeugt: 54,619,151 Bytes, SHA-256
  `9284C213C199F587E4ED4001BC6EF038AF847437E45774458114A4D6B24C6FC4`
- [x] Exaktes APK spaeter auf Samsung installiert und physisch geprueft;
  Evidenz unter `output/android/membership-premium-physical-2026-07-26/`
- [ ] Ultra mit echter Prepared Activity aufnehmen; kein canonical Event im
  sicheren QA-Harness
- [ ] Google Play Internal Testing fuer realen Kauf/Restore/Pending/Grace

Keine Billing-, Entitlement-, Capability-, Quota-, Provider-, Product-Truth-
oder Production-Checkout-Logik wurde veraendert. Kein Commit und keine
Production-Promotion wurden erstellt.

## Historische Membership Micro-Polish Evidence 2026-07-27

- [x] Current-Hero ohne doppelte `Current plan`-/`Trial`-Darstellung
- [x] Free-/Pro-Preview mit erhaltenem Preview- und Current-Plan-Kontext
- [x] Zentrale englische Metriken `30-Day Analytics` und
  `90-Day Intelligence`
- [x] Wiederholende, abgetrennte Supporting-Copy entfernt
- [x] Normale Hero-Hoehe von 355,83 auf 304 CSS px reduziert
- [x] 210-ms-Crossfade, Latest-Wins und Reduced-Motion-Sofortcommit unveraendert
- [x] Browsermatrix 18/18 bei 360/390/412, DE/EN/TR und Font 1.3/1.5
- [x] 0 Blank Frames, 0 Selector-/Hero-Mismatches, 0 horizontaler Overflow
  und 0 Pointer-Fehler
- [x] Auf Samsung sichtbaren 1.5-Einzelbuchstaben-Umbruch behoben
- [x] Finales APK auf Samsung installiert und Current/Preview, Font 1.3/1.5,
  Reduced Motion sowie schnellen Planwechsel geprueft
- [x] Runtime-Log ohne Crash, ANR, `TypeError` oder ungefangenen Fehler
- [x] Geraet auf Font Scale 1.0 und Animationsskalen 0.5 zurueckgesetzt
- [x] Fokussiert 20/20, gesamt 631/631 Tests; Typecheck, Lint, Web, Mobile,
  Capacitor und Android Debug gruen
- [x] Finales APK: 54.619.593 Bytes; SHA-256
  `48982F46748F651700544156863910C94264E2399AA8AE4D92011A159FF6BD9B`
- [x] `VISUAL_QA.md`, Master Status, Test Evidence, Evidence Index,
  Membership Contract und Release Scorecard auf aktuelle Wahrheit konsolidiert
- [ ] Google Play Internal Testing fuer echten Kauf/Restore/Pending/Grace
- [ ] Externe Legal-Freigabe und physischer TalkBack-Durchlauf

Kein Commit, Push, Deployment oder Store-Upload wurde erstellt.

## Golden Paths, Data Durability und Multi-Account Gate 2026-07-27

- [x] Aktuellen Git-, Migration-, APK-, Device- und Backend-Stand inventarisiert
- [x] Tracked-Diff-Backup ausserhalb des Repositories erstellt und gehasht
- [x] Golden-Path-Ausfuehrungsplan erstellt
- [x] Workout Start-/Update-/Finish-Idempotenz und Write Ordering gehaertet
- [x] Offline Completion gegen spaete Active-Drafts abgesichert
- [x] Additive One-Live-Session-Migration erstellt
- [x] Canonical Coach Proposal, Diff, stale Resolve und Replay gehaertet
- [x] Onboarding Resume mit Draft und Schritt accountgebunden umgesetzt
- [x] Privacy Export Scope, Vollstaendigkeit, Redaction und Delete-Vertrag
  erweitert
- [x] Physisch gefundenen Account-Back-Fehler behoben und auf Samsung erneut
  bestanden
- [x] Root-Tabs 5/5, Membership Preview 3/3, Background/Foreground und
  Runtime-Log auf aktuellem APK geprueft
- [x] Zehn Kaltstarts instrumentiert; First Meaningful Content Median
  228,6 ms, langsamster Lauf 243,8 ms
- [x] 134/134 Testdateien und 662/662 Tests bestanden
- [x] Typecheck, ESLint quiet, Next.js, Mobile Vite, Capacitor Sync und
  Android Debug bestanden
- [x] Aktuelles APK installiert: 54.620.613 Bytes; SHA-256
  `24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C`
- [ ] QA Account A fuer mutierende Nutrition-, Workout- und Offline-Flows
- [ ] QA Account B fuer physische Account-Isolation
- [ ] Loeschbares QA-Konto fuer Privacy Delete
- [x] Workout-Durability-Migration in freigegebener Preview angewendet und
  One-Live-Session-Guard mit QA A/B remote bestanden
- [ ] Fresh-, Nutrition-, Workout-, Coach-, Zwei-Account-, Offline- und
  Privacy-Golden-Paths physisch abschliessen
- [ ] Google Play Internal Testing und externe Legal-/Betreiberfreigabe

Details: [GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md).

Kein Commit, Push, Deployment, Store-Upload oder Kauf wurde ausgefuehrt.
Remote wurden ausschliesslich die vier explizit freigegebenen Preview-
Migrationen und bereinigte QA-A/B-Vertragstests ausgefuehrt.

## Controlled Preview QA Preflight - 2026-07-27

- [x] QA-Variablennamen geprueft, ohne Werte auszugeben.
- [x] Alle sieben Variablen vorhanden, nicht leer, ignoriert und unversioniert.
- [x] Konfigurierten Ref read-only gegen CLI, Web, Mobile QA und Auth geprueft.
- [x] Erwarteter Preview-Ref stimmt exakt; Production ist getrennt.
- [x] Remote-Migrationsdrift read-only bestaetigt.
- [x] 134/134 Testdateien, 662/662 Tests, Typecheck, Lint und alle Builds gruen.
- [x] APK-Hash lokal und auf Samsung identisch.
- [x] Drei Preview-QA-Identitaeten vorhanden, ohne Werte zu dokumentieren.
- [x] Reconciliation, Baseline, RLS-Plan und lokaler Dry Run erstellt.
- [x] Owner-Freigabe fuer Preview-Baseline-Anwendung.
- [x] Exakt vier genehmigte Migrationen ausschliesslich auf Preview angewendet.
- [x] Migration-History-Paritaet und Follow-up-Dry-Run bestanden.
- [x] Remote-Katalog, RLS, Grants, Storage und Advisors geprueft.
- [x] Legal-, Usage- und Workout-Kernvertraege mit QA A/B bestanden; temporaere
  Testdaten entfernt.
- [ ] Mutierende Golden Paths ausfuehren.

Release-Urteil: **NOT READY - BLOCKERS REMAIN**.

## Remaining Preview Blockers - Abschluss 2026-07-27

- [x] Food-Scan-503 bis zu Provider- und Reconciliation-Phase diagnostiziert.
- [x] Lokalen Preview-QA-Credential-/Signing-Startpfad repariert.
- [x] Reales synthetisches Food-Bild: Analyze, Review, Edit, Confirm, Reload
  und History auf Samsung bestanden.
- [x] Quota Delta exakt eins; idempotenter Confirm-Replay ohne Duplikat.
- [x] Non-Food ohne gespeichertes Meal abgelehnt.
- [x] Mutierendes Offline Check-in Replay fuer QA A und QA B ueber Force Stop
  bestanden; Queue danach leer, je ein Serverdatensatz.
- [x] Owner-, Environment-, Project-, Request-, Idempotency- und Day-Key-
  Bindings geprueft.
- [x] QA-Test-Clock ohne Systemzeit- oder `Date`-Monkeypatch implementiert.
- [x] N -> N+1 nach Force Stop; History N erhalten, kein Meal verschoben,
  keine doppelten Starterdaten.
- [x] 143/143 Testdateien und 699/699 Tests.
- [x] Typecheck, Lint, Next, Mobile, QA-Capacitor-Sync und Android Debug.
- [x] APK 45.2 (47), 54.485.512 Bytes, SHA-256
  `6E38D5364A55A33402A2182BC5DC25AFF0DE9BD3ABF06AE60B99799B3FB0CB68`
  auf Samsung installiert.
- [x] Finaler Online-Start, 5/5 Root-Tabs und Runtime-Log ohne Crash/ANR/
  ungefangenen TypeError.
- [ ] Produktive reversible Coach-Action.
- [ ] QA Delete nach eigener Owner-Freigabe.
- [ ] Google Play Internal Testing und externe Legal-/Betreiberfreigabe.

Kanonischer Bericht:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md).

Release-Urteil: **NOT READY - BLOCKERS REMAIN**.

## Preview Schema Baseline Review - 2026-07-27

- Baseline: 51 Production-equivalente `public` Tabellen bis V48.
- Additiv: Legal/privacy und environment-/day-key-aware Usage.
- Verifikation: One-Live-Workout-Index ist bereits in V30 enthalten und wird
  separat idempotent bestaetigt.
- Lokal bestanden: Neuaufbau, zweite Ausfuehrung, 52 Tabellen, 17
  Kryvio-Funktionen, 16 Trigger, 107 Policies, zwei Buckets, Zwei-Account-RLS,
  Legal-Mutationsschutz, Usage-Idempotenz und Workout-Race-Guard.
- Privacy-Hardening: keine E-Mail-Adresse oder account-spezifischen
  Profildefaults im generierten SQL; Onboarding-Werte bleiben explizit.
- Nicht uebernommen: Production-Owner-Binding und Legacy-Health-Datenloeschung.
- Preview remote angewendet: Baseline, Legal, Usage und Workout-Verifikation.
- Resultat: 52 Tabellen, 52 mit RLS, 17 Funktionen, 16 Trigger, 107 Policies,
  131 Indexes und zwei Buckets.
- QA A/B remote bestanden: Legal-Isolation, Legal-Mutationsschutz,
  Usage-Idempotenz, Usage-Client-Deny und One-Live-Workout-Guard.
- Production bleibt bei 35 Migrationen und 51 RLS-Tabellen unveraendert.
- Kein Commit, kein Push und kein Deployment.

Status:
**PREVIEW BASELINE APPLIED - CORE CONTRACTS PASS; GOLDEN PATHS PENDING**.

## Mutating Preview Golden Paths - Final 2026-07-27

- [x] Preview-Target-Guard vor Remote-Phasen bestanden.
- [x] Fresh-/Onboarding-Zustand und Relaunch mit Reset-Schutz.
- [x] Nutrition und Barcode Save/Replay/Reload.
- [ ] Food Scan: Provider HTTP 503, keine Mahlzeit gespeichert.
- [ ] Next-Day History: sicherer Test Clock fehlt.
- [x] Workout Process Death, Restore, Finish und History auf Samsung.
- [x] Offline Cached Today und Reconnect.
- [ ] Mutierendes Offline Replay physisch.
- [x] Logout A -> Login B; eigener Profil-, Nutrition- und Workout-Zustand.
- [x] Privacy Export V2 A/B; Account Delete nicht ausgefuehrt.
- [ ] Mutierende Coach Action: nicht im aktuellen Product Scope.
- [x] 137/137 Testdateien und 665/665 Tests.
- [x] Typecheck, Lint, Next, Mobile, regulaerer und QA-Capacitor-Sync sowie
  Android Debug.
- [x] Finales APK installiert: 55.957.459 Bytes; SHA-256
  `561273DEE4C4EB9B79B043D28038BDF578C270E84D070A08968DD1E198AFAED7`.
- [x] Finales APK 50/50 Root-Tabs; Laufzeitlog ohne schwere Fehler.
- [x] Kein Commit, Push, Deployment, Store-Kauf oder Production-Zugriff.

Release-Urteil: **NOT READY - BLOCKERS REMAIN**.
