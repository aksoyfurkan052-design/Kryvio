# Kryvio - Release Blockers

Stand: 2026-07-29

## Aktuelle Release-Entscheidung

Kanonische Quellen:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md)
und
[COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md](./COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md).

| Ziel oder Gate | Urteil | Aktuelle Evidenz beziehungsweise Restgrenze |
| --- | --- | --- |
| Food Scan | **PASS** | echter Providerpfad bis Confirm, Reload und History; Quota exakt einmal; Non-Food sicher abgelehnt |
| Mutating Offline Replay | **PASS** | Check-in Queue ueber Force Stop persistent, account-/environment-/projectgebunden und exakt einmal replayed |
| Safe Day Rollover | **PASS** | QA-only Test Clock, N -> N+1, N-History und Queue-Day-Key erhalten, keine Starterduplikate |
| Technische Regression | **PASS** | 151/151 Testdateien, 750/750 Tests und alle dokumentierten Build-Gates |
| Android Runtime | **PASS** | aktuelles QA-APK 45.2 (47) installiert; Coach Home; 5/5 Root-Tabs; 0 Crash, 0 ANR, 0 ungefangener TypeError |
| Produktive reversible Coach-Action - Code | **PASS** | deterministische `adjust_calorie_target`-Action mit Proposal, Confirm, Apply, Reload-Vertrag, Undo, Replay, Stale- und Konfliktschutz |
| Produktive Coach-Action - Preview E2E | **PASS** | bytegenaue Migration nur auf Preview; Proposal, Diff, Confirm, Apply, Reload, Replays, Undo, exakte Wiederherstellung, QA-A/B-Isolation und Cleanup bestanden |
| QA Account Delete | **BLOCKED** | nicht autorisiert; separate Owner-Freigabe erforderlich |
| Google Play Internal Testing | **BLOCKED** | Store-Kauf-, Restore-, Pending-, Grace-, Refund- und RTDN-E2E offen |
| Legal und Betreiberfreigaben | **BLOCKED** | externe fachliche Freigaben und finale Betreiberangaben offen |

Aktuelles Android-Artefakt:

- Version: **45.2 (47)**
- Groesse: **54.533.706 Bytes**
- SHA-256:
  `10B6108A22B4885BFE3C66F3CEE5371F560420F1D98AC4B7F6EDACCC3FC3E043`
- Samsung-Installation: **PASS**
- Coach Home: **PASS**
- Root-Tabs: **5/5 PASS**
- Crash / ANR / ungefangener TypeError: **0 / 0 / 0**

Gesamturteil: **NOT READY - BLOCKERS REMAIN**.

Der Coach-Action-Blocker ist geschlossen. Verbleibende Release-Gates sind
QA Account Delete mit separater Owner-Freigabe, Google Play Internal Testing
sowie externe Legal- und Betreiberfreigaben. Der nicht blockierende
Datenbank-Performance-Advisor fuer den Recommendation-Foreign-Key benoetigt
vor einer separaten additiven Optimierung ein eigenes Review.

Production, Deployment, Commit und Push blieben in diesem Arbeitsblock
unveraendert beziehungsweise ausgeschlossen.

Abweichende Blocker-, Test- oder APK-Angaben in den nachfolgenden datierten
Abschnitten sind historische Zwischenstaende.

## Historische Release-Entscheidung vor Abschluss der drei Preview-Blocker

| Ziel | Urteil | Grund |
| --- | --- | --- |
| Nicht-destruktive Owner-QA | **PASS WITH WARNINGS** | Finales Preview-APK installiert; 50/50 Root-Tabs und Runtime-Log gruen |
| Fuenf externe Closed-Beta-Tester | **BLOCKED** | Nutrition, Workout und A/B sind belegt; Food Scan, mutierendes Offline Replay, Day-Rollover und Store/Legal fehlen |
| Public Beta | **BLOCKED** | Privacy Delete, Betreiberangaben, externe Legal-/Datenschutzpruefung und Kern-E2E offen |
| Paid Launch | **BLOCKED** | Google Play Internal Testing, Providerpreise, RTDN, Store-Verifikation und Legal fehlen |

Gesamturteil: **NOT READY - BLOCKERS REMAIN**.

## Historische Zwischenbilanz des Remaining-Preview-Passes - 2026-07-27

Geschlossen:

1. **Food Scan Provider:** frische Preview-Credential, lokales Signing,
   echter Analyze-/Review-/Edit-/Confirm-/Reload-/History-Pfad und Non-Food.
2. **Mutierendes Offline Replay:** Check-in Queue persistent ueber Force Stop,
   account-/environment-/projectgebunden und genau einmal replayed.
3. **Next-Day History:** sicherer Development-/QA-Test-Clock, N -> N+1,
   N-History erhalten und keine Starterduplikate.

Weiter offen:

1. **Coach Apply:** keine produktive reversible mutierende Coach-Action im
   aktuellen Scope; keine Navigation als Fake-Mutation.
2. **Privacy Delete:** fuer diesen Auftrag weiterhin nicht autorisiert.
3. **Google Play:** Internal Testing fuer Catalog, Purchase, Pending,
   Acknowledgement, Restore, Grace, Expiry, Refund, Conflict und RTDN.
4. **Legal/Operator:** finale Betreiberangaben, Data Safety, Health Apps
   Declaration und externe fachliche Pruefung.
