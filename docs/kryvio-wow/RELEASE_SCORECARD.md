# Kryvio - Release Scorecard

Stand: 2026-07-29

## Aktuelle Gates

Kanonische Quellen:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md)
und
[COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md](./COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md).

| Bereich | Automatisiert | Physisch/E2E | Urteil |
| --- | --- | --- | --- |
| Vollstaendige Regression | 151/151 Testdateien, 750/750 Tests | aktuelles QA-APK installiert | **PASS** |
| Food Scan | Provider-, Review-, Confirm-, Quota- und Non-Food-Pfade bestanden | Analyze, Edit, Confirm, Reload und History auf Samsung | **PASS** |
| Mutating Offline Replay | Binding-, Idempotenz- und Isolationstests bestanden | Check-in Queue ueber Force Stop, A/B-gebunden, exakt einmal replayed | **PASS** |
| Safe Day Rollover | DST-, Mitternachts- und Zeitzonenwechseltests bestanden | QA-only N -> N+1, N-History erhalten | **PASS** |
| Android-Artefakt | Version 45.2 (47), 54.533.706 Bytes | Samsung-Installation, Coach Home und 5/5 Root-Tabs | **PASS** |
| Runtime-Stabilitaet | Runtime-Audit | Crash / ANR / ungefangener TypeError: 0 / 0 / 0 | **PASS** |
| Coach Action Code | Proposal/Confirm/Apply/Undo, Replay, Stale-, Conflict- und A/B-Vertraege | Coach Home auf Samsung | **PASS** |
| Coach Apply/Undo Preview | Migration, Persistenz-, Replay- und Audit-Tests | echter Preview Proposal/Apply/Reload/Undo/Replay und QA-A/B-Isolation | **PASS** |
| QA Account Delete | sicherer Vertrag vorhanden | nicht autorisiert | **BLOCKED** |
| Billing | lokale Vertraege | Google Play Internal Testing offen | **BLOCKED** |
| Legal / Betreiber | Draft- und Release-Gates vorhanden | externe Freigaben offen | **BLOCKED** |

Aktuelles QA-Debug-APK: SHA-256
`10B6108A22B4885BFE3C66F3CEE5371F560420F1D98AC4B7F6EDACCC3FC3E043`.

Coach-Code-Gate und Preview-E2E: **PASS**. Die Migration wurde bytegenau und
ausschliesslich auf Preview angewendet; Production blieb unveraendert.

**Release-Urteil: NOT READY - BLOCKERS REMAIN.**

Abweichende Zahlen und Bewertungen in den folgenden datierten Scorecards sind
historische Momentaufnahmen.

## Historische Gates vor Abschluss der drei Preview-Blocker

| Bereich | Code | Automatisiert | Physisch/E2E | Urteil |
| --- | --- | --- | --- | --- |
| Vollstaendige Regression | gruen | 137/137 Dateien, 665/665 Tests | finales QA-APK installiert | PASS |
| Web Build | gruen | Next.js 15.5.19, 48/48 statische Seiten | kein neues Production-Deployment | PASS WITH WARNINGS |
| Mobile / Capacitor / Android | gruen | 369 Module, Sync, 309 Gradle Tasks | SM-S931B installiert und gestartet | PASS WITH WARNINGS |
| Product Truth / Bootstrap V8 | unveraendert gruen | volle Regression | zehn Kaltstarts mit accountgebundenem Cache | PASS |
| Nutrition / Barcode | Confirm-, Quota- und Mapping-Vertraege gruen | Idempotenz und Reload gegen Preview | Persistenz physisch sichtbar; Barcode-Kamera/Back belegt | PASS WITH WARNINGS |
| Food Scan | Failure-/Quota-Vertrag gruen | synthetischer Request spart keine Mahlzeit | Provider antwortet 503; kein Happy Path | BLOCKED |
| Workout Durability | Ordering, Replay, terminales Finish und Offline Completion gruen | fokussierte und volle Regression | Process Death, Restore, Finish und History physisch | PASS WITH WARNINGS |
| Coach Actions | canonical Proposal, Diff, stale Reject und Replay gruen | fokussierte Contract-Tests gruen | keine produktive mutierende Action | BLOCKED |
| Fresh Account / Onboarding | Resume, Validation und idempotenter Completion-Vertrag gruen | initialer leerer QA-Zustand und Rerun-Guard | kein zweiter destruktiver Reset | PASS WITH WARNINGS |
| Account Queue Isolation | account- und environmentgebunden | Cache-, Queue- und Retry-Isolation getestet | A -> Logout -> B physisch; mutierendes Offline Replay offen | PASS WITH WARNINGS |
| Logout / Health-/Weight-Retry | Cleanup- und Owner-Vertraege gruen | Fehlerfortsetzung und Restart getestet | physischer A/B-Wechsel ohne alten Content | PASS WITH WARNINGS |
| Privacy Export | Scope, Vollstaendigkeit und Redaction gruen | A/B-Export gegen Preview | keine Tokens und keine Fremddaten | PASS |
| Account Delete | Auth-, Reauth- und Cleanup-Vertrag gruen | Route Contracts gruen | Delete-Account kann ohne lokale Secret-Quelle nicht sicher verifiziert werden | BLOCKED |
| Membership Regression | Membership-Code unveraendert | volle Regression gruen | Free/Pro/Ultra Preview, Scroll, Back und Current physisch | PASS WITH WARNINGS |
| Performance | Cache-First-Instrumentierung gruen | zehn Kaltstarts gemessen | First Meaningful Content Median 228,6 ms | PASS WITH WARNINGS |
| Billing | lokale Vertraege | Contract-Tests | Internal Testing, Providerpreise und RTDN fehlen | BLOCKED |
| Legal | Draft-Gate vorhanden | Routen und Build gruen | Betreiber- und externe Fachfreigabe fehlen | BLOCKED |

