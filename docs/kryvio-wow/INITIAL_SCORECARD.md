# Kryvio - Initial Scorecard

Stand: 2026-07-19

## Ergebnis

- **Ungewichteter Ausgangswert:** **5.04/10**
- **Release-Urteil:** bedingt fuer einen kontrollierten Owner-Test; No-Go fuer Multi-Account Closed Beta, Public Beta und Paid Launch.
- Die Bewertung misst den belegten Zustand, nicht die Menge vorhandenen Codes.

## Belegschluessel

- `R`: physisches Samsung oder Production runtime-verifiziert.
- `A`: automatisierter Test, Typecheck, Lint oder Build.
- `C`: Code-/Schema-Audit.
- `X`: externer Store-/Legal-/Plattformblocker.
- Screenshots liegen unter `artifacts/kryvio-wow-part-01/current-2026-07-19/`; sensible Account-/Picker-Aufnahmen werden nicht verlinkt.

## 42-Punkte-Bewertung

| # | Bereich | Score | Begruendung und Beweise | Screens / Dateien / Tests | Offener Fehler und angewandter Cap |
| --- | --- | ---: | --- | --- | --- |
| 1 | Visueller Ersteindruck | 6.0 | Titanium/Cyan ist eigenstaendig und lesbar; grosse Heroes, lange Screens und Card-Dichte mindern Premiumwirkung. R | Today, Account, Nutrition; Product UI CSS | sichtbare Grossschrift-/320px-Probleme -> max 6 |
| 2 | Design-System | 6.5 | Tokens, Product-UI und Icon Registry existieren; Native/Web nutzen noch parallele Screenlogik und Screen-spezifische Werte. A/C | `packages/product-ui`, `mobile/src/App.tsx` | Migration und Alias-Abbau offen |
| 3 | Branding | 6.0 | K-Monogramm und Cyan sind konsistent; Logo ist teilweise mit Navigation verwechselt. R | Root Topbar, Android assets | Header-Rollen nicht voll eindeutig |
| 4 | App-Icon | 6.0 | echtes Kryvio-Asset statt Emoji/CSS-Platzhalter; Store-/Adaptive-Icon-Abnahme fehlt. C/X | Android mipmap/PWA assets | kein Store Listing oder Pixel-/Masken-QA |
| 5 | Navigation | 6.0 | fuenf Root Tabs sind konsistent, Quick Add erreichbar. Sekundaerscreens zeigen teils Rootnav plus Back. R | Root, Account, Membership | Hardware Back/Modal-Hierarchie nicht voll E2E |
| 6 | Informationsarchitektur | 5.5 | Kernbereiche sind logisch, Account bleibt Sammelbereich mit Doppelzugriffen und zu vielen Modulen. R/C | Account Hub, Settings, Quick Add | Community/System/Produktwerte vermischt |
| 7 | Today | 6.5 | genau eine Decision, gleiche Readiness wie Recovery/Coach; Activity wiederholt sich und Evidence ist nicht immer aktionsnah. R/A | `01-today.png`, Recommendation Tests | keine end-to-end Live-Replan-Bestaetigung |
| 8 | Morning Briefing | 5.5 | Setting, Reminder und Briefinglogik vorhanden; Notification Deep Link/Zeitzone nicht live belegt. C/A | Today, Settings, Notifications | Flow ohne Runtime-Fehler-/Permissionbeleg -> max 6 |
| 9 | Nutrition | 6.5 | reale Totals, Protein-Rest, Mikros, Timeline und globale Suche; lang und teilweise visuell redundant. R/A | `02-nutrition.png`, Nutrition Tests | Meal mutation/reload offen |
| 10 | AI Food Scan | 4.0 | Kamera/Galerie und sicherer Non-food Reject funktionieren; echtes Essen bis Review/Save fehlt. R/A | AI Capture, Food Vision tests | nicht funktional voll belegter Kernflow -> max 4 |
| 11 | Barcode Scan | 6.0 | Nutella via OFF, vollstaendige Makros und 100->200-g-Skalierung live; Kamera-EAN bis Save offen. R/A | `15-18`, Barcode/Nutrient tests | Flow nicht bis Persistenz -> max 6 |
| 12 | Recovery | 6.5 | Meaning-first Range, ehrliche fehlende HRV und Treiber; globaler Current-Status kollidiert mit altem Active Energy. R/A | `04-recovery.png`, Recovery Tests | Freshness-Semantik inkonsistent |
| 13 | Readiness-Vertrauen | 4.0 | Today/Recovery/Coach teilen 33-55; Coach sagt jedoch `HIGH`, Datenbasis `medium`. R | Root-Screens, Coach response | widerspruechliche zentrale Confidence -> max 4 |
| 14 | Body Check-in | 6.0 | Front/Back Map, Mehrfachauswahl und Safety Rules existieren; Draftwerte sind nicht erklaert, TalkBack offen. R/A | `20-21`, Check-in/Safety tests | sichtbare State-Vertrauensfrage und A11y offen |
| 15 | Training Plan Builder | 6.0 | strukturierte Aktivitaeten/Uebungen/Sets/Reps/Gewicht/RPE, kein Freitext-only Editor. R/A | `25-training-plans.png`, Template tests | CRUD Save/Reload auf Geraet offen |
| 16 | Workout Session | 4.0 | Sessionmodell, Timer und Statuscode vorhanden; Start/Satz/Pause/Restart/Finish nicht live belegt. A/C | Workout Session API/tests | nicht belegter Kernflow -> max 4 |
| 17 | Training Progression | 4.5 | History/Last Performance/PR-Modelle vorhanden; 0-Minuten-Sessions und kein realer Abschlussnachweis. R/A | Training History, Workout tests | Produktbedeutung noch unklar |
| 18 | AI Coach | 6.0 | echte Antwort mit Nutzerdaten, Evidence, Disclaimer und Actions; ca. 19 s und Confidence-Widerspruch. R/A | `26-coach-response.png`, AI schema tests | Fehlerfallback vorhanden, Action-E2E offen -> max 6 |
| 19 | Recommendations | 5.0 | deterministisches Ranking/Invalidierung vorhanden; Evidence/Action-Versionen wirken nicht immer kohaerent. R/A | Core intelligence tests | Live Replan/Persistenz nicht belegt |
| 20 | Ultra Experience | 5.0 | Decision, Recovery, Evidence und Coach zeigen Richtung; Membership ist noch stark Feature-/Statusliste, uebernommene Arbeit wenig sichtbar. R/C | Today, Recovery, Membership | Feature-/Limitdarstellung -> max 5 |
| 21 | Free/Pro/Ultra-Differenzierung | 5.5 | Capability Matrix trennt Tracking von Intelligence; Legacy-Checks und reale Billing-Synchronisation bleiben offen. A/C | Core entitlements, Bootstrap | Drift in Randpfaden |
| 22 | Membership | 5.0 | aktueller Ultra-Beta-Status, Restore und Planvergleich sichtbar; keine echten Produkte/Preise im Store belegt. R/X | `08-membership.png` | Kaufzustaende nur Code/Test |
| 23 | Billing | 4.0 | Stripe-/Google-Serverpfade und Idempotenz existieren; Production gesperrt, Play Internal Testing fehlt. A/C/X | Billing routes/tests | nicht funktionierendes reales Billing -> max 4 |
| 24 | Reports | 5.0 | Analytics API und Weekly Review vorhanden; datenarme Reihen und narrative Qualitaet nicht voll runtime-belegt. R/A | Recovery Analytics, Report tests | mehrere leere/partielle Datenreihen |
| 25 | Devices | 5.5 | Quellen, Permissions, letzter Sync und Aktionen vorhanden; `10/10` wird als Datenabdeckung missverstanden. R/A | `22-devices.png` | Copy-/Statusfehler, partial/revoke offen |
| 26 | Health Sync | 5.0 | reale Schlaf-, RHR-, HR- und Step-Records; HRV/aktive Energie/Workouts fehlen im Fenster, globale Queue ist unsicher. R/A/C | Health adapter/tests | P0 account isolation und per-signal freshness |
| 27 | Supplements | 6.0 | Routinen, Logs, Form mit Zahl+Einheit+Zeit und Reminder sichtbar. R/A | `23-24`, Supplement tests | `28.001 g`, Reminder/Timezone E2E |
| 28 | Settings | 5.5 | Locale, Briefing, Consents, Export/Delete und Legal vorhanden; langer Card-Stack. R/A | Profile/Settings | Privacy-Funktionen nicht vollstaendig belegt |
| 29 | Onboarding | 4.0 | 18+-Gate, 7 Phasen und idempotenter Endpoint existieren; Fresh-account Plan-Save/Resume nicht runtime-belegt. A/C | Onboarding tests | kritischer Erstnutzerflow unbewiesen -> max 4 |
| 30 | Lokalisierung | 6.0 | EN-Fallback und Profilpersistenz vorhanden; einzelne System-/Startertexte, Zahlen und Labels bleiben gemischt. R/A | i18n files, locale tests | grosse Schrift schneidet Tablabels ab -> max 6 sichtbar |
| 31 | Content Design | 5.5 | Safety Copy ist ruhig und ehrlich; technische Labels, englische Resttexte und doppelte Erklaerungen bleiben. R/C | Health, Coach, Community | Terminologie-Audit offen |
| 32 | Accessibility | 4.5 | Touchziele/Labels vielfach vorhanden; grosse Schrift bricht Navlabels, TalkBack/Body Map/Charts unbewiesen. R/C | `28-large-font.png`, source audit | erhebliche A11y-Luecke, kein vollstaendiger Runtime-Test |
| 33 | Performance | 5.5 | Mobile 321 kB groesster Chunk und Cold Start ohne Crash; Kern-Webrouten 521-549 kB, AI ~19-20 s. A/R | Next/Vite builds, device launch | First Load ueber Ziel, AI-Latency |
| 34 | Offline Reliability | 3.0 | lokale Queue existiert, aber account-ungebunden; Food Search meldet offline faelschlich keinen Treffer. R/C | offline queue, `31-offline-food-search.png` | Datenleck-/Fehlroutingrisiko; vor Multi-Account blockiert |
| 35 | Privacy | 3.5 | RLS/Serverwrites/Fotoloeschung stark; Health-Retry unverschluesselt, Export laesst Intelligence-Daten aus. A/C | Privacy API, Native storage | P0 Queue + unvollstaendiger Export |
| 36 | Security | 4.0 | 50/50 Tabellen RLS, Auth Guards und 0 npm Prod-Vulns; Accountwechsel-Queue kann fremde Writes senden. A/C | RLS audit, offline queue | moegliche Accountverwechslung -> harte Release-Sperre |
| 37 | Legal Readiness | 3.0 | Offline-Seiten und Supportadresse vorhanden; Production zeigt fehlende Betreiberangaben, Fachpruefung offen. R/C/X | `/impressum`, `lib/legalConfig.ts` | rechtliche Platzhalter -> max 3 |
| 38 | Tests | 6.5 | 60 Dateien/247 Tests, Typecheck/Lint/Build gruen; keine gerenderte Component- oder automatisierte E2E-Suite. A | Vitest, Next, Android build | Kernflows nur manuell/teilweise |
| 39 | Gesamte Produktkonsistenz | 5.5 | eine Datenbasis und Root-Tabs, aber parallele Web/Native Screens, Status-/Copy-Drift und monolithische Controller. R/C | App, FitCoreProvider, Product UI | authoritative View-Model fehlt |
| 40 | Closed-Beta-Bereitschaft | 3.0 | Owner-Single-Account testbar; Multi-Account Queue, Kern-E2E und Privacy-Cleanup blockieren fuenf Tester. Gesamtaudit | Release Blockers | P0 vor externer Closed Beta |
| 41 | Public-Beta-Bereitschaft | 2.5 | zusaetzlich Legal, Delete, Accessibility, Support, Store und reale Accountwechsel fehlen. Gesamtaudit | Release/External Blockers | mehrere P0/P1 und externe Gates |
| 42 | Paid-Launch-Bereitschaft | 2.0 | Billing/Restore, Legal, Store Listing, Release Signing und Consumer-E2E nicht freigegeben. A/C/X | Billing/Legal/Android | Billing max 4; Legal max 3; Launch klar No-Go |

## Staerkste Bereiche

1. Deterministische Naehrwertskalierung und Recovery-Fachlogik.
2. Root-Kohärenz von Today, Recovery und Coach.
3. Reale Health-Connect-Diagnose mit ehrlichen No-Data-Signalen.
4. RLS-/serverseitige Mutationsgrundlage.
5. Breite Unit-/Build-Baseline ohne Compilerfehler.

## Schwaechste Bereiche

1. Account-Isolation und Verschluesselung der Native Offline-/Health-Queues.
2. Workout Session vom Start bis Restore und Abschluss.
3. AI Food Scan mit echtem Essen bis Persistenz und Live Replan.
4. Fresh-account Onboarding bis Starterplan/erste Decision.
5. Billing, Legal und Public-/Paid-Release-Gates.