5. **Tech Debt:** 512,99-kB-Product-UI-Chunk, iOS-SPM-Warnung,
   Gradle-9-Deprecations und Preview-Advisor-Befunde.

Technischer Abschlussbeleg:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md).

Gesamturteil: **NOT READY - BLOCKERS REMAIN**.

Aktuelles Artefakt: 55.957.459 Bytes, SHA-256
`561273DEE4C4EB9B79B043D28038BDF578C270E84D070A08968DD1E198AFAED7`.

## Historische Golden-Path-Blocker vor Abschluss

| ID | Status | Blocker | Exit-Kriterium |
| --- | --- | --- | --- |
| GP-01 | PASS | Sieben QA-Variablen sind vollstaendig, nicht leer, ignoriert und unversioniert; erwarteter Preview-Ref stimmt mit CLI, Web, Mobile QA und Auth ueberein | Vor jeder Remote-Aktion erneut pruefen; keine Werte dokumentieren |
| GP-02 | PASS WITH WARNINGS | Leerer QA-Zustand, Onboarding, Bootstrap und Relaunch belegt; Harness verweigert einen spaeteren destruktiven Reset korrekt | separaten komplett neuen Signup nur bei Bedarf wiederholen |
| GP-03 | BLOCKED | Nutrition und Barcode Save/Reload bestanden; Food Scan endet mit Provider-503 und Day-Rollover besitzt keine sichere Test-Clock | Provider reparieren, Scan bestaetigen und sicheren Day-Rollover ausfuehren |
| GP-04 | PASS | Exakt freigegebene Baseline, Legal, Usage und Workout-Verifikation wurden nur auf Preview angewendet; History, Katalog, RLS, Grants, Storage und Kern-A/B-Vertraege sind bestanden | Erfuellt; Production bleibt unveraendert |
| GP-05 | PASS WITH WARNINGS | Workout Process Death, Restore, Finish und History physisch bestanden; Blur/Pause-Touch-Race behoben | mutierendes Offline Completion/Replay separat belegen |
| GP-06 | BLOCKED | Keine produktive mutierende Coach-Action | reversible Action fachlich freigeben oder Gate bewusst aus Scope entfernen |
| GP-07 | BLOCKED | Cached Offline/Reconnect und Logout A -> Login B bestanden; mutierende Queue-Wiederholung bleibt nur automatisiert | unterstuetzte Offline-Mutation genau einmal mit A/B-Isolation replayen |
| GP-08 | BLOCKED | Privacy Export V2 A/B bestanden; Account Delete war ausdruecklich ausgeschlossen | Delete nur nach separater Owner-Freigabe mit loeschbarem QA-Konto |
| GP-09 | BLOCKED | Google Play Internal Testing fehlt | Catalog, Kauf, Pending, Acknowledgement, Restore, Grace, Expired, Refund und RTDN |
| GP-10 | BLOCKED | Betreiber- und externe Legal-Freigabe fehlt | echte Betreiberfelder, Data Safety, Health Apps Declaration und Fachpruefung |
| GP-11 | PASS WITH WARNINGS | grosse Web- und Product-UI-Bundles | gemessene Code-Splitting-Arbeit ohne Golden-Path-Regression |

Vollstaendiger Nachweis:
[GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md).

## P0 - vor Multi-Account Closed Beta

Die folgenden Punkte sind historische Sicherheitsbefunde. Die unsichere Implementierung ist nicht mehr aktiv. Offen ist ausschliesslich ihre physische Abnahme unter realen Accountwechsel-, Offline-, Retry- und Notification-Bedingungen.

| ID | Urspruengliches Problem | Code-Status | Automatisierter Status | Physischer E2E-Status | Release-Gate |
| --- | --- | --- | --- | --- | --- |
| P0-01 | Offline-Operationen waren nicht an `userId`, API-Environment und Supabase-Projekt gebunden. | **Geschlossen:** accountgebundene Queue-Eintraege und Namespaces; fremder Owner wird vor jedem Repository-Aufruf blockiert; ownerlose Legacy-Queues werden verworfen. | **Gruen:** Account-/Environment-Isolation, Legacy-Discard, Restart und Idempotenz getestet. | **Offen:** Account A offline schreiben, zu Account B wechseln und Replay auf demselben Samsung pruefen. | No-Go fuer externe Multi-Account-Beta bis physisch bestanden oder praezise extern blockiert. |
| P0-02 | Health-/Weight-Retry lag global und unverschluesselt in WebView Storage. | **Geschlossen:** accountgebundenes Android-Keystore-Storage; kein unverschluesselter Fallback; Storage-Ausfall bleibt geschlossen. | **Gruen:** Secure-Storage-, Restart-, Owner- und Fehlerpfade getestet. | **Offen:** Retry von Account A ueber Prozessneustart, Logout und Login von Account B pruefen. | No-Go fuer externe Multi-Account-Beta bis physisch bestanden oder praezise extern blockiert. |
| P0-03 | Logout bereinigte Queue, Sync-State, Caches und Supplement-Reminder nicht atomar. | **Geschlossen:** Memory-Session wird zuerst invalidiert; Queues, Retry-Daten, Caches, Drafts und Notifications werden best effort vollstaendig bereinigt. | **Gruen:** Cleanup-Reihenfolge, Weiterlauf nach Einzelfehler und lokale Sign-out-Fallbacks getestet. | **Offen:** Reminder-Cancel, absichtlich fehlschlagender Cleanup und Account-Delete mit dedizierten QA-Konten pruefen. | No-Go fuer externe Multi-Account-Beta; Account-Delete zusaetzlich No-Go fuer Public Beta. |
| P0-04 | Persistenz- und Netzwerkseiteneffekte liefen innerhalb von React-State-Updatern. | **Geschlossen:** State-Berechnung ist rein; Persistenz folgt nach dem konkreten State-Commit. | **Gruen:** Pure-State-/StrictMode-orientierte Tests und Idempotenztests bestanden. | **Nicht separat erforderlich:** Der physische Golden Path prueft weiterhin auf doppelte Writes und alte UI-Zustaende. | Code-Gate bestanden; bleibt Teil der physischen Gesamtregression. |