## Historisches Release-Urteil dieses Zwischenstands

**NOT READY - BLOCKERS REMAIN**

- Nicht-destruktive Owner-QA des aktuellen APK ist moeglich.
- Externe Multi-Account Closed Beta bleibt blockiert, bis mutierende
  Zwei-Account-, Persistenz-, Offline- und Privacy-E2E physisch bestanden sind.
- Public Beta und Paid Launch bleiben blockiert.
- Aktuelles APK: 55.957.459 Bytes, SHA-256
  `561273DEE4C4EB9B79B043D28038BDF578C270E84D070A08968DD1E198AFAED7`.

Die detaillierte Ausgangsbewertung bleibt in `INITIAL_SCORECARD.md`; diese Datei bildet die aktuelle Gate-Wahrheit ab.

## Teil-5-Qualitaetsbewertung

Die Scores bewerten den finalen Code- und Automationsstand. Bereiche ohne neue physische oder kombinierte Same-Viewport-Evidenz bleiben bewusst unter 8/10.

| Bereich | Score | Beleg und Grenze |
| --- | ---: | --- |
| Morning Briefing | 8/10 | echte Steps, korrekte Tageszeit, Name, eine Frage und Skip physisch belegt; Repeat-Fix nach echtem Skip und 25-Sekunden-Cold-Relaunch bestanden |
| Today | 8/10 | authentifizierter Same-Viewport-Nachweis zeigt eine Decision, eine Primary Action, kompakte Readiness und Plan-Rows; weitere Zustandsmatrix offen |
| Recovery | 8/10 | Current-Day-Fix physisch bestaetigt; meaning-first Hero, vier Treiber, Missing HRV, ein verwendetes Signal und aktuelle Decision belegt |
| Recommendation Consistency | 9/10 | Today/Recovery verwenden dieselbe Recommendation ID/Version; Integrationsvertraege gruen; Coach folgt erst in Teil 9 vollstaendig |
| Evidence | 8/10 | gemeinsames Evidence Sheet physisch geoeffnet; lokalisierte Quelle und Android-Back-Abnahme bestanden; TalkBack-Fokus offen |
| Confidence | 9/10 | eine Mapping-Funktion, `low/medium/high`, kein 100 Prozent, Hero entlastet |
| Progressive Disclosure | 8/10 | Datenbasis, weitere Signale und Evidence liegen hinter expliziten Aktionen |
| Visual Hierarchy | 8/10 | kombinierter Same-Viewport-Nachweis zeigt deutlich kompakteren Hero und Tagesplan im ersten Viewport |
| Information Density | 8/10 | Today zeigt Plan-Rows ohne Scroll im 360x780-CSS-Viewport; exakte Pixel-/Recovery-Metriken bleiben offen |
| Free Experience | 8/10 | brauchbare Basisentscheidung ohne Fake-Ultra oder Start-Paywall automatisiert belegt |
| Pro Experience | 8/10 | Tracking-Status und Tagesplan bleiben vollstaendig; keine kuenstliche Beschneidung |
| Ultra Experience | 8/10 | Briefing und Prepared Activity physisch belegt; Weekly-Review-Reopen-Regression auf finaler APK bestanden |
| Accessibility | 7/10 | Semantik, 48-dp-Vertrag und Status-Live-Region im Code/Test; Schriftfaktor 1.3 ohne horizontalen Overflow physisch, TalkBack/1.5/neue Reduced-Motion-Abnahme offen |
| Performance | 6/10 | kein Fake-Delay und groesster Product-UI-Chunk 375.63 kB; kontrollierter Lauf zeigte Loading nach 4 s und Today nach 9 s, daher kein hoeherer Score |
| Offline | 7/10 | Cached Product Truth und typisierte Zustaende automatisiert; physischer Teil-5-Offlinefall offen |
| Error Handling | 8/10 | Datenfehler von Auth getrennt, Retry primary, anderes Konto secondary; physischer Fehlerzustand offen |