### Aktuelles externes Beta-No-Go

Die implementierte Account-Isolation, Secure-Storage- und Logout-Bereinigung wurde noch nicht mit zwei realen QA-Konten und relevanten Offline-/Notification-Zustaenden auf einem physischen Geraet validiert.

Falls zwei dedizierte QA-Konten oder sichere destruktive Testbedingungen fehlen, bleibt dies ein externer Abnahmeblocker. Ein privates Hauptkonto wird dafuer nicht verwendet.

## P0 - zusaetzlich vor Public Beta/Paid Launch

| ID | Blocker | Evidenz | Exit-Kriterium |
| --- | --- | --- | --- |
| P0-05 | Account-Loeschung nicht real end-to-end nachgewiesen | Code gehaertet: 15-Minuten-Reauth-Gate, private Feedback-Dateien, Billing-/Invite-Cleanup und Auth-Identity-Loeschung; destruktiver Test bewusst nicht ausgefuehrt | dediziertes QA-Konto: Reauth, Delete, Storage/Queues/Identity/Caches entfernt, Login nicht mehr moeglich |
| P0-06 | Privacy Export war fachlich unvollstaendig | **Schema-Gate geschlossen:** Legal-Migration und Kern-A/B-RLS sind auf Preview bestanden. Export-Vollstaendigkeit und der destruktive QA-Delete-Pfad sind noch nicht end-to-end abgenommen. | Export mit A/B-Isolation und QA Delete inklusive Cascade/Storage/Auth pruefen |
| P0-07 | Production Legal zeigt Platzhalter | **Code geschlossen:** gemeinsame versionierte DE/EN/TR-Texte, oeffentliche/offline Routen und Public/Paid-Release-Gate existieren. Reale Betreiberangaben und fachliche Freigabe fehlen weiterhin. | finale Betreiberangaben, Rechtsgrundlagen, Retention, Processor-Vertraege, fachliche Pruefung, Migration und Production-Smoke |
| P0-08 | Subscription-Freischaltung nicht durch reale Stores belegt | zentrale Capability-/Policy-Schicht, sichere Subscription-Zustandsauflosung, Membership und Restore-Einstieg lokal/physisch belegt; kein Internal-Track-Nachweis | serververifizierter Kauf/Restore/Pending/Grace/Cancel/Account-Konflikt |
| P0-09 | **Geschlossen:** Stable Production erlaubt `X-Kryvio-Timezone` fuer die freigegebenen Native Origins | Shadow `dpl_7xCRCREDrc83hKbV6xgmsWvjuH4d` wurde als `dpl_BZazqJX6DqJUivaVF86HeBU87gXL` promoviert; Native Preflight und authentifizierter Samsung-Bootstrap ohne Wrapper bestanden | Erfuellt; Rollback bleibt `dpl_6U7f381BK27LmAvLhKmjLrPf3Xhp` |

## P1 - Kernqualitaet und Produktvertrauen

1. **Fresh Account Golden Path:** Register/Login, Invite, Legal, Onboarding, Starterplan und erste Decision auf Web und Android speichern und neu laden.
2. **AI Food Scan Happy Path:** echtes Essen, Bildqualitaet, Komponenten, maximal eine Rueckfrage, Grammkorrektur, Makros/Mikros, Save, Reload und Live Replan.
3. **Barcode Happy Path:** reale Kameraerkennung bis vollstaendige Review und persistierte Mahlzeit; keine doppelte Produktoeffnung.
4. **Meal Mutation:** manuell/Search/Scan teilen exakt denselben serverseitigen Review-/Confirm-Vertrag.
5. **Workout Golden Path:** Plan CRUD, Start, Satz, Timer, Pause, Prozess/App-Neustart, Restore, Finish, History und genau eine aktive Session.
6. **Coach Action:** Proposal-Diff, sichtbare Bestaetigung, serverseitiges Apply, Result, Reload und Undo wo moeglich.
7. **Confidence-Vertrag:** **Code-Gate geschlossen:** Coach, Today und Recovery teilen Recommendation ID/Version, Readiness, Evidence und canonical Confidence; Provider-Confidence wird nicht als zweite UI-Wahrheit gerendert. Offen bleibt die authentifizierte Web-/Samsung-Visual-Abnahme des neuen Coach-Passes.
8. **Health-Status:** `10/10` Permission Coverage von Data Availability trennen; `Health current` nur pro Signal und Freshness bewerten.
9. **Health Permissions:** full, partial, denied, revoked, no-data, offline und timezone change auf realem Android.
10. **Check-in Draft Trust:** gespeicherte Draftwerte und Health-Werte klar unterscheiden; 8 h Draft darf nicht wie aktueller Schlaf wirken.
11. **Offline Fehlersemantik:** Netzwerkfehler nicht als `kein Produkt gefunden` ausgeben; Retry/Cache/Queue-Status sichtbar.
12. **Accessibility:** TalkBack, 320/360/390/412/430 px, 1.3+ Schrift, Keyboard, Body Map Textalternative, Chartsummary, Reduced Motion.
13. **Native Navigation:** Hardware Back schliesst zuerst Picker/Kamera/Sheet/Modal und verlaesst Sekundaerscreens eindeutig.
14. **Entitlement Drift:** Legacy `isUltra`-/Planhelper entfernen oder auf zentrale Capabilities reduzieren.
15. **Support/Crash-Diagnose:** privacy-safe Crash Reporting oder dokumentierte Beta-Diagnose etablieren; keine Healthwerte/Coachtexte.
16. **Live-Replan-E2E:** Der zentrale Vertrag fuer Meal, Weight, Workout, Check-in, Health Sync und Supplement Log ist automatisiert belegt. Offen bleibt der sichtbare Save/Reload-Nachweis mit dedizierten QA-Daten.
17. **Locale-Runtime:** Die Prioritaet `selected -> profile -> storage -> English` ist in Core, Web und Android getestet. Offen bleibt die physische DE/EN/TR-Abnahme ueber Reload, Logout und Google-Callback.
18. **Timezone-Runtime:** Day-Key und Request-Timezone sind zentralisiert und fuer Vienna/UTC, DST, Mitternacht und Timezone-Change getestet. Offen bleibt ein kontrollierter physischer Wechsel ueber Mitternacht.
19. **Teil-5-Geraeteabnahme:** Morning Briefing, Today, Recovery, Evidence und Android Back sind authentifiziert gegen Stable belegt. Historischer Health-Tag und Briefing-Reopen sind auf der finalen Reparatur-APK nachgeprueft. Offen bleiben Notification-Einstieg, TalkBack sowie kontrollierte no-Health-/Offline-/Live-Replan-Zustaende.
20. **Teil-5-Visual-Evidenz:** Authentifizierte Same-Viewport-Today-Evidenz sowie finale Recovery-/Evidence-/Schriftfaktor-1.3-Screenshots existieren. Exakte Pixelhoehen, Scrollhoehen und die vollstaendige Accessibility-Matrix werden weiterhin nicht behauptet.
21. **Readiness-Meter-Geraeteabnahme:** Gemeinsamer Meter und No-Midpoint-Vertrag sind im aktuellen kombinierten Build installiert. Today-/Recovery-Meter und Missing HRV sind frisch sichtbar; kontrollierte Range-only-/stale-/offline-/Grossschrift-/TalkBack-Matrix bleibt offen.
22. **Legal-/Privacy-Runtime-Abnahme:** Membership und die offline mobile Fair-Use-Ansicht sind installiert; Preview-Legal-RLS und A/B-Isolation sind bestanden. Offen bleiben Reauth-Export/Delete-E2E, finale Betreiberangaben, fachliche Legal-Pruefung und Google-Play-Formulare.
23. **Subscription Usage Runtime:** Free-/Pro-/Ultra-Policy, Day-Key, Environment und Idempotenz sind automatisiert und auf Preview fuer QA A/B bestanden. Vollstaendige Quota-Grenzen und reale Store-Zustaende bleiben offen.
24. **Coach Trust Runtime:** Canonical View-Model, Direct Send, Doppeltipp-Schutz, strukturierte Evidence und Error-/Offline-Vertraege sind automatisiert gruen. Samsung-Installation und authentifizierte neue Coach-Screenshots bleiben offen, weil kein Geraet angeschlossen und die ChatGPT-Chrome-Erweiterung nicht erreichbar war.
25. **Membership Presentation Runtime:** Serverautoritatives Current Plan, taskbasierter Vergleich, Providerpreise, echte Prepared Activity sowie Manage/Restore sind automatisiert gruen. Free-/Pro-/Ultra-Screenshots, physisches Back und Font Scale 1.3/1.5 dieses Builds bleiben offen, weil kein Geraet angeschlossen und die Chrome-Erweiterung nicht erreichbar war. Echte Storezustaende bleiben zusaetzlich am Internal-Testing-Gate blockiert.

## P2 - Produkt- und Wartungsqualitaet