Relevante Dateien: `packages/product-ui/src/daily-intelligence.ts`, `packages/product-ui/src/daily-experience.tsx`, `packages/product-ui/src/daily-copy.ts`, `lib/morningBriefing.ts`, `mobile/src/briefingStorage.ts`, `components/screens/DashboardScreen.tsx`, `components/screens/RecoveryScreen.tsx` und `mobile/src/App.tsx`.

## Readiness Meter Bewertung

| Bereich | Score | Beleg und Grenze |
| --- | ---: | --- |
| Datenwahrheit | 9/10 | Score nur aus `recovery_state`; Range-only erzeugt keinen Mittelpunkt und keinen Analytics-Trendpunkt |
| Komponentenvertrag | 9/10 | Today, Recovery, Briefing, Evidence, Coach Preview und Legacy-Pfade verwenden dasselbe View Model |
| Missing/Stale/Offline | 8/10 | typisierte und lokalisierte Degradation automatisiert belegt; physischer Offlinefall offen |
| Accessibility | 7/10 | vollstaendige Textzusammenfassung und Reduced-Motion-CSS vorhanden; TalkBack und Grossschrift fuer den neuen Meter nicht physisch belegt |
| Visual Quality | 7/10 | semantische Varianten und Card-Reduktion im Code; kein neuer physischer Same-Viewport-After-Nachweis |
| Release Readiness | 7/10 | aktueller kombinierter Build installiert; kontrollierte vollstaendige Samsung-Zustandsmatrix offen |

## Premium Refinement Bewertung

| Bereich | Score | Beleg und Grenze |
| --- | ---: | --- |
| Gemeinsame visuelle Foundation | 8/10 | semantische Tokens, ungeframte Hierarchie, kompakte Rows und fokussierte Regression gruen |
| Today / Briefing | 7/10 | Code und historische Teil-5-Evidenz; kein aktueller authentifizierter After-Render |
| Recovery / Readiness | 7/10 | gemeinsamer Meter und kompakter Root-Vertrag; neue physische Matrix offen |
| Nutrition | 7/10 | Metric-first Header, Makrobalken und kompakte Capture-/Empty-Struktur; realer Save/Reload offen |
| Training | 7/10 | konkrete Hero-Copy und unvollstaendige Kurzsessions; Restore/Finish-E2E offen |
| Coach | 7/10 | direkte Prompts und kompakter Einstieg; Provider- und Action-E2E offen |
| Analytics | 7/10 | eine Hauptmetrik und Disclosure; authentifizierte Zeitbereichsmatrix offen |
| Account/System | 7/10 | Card-Waende reduziert; physische Detail- und Accessibility-Matrix offen |
| Oeffentliche Demo | 8/10 | DE/TR, 360/390/1440, kein Overflow, keine Console-Warnungen, Reduced Motion ohne laufende Animation |
| App-weite Visual Release Readiness | 7/10 | lokale Gates gruen und mehrere aktuelle Samsung-Screens vorhanden; vollstaendige authentifizierte Hauptscreen- und Web-Matrix fehlt |

Ohne frische authentifizierte App-Screenshots wird keine app-weite 8/10-Wertung vergeben.

## Subscription Architecture Bewertung

| Bereich | Score | Beleg und Grenze |
| --- | ---: | --- |
| Zentrale Capabilities | 9/10 | ein typsicherer Core-Vertrag; Legacy-Snapshots werden am API-Rand normalisiert; Screens erfinden keine Policies |
| Free Fairness | 8/10 | drei lokale Tages-Scans, manueller Fallback und keine Sperre eigener Daten automatisiert belegt; Preview-RPC noch nicht real migriert |
| Pro Product | 8/10 | vollstaendiges Tracking und 30-Tage-Analytics; 60/Monat bleibt bewusst `PRODUCT_DECISION_REQUIRED` |
| Ultra Concierge | 8/10 | 90-Tage-Analytics, Coach, adaptive Capabilities und Fair Use physisch sichtbar; echte Store-Entitlement-Matrix offen |
| Quota Trust | 8/10 | Account/Environment/Day Key/Idempotenz im Code und Test; Zwei-Account-Preview-E2E fehlt |
| Membership/Paywall | 8/10 | klare Policy-Copy, direkter Fair-Use-Link, Restore sichtbar, Closed-Beta-Zustand ehrlich; lokalisierte Providerpreise erst mit Storekatalog |
| Billing Security | 7/10 | serverautoritatives Mapping und sichere Pending-/Expiry-Defaults; kein Google-Play-Internal-Test |
| Legal/Fair Use | 6/10 | direkte Offenlegung vorhanden; Texte bleiben Review Draft und Paid Launch bleibt gesperrt |