1. **Code geschlossen, physisch offen:** Account/Settings und Supplemente wurden von uebergrossen Heroes und gleichwertigen Cards auf kompakte Gruppen, Rows und Timeline-Strukturen migriert.
2. Root-/Sekundaernavigation nicht gleichzeitig zeigen; doppelte Einstiege auf denselben View-Model-Vertrag fuehren.
3. `mobile/src/App.tsx` und `FitCoreProvider.tsx` weiter in Controller/Repository/View-Model zerlegen; Teil 3 hat Product Truth zentralisiert, aber die Dateien bleiben zu gross.
4. Web/Native verwenden aktuell gemeinsame Typen, aber nicht durchgehend dieselben Screens/View-Models.
5. Nutrition Search: USDA-Zeilen nicht mit visuell irrefuehrendem `AI`-Badge versehen; Kategorie-Visuals statt identischer Banana-Portraits.
6. **Code geschlossen, Golden Path offen:** Trainingshistorie markiert Sessions unter einer Minute als unvollstaendig statt sie mit geplanter Dauer als abgeschlossen auszugeben.
7. Supplementmenge lokalisiert und sinnvoll runden (`28 g`, nicht `28.001 g`).
8. Web First Load JS fuer Nutrition/Workouts/Dashboard/AI/Recovery unter das 500-kB-Ziel bringen.
9. 13 fehlende FK-Indizes und 53 RLS-Initplan-Advisories priorisiert beheben.
10. Hartcodierte Starter-/Challenge-/Systemtexte vollstaendig EN/DE/TR lokalisieren.
11. Community als Experimental aus Root-/Account-Prominenz nehmen, bis Moderation/i18n/Kernwert belegt ist.
12. Gradle-9-Deprecations und Buildwarnungen bereinigen.

## P3 - spaeter und nur mit Produktbeweis

- zusaetzliche dekorative Animationen oder Glows;
- Community Growth/Rankings;
- erweiterte Share-Card-Varianten;
- oeffentliche Profile;
- weitere direkte Wearable-OAuth-Provider;
- generierte oder nicht freigegebene Trainingsclips;
- Forecasts ohne ausreichende Baselines;
- neue Dashboard-Karten ohne klare Daily-Decision-Funktion.

## Reihenfolge

1. Accountwechsel, Offline Replay, Health-/Weight-Retry und Logout auf zwei dedizierten QA-Konten physisch beweisen.
2. Locale-, Day-Key- und Live-Replan-Foundation ist im Code- und Automations-Gate geschlossen.
3. Mit dedizierten QA-Konten Accountwechsel und persistierende Golden Paths physisch belegen.
4. Teil 4 ist abgeschlossen. Stable-CORS und die Teil-5-Kernabnahme fuer Briefing, Today, Recovery und Evidence sind bestanden.
5. Die Readiness-Visualisierung ist auf dem gemeinsamen Product-Truth-Vertrag implementiert, automatisiert gruen und im aktuellen kombinierten Build installiert. Offen bleibt die kontrollierte Visual-/Accessibility-Zustandsmatrix.
6. Der Legal-, Privacy-, Support- und App-Protection-Pass ist implementiert; Preview-Legal-RLS und Kern-A/B-Vertraege sind gruen. Als Naechstes folgen Export-/Delete-E2E und fachliche Freigabe; keine Production-Promotion erfolgt ohne gesondertes Release-Gate.

## Teil-5-Auslieferungsgrenze

- Stable Production akzeptiert `X-Kryvio-Timezone` fuer `capacitor://localhost` und `https://localhost`; es gibt keinen Client-Wrapper.
- Die getestete Promotion und das Rollback-Ziel sind dokumentiert.
- Der finale lokalisierte Reparaturbuild ist installiert: 55.424.660 Bytes, SHA-256 `3645B301084206AD545EE4015EC735528F3EFEEDF77EC597BAD0CBB1BF0CC85C`.
- Es besteht kein USB-/ADB- oder Server-CORS-Blocker fuer die belegte Teil-5-Kernabnahme.
- Der aktuelle kombinierte Build ist wieder auf dem Samsung installiert; Today-/Recovery-Readiness, Membership und Fair Use besitzen frische physische Evidenz.
- Die Legal-/Protection-Evidenz bleibt auf nicht-destruktive Membership-/Fair-Use-Flows begrenzt. Reauth-Delete, Export und Zwei-Account-Isolation wurden bewusst nicht mit dem privaten Hauptkonto ausgefuehrt.

## Premium-Refinement-Auslieferungsgrenze 2026-07-21

- Alle lokalen Code-, Test-, TypeScript-, Lint-, Web-, Mobile-, Sync- und Android-Debug-Gates sind gruen.
- Die damalige Premium-Refinement-APK mit SHA-256 `A6DB89CAA958D14DAF7AF17C183EBEB4B0A5AF6EA39C1085BDD8100AC9E14C4C` wurde durch die installierte finale Subscription-APK ersetzt; die historischen Buildwerte bleiben als Pass-Evidenz erhalten.
- Die oeffentliche Demo ist bei 360/390/1440 px und Reduced Motion gerendert. Sie belegt keine authentifizierten Health-, Recommendation- oder Persistenzzustaende.
- Web-Routen fuer Nutrition, Training, Dashboard und Coach bleiben mit 561 bis 581 kB First Load JS ueber dem 500-kB-Ziel.
- Das Samsung ist wieder verfuegbar; offen bleiben dedizierte kontrollierte Accessibility-, Offline-, stale-, Camera- und persistierende Golden-Path-Datensaetze.
- Es gab keine Production-Promotion, keinen Store-Upload und keine Aenderung der Release-Tiers.

## Subscription-Architecture-Auslieferungsgrenze 2026-07-21

- Finale Regression: 98 Testdateien, 435 Tests, TypeScript, ESLint, Next, Mobile, Capacitor und Android Debug gruen.
- Finale APK: 54.590.772 Bytes; SHA-256 `A9D30FC2643F6F4AB16C0A34023360FE1C08D310DDCAF83491808D9A9FE041FE`; auf SM-S931B installiert.
- Membership, Fair Use, Coach und Recovery Analytics 7/30/90 wurden physisch geprueft; Fair-Use-Titel und Back-Rueckkehr sind bestanden.
- `20260721210000_subscription_usage_policy.sql` ist auf Preview angewendet; QA-A/B-Idempotenz und Client-Deny sind bestanden. Vollstaendige Quota-Grenzen und echte Storetransaktionen bleiben Release-Gates.
- Pro Food Scan 60/Monat bleibt `PRODUCT_DECISION_REQUIRED`; Ultra verwendet `fair_use_unlimited` ohne versteckte normale Quote.
- Production Checkout bleibt deaktiviert. Es erfolgten keine Production-Promotion, Migration, Store-Aktion oder Kauftransaktion.

## Morning-Briefing-Reveal-Auslieferungsgrenze 2026-07-22

- Der Presentation Pass veraendert weder Product Truth noch Trigger, Receipt-Persistenz, Recommendation, Readiness, Confidence, Prepared Activity, Subscription oder API-Vertraege.
- Full, Compact und Update sowie echte Step-/Attention-Zustaende sind automatisiert belegt; die temporaere visuelle QA-Route wurde vor dem finalen Build entfernt.
- 98 Testdateien mit 445 Tests, TypeScript, ESLint, Next, Mobile, Capacitor und Android Debug sind gruen.
- Finale APK: 54.448.686 Bytes; SHA-256 `141A3388891E1DD09EC700C717FFCD767B590E0BA3C00908201D29A40B6DED09`.
- P1 offen: aktuelle APK auf Samsung installieren und Normal Motion, Haptik, Skip, Hardware-Back, Notification-Einstieg, TalkBack sowie kontrolliertes Offline pruefen. Das Telefon ist laut Nutzer momentan nicht angeschlossen.
- Die lokale Browser-QA lief mit Reduced Motion und belegt den statischen Endzustand, nicht die normale Sequenz als Video.
- Keine Production-Promotion, kein Store-Upload und keine Migration wurden ausgefuehrt.

## Devices Health Trust 2026-07-22

- Code-, Test-, Typecheck-, Lint-, Web-, Mobile-, Capacitor- und Android-Debug-Gates sind gruen.
- P1 offen: aktuelle APK auf Samsung installieren und reale current-, partial- und stale-Zustaende aufnehmen.
- P1 offen: TalkBack, Font Scale 1.3/1.5 und Android Back im aktuellen Devices-Screen physisch pruefen.
- `adb devices -l` zeigte keine Device-Zeile. Der Blocker ist extern; keine Screenshots oder Health-Zustaende wurden vorgetaeuscht.
- Keine Production-Promotion, kein Store-Upload und keine Health-/Sync-/Permission-Migration wurden ausgefuehrt.

## Offline-/Timeout-/Cold-Error-Komposition 2026-07-22

- Code-, Test-, Typecheck-, Lint-, Web-, Mobile-, Capacitor- und Android-Debug-Gates sind gruen.
- Cold Offline, Timeout, Datenfehler, Auth-Fehler, Cached Offline, Retry Busy und Reconnect sind als getrennte DE-/EN-/TR-Kompositionen automatisiert und gerendert belegt.
- P1 geschlossen: gueltige Session bleibt erhalten, Cached Product Truth bleibt sichtbar, Retry ist single-flight und Accountwechsel ist nicht primaer.
- P1 offen: aktuelle APK auf Samsung installieren und echte Offline-/Reconnect-Sequenz, TalkBack, Rotation sowie Android-Back physisch pruefen.
- Der Blocker ist extern: Das Telefon ist laut Nutzer derzeit nicht angeschlossen. Keine physische Abnahme wurde vorgetaeuscht.
- Kein Deployment, keine Production-Promotion und keine Aenderung an Auth-, Session-, Offline-Queue-, Retry-, Bootstrap-, Product-Truth-, Account- oder API-Vertraegen.

## Morning Briefing Physical Motion QA 2026-07-22

- Code-, Briefing-Test-, Gesamttest-, Typecheck-, Lint-, Web-, Mobile-, Capacitor- und Android-Debug-Gates sind gruen.
- P1 offen: aktuelle APK auf Samsung installieren und Full, Compact, Reduced Motion, Skip, Back, Background/Foreground, Display aus/an, Rotation und TalkBack mit mindestens 60 FPS aufnehmen.
- P1 offen: Update nur mit echtem `reopensBriefing=true`-Prepared-Activity-Ereignis physisch belegen. Ohne passenden QA-Datensatz wird kein Event erfunden.
- `adb devices -l` lieferte keine Device-Zeile. Device ID, Animatorwerte, Font Scale, Locale, installierte Version und Runtime-Log sind nicht abrufbar.
- Da keine aktuelle physische Aufnahme existiert, wurde kein Motion-Problem behauptet und keine Dauer, Kurve, Distanz, Stagger- oder Focus-Zeit veraendert.
- Kein QA-Receipt-Reset, kein Fake-Step, keine Product-Truth-Aenderung, kein Deployment und keine Production-Promotion.

## Atomic Runtime Locale Switch 2026-07-22