## P0 Reliability Scorecard 2026-07-25

| Bereich | Score | Beleg und Grenze |
| --- | ---: | --- |
| Touch Input | 9/10 | trusted Android Pointer/Click und 50/50 Root-Uebergaenge; 120-FPS-Video offen |
| Root Navigation | 9/10 | Route, Tab, Screen und Content Key in allen 50 Uebergaengen atomar |
| Overlay Lifecycle | 9/10 | geschlossene Layer unmounted; Briefing/Quick Add per Back ohne Rest |
| Double Submit | 8/10 | zentraler ActionGate und 619/619 Tests; mutierende physische Taps offen |
| Data Durability | 8/10 | Workout Latest Write und Check-in Offline Queue getestet; Process-Death-E2E offen |
| Startup | 8/10 | zehn cached-first Kaltstarts, TTFMC Median 229,1 ms; No-Cache-Konto offen |
| Offline/Reconnect | 8/10 | Cached Today/Decision und Primary Retry bis `reconnected` physisch; mutierendes Offline Replay offen |
| Crash/ANR | 9/10 | finaler Logcat-/Exit-Audit ohne Crash, ANR oder Illegal Invocation |
| Physical Golden Paths | 6/10 | nicht-destruktive Navigation gruen; mutierende Flows ohne QA-Konten bewusst offen |

Aktuelles Urteil:

- P0 Touch-/Navigation-Blocker: **geschlossen**
- Nicht-destruktive Owner-QA: **Go**
- Externe Multi-Account Closed Beta: **No-Go**
- Paid/Public Launch: **No-Go**

Details: [P0 Reliability Recovery](./P0_RELIABILITY_RECOVERY.md).

## Historical Premium Membership Visual Scorecard 2026-07-26

| Bereich | Score | Beleg und Grenze |
| --- | ---: | --- |
| Free Identity | 8/10 | neutrales Graphit ohne Glow, echte Tages-Scan-Policy und physisch bedienbare Preview; TalkBack offen |
| Pro Identity | 8/10 | kontrolliertes Violett und capability-basierte `30-Day Analytics` physisch sichtbar; echter Storepreis nur im Store-E2E |
| Ultra Identity | 8/10 | Cyan-Intelligence-Signatur, capability-basierte `90-Day Intelligence` und direkter Fair-Use-Link; echte Storematrix offen |
| Selector/Hierarchy | 9/10 | Summary ist autoritativer Statusort; Current-Hero ohne Statusduplikat, Preview eindeutig, Hero um 51,83 CSS px verdichtet |
| Billing Truth | 9/10 | kein sichtbarer Fallbackpreis, Closed Beta ohne Kauf-CTA, keine lokale Planmutation |
| Motion/Performance | 9/10 | 210-ms-Crossfade; 60-fps-Traces ohne Blank/Mismatch/Hoehenwechsel; Reduced Motion physisch unmittelbar |
| Accessibility | 8/10 | 48-dp-Vertrag, Textindikatoren, 360/390/412 sowie Font 1.3/1.5 physisch; 1.5-Einzelbuchstaben-Umbruch behoben; TalkBack offen |
| Physical Android | 9/10 | damaliges Membership-APK auf SM-S931B; Current/Preview, Grossschrift, Reduced Motion und Runtime-Audit bestanden; kompletter Control-Pass als historische Evidenz erhalten |
| Membership Release Readiness | 8/10 | Code, Render-Matrix, Builds und physische QA gruen; Store-E2E und Legal bleiben No-Go-Gates |