- Code-, Commit-Trace-, Gesamttest-, Typecheck-, Lint-, Web-, Mobile-, Capacitor- und Android-Debug-Gates sind gruen.
- P1 im Code geschlossen: Navigation, Header, Today, Recovery, Coach, Membership, Account, Devices, Profile, Supplements und Settings konsumieren denselben aktiven Presentation-Locale-Commit; canonical Daily Views verwenden `presentationLocale` statt eines eventuell alten serverseitigen Locale-Werts.
- P1 im Code geschlossen: Android-Persistierung verursacht keinen Bootstrap-Refetch nur wegen Locale; Web verwendet ein einziges Reducer-Update.
- P1 physisch offen: 120-FPS-Samsung-Aufnahme EN -> DE -> TR -> EN, Frameanalyse, Scrollposition und Netzwerk-Trace. `adb devices -l`, Windows PnP und ADB mDNS erkannten kein Geraet.
- APK: 54.521.841 Bytes; SHA-256 `D4C729D1232BC34AE9A19DC93A855F320EB44BD951DFE33F7294846499CE1A73`.
- Kein Deployment, keine Production-Promotion und keine Aenderung an Product Truth, Recommendation, Readiness, Confidence, Entitlements, APIs oder Datenbankvertraegen.

## Decision-scoped Confidence Presentation 2026-07-23

- Code-, Confidence-Test-, Gesamttest-, Typecheck-, Lint-, Web-, Mobile-, Capacitor- und Android-Debug-Gates sind gruen.
- Im Code geschlossen: Recommendation-Confidence ist auf die konkrete canonical Recommendation begrenzt; Used und Missing stammen ausschliesslich aus deren Evidence-Vertrag.
- Im Code geschlossen: Nicht verwendete fehlende HRV beeintraechtigt eine Proteinempfehlung optisch nicht; relevante fehlende HRV bleibt bei Recovery sichtbar.
- Im Code geschlossen: Today, Recovery und Coach verwenden dieselbe Recommendation ID, Version, Evidence und Confidence; Prozentwerte und globale Hero-Badges werden nicht angezeigt.
- P1 physisch offen: aktuelle APK auf Samsung installieren und Recommendation-Titel, Used-/Unused-/Missing-Gruppierung, Screenreader-Reihenfolge sowie DE-/EN-/TR-Darstellung in Today, Recovery, Coach und Evidence Sheet pruefen.
- `adb devices -l` lieferte keine Device-Zeile. Der Blocker ist extern; keine Screenshots oder physische Abnahme wurden vorgetaeuscht.
- Kein Deployment, keine Production-Promotion und keine Aenderung an Confidence-Berechnung, Recommendation-Ranking, Product Truth, Readiness, Signal Coverage, Health-Logik oder Coach-Provider-Vertraegen.

## P0 Runtime Touch Regression 2026-07-23

- **Geschlossen:** Android-WebView-Root-Navigation rief native Frame-Methoden
  ohne Window-Receiver auf und konnte nach einem echten Touch mit
  `Illegal invocation` abbrechen. Der Scheduler verwendet jetzt
  receiver-sichere Wrapper.
- **Physisch geschlossen:** Alle fuenf Root-Tabs, Account-Back, Android-Back
  und Quick-Add-Overlay wurden auf Samsung SM-S931B nach Installation des
  aktuellen Debug-APK erfolgreich getestet.
- **Kein Release-Blocker aus diesem P0:** In den verifizierten Szenarien gibt
  es keinen unsichtbaren Touch-Blocker und keinen verbleibenden Overlay-Layer.
- **Weiter offen, aber getrennt:** 120-FPS-Video, Morning-Briefing-Varianten,
  Offline/Reconnect, Scanner, Health, Kauf und persistente Write-Flows auf
  dediziertem QA-Konto. Diese bleiben Release-Evidenz, sind aber nicht mehr
  derselbe P0-Navigationsblocker.

## P0 Reliability Update 2026-07-25

Geschlossen:

- Android WebView `Illegal invocation` im Root-Navigation-Scheduler
- inkoharente Root-Tab-/Route-/Content-Commits
- geschlossene, aber gemountete gemeinsame Overlay-Layer
- fehlender synchroner Single-Flight-Schutz fuer zentrale Native Aktionen
- Barcode-Handoff vor abgeschlossenem Scanner-Cancel
- ungeordnete parallele Workout-Draft-Writes
- fehlender account-/Day-Key-gebundener Check-in-Offline-Fallback

Physisch geschlossen:

- 50/50 Root-Tab-Uebergaenge
- Morning Briefing Fullscreen + Android Back
- Quick Add Sheet + Android Back
- Account Detail + Android Back
- zehn cached-first Kaltstarts
- Crash-/ANR-/Illegal-Invocation-Audit

Weiter blockierend fuer externe Beta:

1. Mutierende Golden Paths mit Persistenz und Reload auf dedizierten QA-Konten.
2. Zwei-Account-Isolation auf demselben Geraet inklusive Offline Replay.
3. Process-Death-Draft-Lauf mit mutierender Session und anschliessendem Replay.
4. Kamera-/Scanner-Rotation und Quota-sicherer Scan-E2E.
5. Play Billing Internal Testing, Restore, Pending, Grace und Account Conflict.
6. Externe Legal-, Betreiber- und Store-Freigaben.

Der P0-Navigationsblocker darf nicht mehr als Begruendung fuer diese
separaten Release-Gates verwendet werden. Vollstaendiger Bericht:
[P0 Reliability Recovery](./P0_RELIABILITY_RECOVERY.md).

## Historical Premium Membership Visual Update 2026-07-26

Im Code und in der gerenderten Desktop-QA geschlossen:

- unterscheidbare Free-/Pro-/Ultra-Identitaet
- genau ein ausgewaehlter Plan-Hero
- 30-Day Pro und 90-Day Ultra aus zentralen Capabilities
- Providerpreis ohne statischen Fallback
- Closed Beta, Loading, Error, Pending, Grace und Expired
- direkter Fair-Use-Link, sichtbares Manage und Restore
- keine Pointer-Blockade durch Glow-/Gradient-Layer
- Reduced Motion und grosse Schrift ohne horizontalen Overflow

Aktueller Stand dieser damaligen Punkte:

1. Das aktuelle Golden-Path-APK ist auf dem Samsung installiert. Planvorschau,
   Scroll, Android Back und Background/Foreground sind erneut gruen.
   Grossschrift und Reduced Motion bleiben durch die historische
   Membership-Evidenz belegt, wurden im Golden-Path-Pass aber nicht erneut
   umgestellt.
2. Ultra Prepared Activity bleibt ohne echtes canonical Event offen; das
   QA-Harness erzeugt weiterhin bewusst kein Fake-Event.
3. Google Play Internal Testing fuer Providerpreis, Kauf, Restore, Pending,
   Grace, Expired und Account Conflict bleibt blockiert.
4. Externe Legal-/Fair-Use- und Store-Freigabe fuer Paid/Public Launch bleibt
   blockiert.

Diese Punkte blockieren weiterhin Paid/Public Release. Sie sind kein Grund,
Billing-, Entitlement- oder Product-Truth-Logik im Client zu umgehen.

## Controlled Preview Schema Gate - 2026-07-27

Geschlossen:

1. Sieben erlaubte QA-Variablen sind vollstaendig, ignoriert und unversioniert.
2. Erwarteter Preview-Ref stimmt mit CLI, Web, Mobile QA und Auth ueberein.
3. Production und Preview sind eindeutig getrennt.
4. 36 lokale und 35 Remote-History-Eintraege sind klassifiziert.
5. Eine reproduzierbare Baseline bis V48, Legal-/Usage-Additionen,
   RLS-Testplan und Rollback-Plan liegen vor.
6. Der lokale Neuaufbau, die zweite Ausfuehrung, Zwei-Account-RLS,
   Usage-Idempotenz und der Workout-Guard sind gruen.
7. Die generierte Baseline enthaelt keine E-Mail-Adresse, keinen Secret-/URL-
   Literal und keine account-spezifischen Profildefaults.

Offen:

1. mutierende Produkt-Golden-Paths mit QA A und QA B;
2. Privacy Export und separat freigegebener destruktiver QA-Delete-Pfad;
3. Auth-Leaked-Password-Protection als Projektsetting pruefen/aktivieren;
4. Performance-Advisor-Tech-Debt priorisieren;
5. Google Play Internal Testing und externe Legal-/Betreiberfreigabe.

Status:
**PREVIEW SCHEMA GATE PASS - RELEASE BLOCKERS REMAIN**.

## Verbleibende Blocker nach mutierenden Preview Golden Paths - 2026-07-27

Dieser Abschnitt ist fuer offene Golden-Path-Gates autoritativ.

1. **Food Scan Provider:** Synthetisches QA-Bild erreicht den Endpunkt, aber
   der Provider antwortet HTTP 503. Exit: Analyze -> Review -> Edit -> Confirm
   -> Reload ohne Fake-Daten.
2. **Mutierendes Offline Replay:** Cached Offline/Retry ist physisch bestanden;
   eine unterstuetzte accountgebundene Mutation muss ueber Force Stop und
   A/B-Wechsel genau einmal replayen.
3. **Next-Day History:** sicherer DayContext-Test-Clock fehlt. Reales
   Geraetedatum darf nicht unkontrolliert geaendert werden.
4. **Coach Apply:** Im aktuellen Product Scope existiert keine produktive
   reversible mutierende Coach-Action. Keine Navigation als Mutation zaehlen.
5. **Privacy Delete:** Export V2 A/B ist bestanden. Delete war in diesem
   Auftrag verboten und benoetigt eine eigene Owner-Freigabe.
6. **Google Play:** Internal Testing fuer Catalog, Purchase, Pending,
   Acknowledgement, Restore, Grace, Expiry, Refund, Conflict und RTDN.
7. **Legal/Operator:** finale Betreiberangaben, Data Safety, Health Apps
   Declaration und externe fachliche Pruefung.
8. **Tech Debt:** 512,99-kB-Product-UI-Chunk, iOS-SPM-Warnung,
   Gradle-9-Deprecations und Preview-Advisor-Befunde priorisieren.

Geschlossen sind Nutrition Save/Reload, Barcode Save/Reload, Workout
Process-Death-Restore/Finish, Privacy Export A/B, physischer Logout/Login A/B,
Cached Offline Today/Reconnect und der P0 Root-Touch-Gate.

Gesamturteil: **NOT READY - BLOCKERS REMAIN**.