Die Membership-Praesentation ist fuer nicht-destruktive Owner-QA belegbar
mindestens 8/10. Paid Launch bleibt wegen fehlendem Google-Play-Internal-E2E,
echter Providerpreise und externer Legal-Pruefung No-Go. Der damalige
Micro-Polish-Build besitzt SHA-256
`48982F46748F651700544156863910C94264E2399AA8AE4D92011A159FF6BD9B`.
Der Final-Hierarchy-Vorgaenger
`43CF915B8408F62C51790E541409CB6820D41A8F51FFD5CC96EEE570A11AB98E`
und die fruehere Premium-Baseline
`9284C213C199F587E4ED4001BC6EF038AF847437E45774458114A4D6B24C6FC4`
bleiben als historische Evidenz erhalten.

Der aktuelle Golden-Path-Build und seine Release-Grenzen stehen in
[GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md).

## Controlled Preview QA Urteil - 2026-07-27

| Ziel | Urteil | Grund |
| --- | --- | --- |
| Nicht-destruktive Owner-QA | READY FOR OWNER QA | lokales Artefakt, Regression und Installation gruen |
| Single-Account Closed Beta | NOT READY - BLOCKERS REMAIN | QA-Secrets, Preview-Ref-Gate, Migration und mutierender E2E offen |
| Multi-Account Closed Beta | NOT READY - BLOCKERS REMAIN | A/B-Isolation nicht physisch gegen bestaetigte Preview |
| Public Beta | NOT READY - BLOCKERS REMAIN | Privacy Delete, Legal und Kern-E2E offen |
| Paid Launch | NOT READY - BLOCKERS REMAIN | Store Internal Testing, RTDN, Betreiberangaben und Legal offen |

## Mutating Preview Golden Path Scorecard - Final 2026-07-27

| Bereich | Score | Beleg und Grenze |
| --- | ---: | --- |
| Preview Target Trust | 9/10 | Guard 23-mal vor Remote-Phasen; Production unveraendert |
| Nutrition Persistenz | 8/10 | Search/Review/Save/Idempotency/Reload; Day-Rollover offen |
| Barcode | 8/10 | Review/Scaling/Save/Replay plus Kamera/Torch/Back; echte optische Erkennung nicht als automatisiert behauptet |
| Food Scan | 4/10 | sicherer 503-Fehler ohne Fake-Meal; Provider-Happy-Path blockiert |
| Workout Durability | 9/10 | Process Death, Restore, Set-Daten, Finish, History und Touch-Race physisch |
| Offline Read | 9/10 | Cached Today/Decision, gueltige Session, Retry und Reconnect physisch |
| Offline Mutation | 6/10 | Queue-Vertrag gruen; physisches Replay fehlt |
| Multi-Account Isolation | 8/10 | A/B-RLS, Export und physischer Accountwechsel; mutierende A-Queue unter B offen |
| Privacy Export | 9/10 | Export V2 A/B ohne Tokens oder Fremddaten |
| Coach Mutation | 3/10 | kein produktiver mutierender Scope; keine Fake-Action |
| Runtime Reliability | 9/10 | finales APK 50/50 Root-Tabs; keine schweren Runtimefehler |
| Build Integrity | 9/10 | 665 Tests und alle Gates gruen; bekannte Bundle-/Toolchain-Warnungen |

Release-Urteil: **NOT READY - BLOCKERS REMAIN**.

## Remaining Preview Blockers Scorecard - Abschluss 2026-07-27

| Bereich | Score | Beleg und Grenze |
| --- | ---: | --- |
| Food Scan | 9/10 | echter Provider, Review/Edit/Confirm/Reload/History, Quota Delta 1 und Non-Food-Rejection; Provider bleibt extern abhaengig |
| Offline Mutation | 9/10 | Check-in pending ueber Force Stop, Exactly-once Replay, A/B-gebundene Datensaetze; pending Logout absichtlich nicht gegen Cleanup-Vertrag erzwungen |
| Day Rollover | 9/10 | QA-only Test Clock, N+1-Relaunch, N-History, Queue-Day-Key und Starter-Idempotenz |
| Preview Target Trust | 9/10 | target guards, keine Production-Mutation oder Promotion |
| Runtime Reliability | 9/10 | finales APK installiert, 5/5 Root-Tabs, 0 Crash/ANR/ungefangener TypeError |
| Build Integrity | 9/10 | 143/143 Dateien, 699/699 Tests, Typecheck/Lint/Web/Mobile/Capacitor/Android gruen |
| Closed-Beta Readiness | 7/10 | drei technische Blocker geschlossen; Coach Apply, QA Delete, Store und Legal offen |

Finales APK: 45.2 (47), 54.485.512 Bytes, SHA-256
`6E38D5364A55A33402A2182BC5DC25AFF0DE9BD3ABF06AE60B99799B3FB0CB68`.

Release-Urteil: **NOT READY - BLOCKERS REMAIN**.
