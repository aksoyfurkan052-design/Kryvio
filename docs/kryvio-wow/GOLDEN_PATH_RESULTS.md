# Kryvio Golden Path Results

Stand: 2026-07-29

## Aktuelle Golden-Path-Wahrheit

Kanonische Quellen:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md)
fuer die drei abgeschlossenen Preview-Pfade und
[COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md](./COACH_ACTION_PREVIEW_GOLDEN_PATH_RESULTS.md)
fuer die produktive Coach-Action.

| Pfad | Ergebnis |
| --- | --- |
| Food Scan | **PASS** |
| Mutating Offline Replay | **PASS** |
| Safe Day Rollover | **PASS** |
| Produktive reversible Coach-Action - Codevertrag | **PASS** |
| Coach Proposal -> Apply -> Reload -> Undo auf Preview | **PASS** |
| Coach Apply-/Undo-Replays | **PASS** |
| Coach Account-A/B-Isolation auf Preview | **PASS** |
| Coach Audit, Result-Version und Cleanup | **PASS** |

Aktuelle Regression: **151/151 Testdateien, 750/750 Tests**.

Aktuelles QA-Debug-APK:

- Version: **45.2 (47)**
- Groesse: **54.533.706 Bytes**
- SHA-256:
  `10B6108A22B4885BFE3C66F3CEE5371F560420F1D98AC4B7F6EDACCC3FC3E043`
- Samsung-Installation: **PASS**
- Root-Tabs: **5/5 PASS**
- Crash / ANR / ungefangener TypeError: **0 / 0 / 0**

Das unsigned Production-Release-Artefakt wurde separat aus Production-Assets
gebaut: **46.160.421 Bytes**, SHA-256
`B495C4E9BAFD9A0B36F46BCAF365112070DB2A3D2F77B86DB565D2C02383EE4B`.
Es wurde weder installiert noch veroeffentlicht.

## Produktive Coach-Action - aktuelles Golden-Path-Ergebnis

Implementiert ist `adjust_calorie_target`: ein serverautoritatives, auf
maximal 75 kcal begrenztes, bestaetigungspflichtiges und rueckgaengig
machbares Proposal. Der Codevertrag deckt Stale-Schutz, Transaktionssperre,
Idempotenz, Audit-Historie, Konfliktschutz und service-only Mutationen ab.

Die additive Migration
`20260729120000_productive_reversible_coach_action.sql` wurde bytegenau
ausschliesslich auf `Kryvio Preview` angewendet. SHA-256:
`EAFF62F7A038B65C6EAA5037805B8444A83352037FDC2FA4E997AED4D5DAAC32`.

Mit synthetischen QA-Konten bestanden:

1. QA A mit gueltiger canonical Nutrition-Recommendation;
2. Proposal und Before-/After-Diff;
3. ausdrueckliches Confirm;
4. serverseitiges Apply genau einmal;
5. Reload mit identischem Applied State;
6. Apply-Replay ohne zweite Mutation;
7. Undo und Reload auf den exakten Ausgangswert;
8. Undo-Replay ohne zweite Mutation;
9. QA B kann Proposal von A weder lesen noch resolven oder undoen;
10. Audit-Historie, Result-Version 2 und vollstaendiger Fixture-Cleanup.

Production blieb unveraendert. Offen bleiben der nicht autorisierte QA
Account Delete, Google Play Internal Testing sowie externe Legal- und
Betreiberfreigaben.

**Gesamturteil: NOT READY - BLOCKERS REMAIN.**

Abweichende Resultate in den folgenden datierten Zwischenstaenden sind
historisch; die Beweise bleiben zur Nachvollziehbarkeit erhalten.

## Historisches Urteil vor Abschluss der drei Preview-Blocker

**NOT READY - BLOCKERS REMAIN**

Der kombinierte Code- und Android-Build ist gruen. Mutierende Preview-
Golden-Paths fuer Nutrition, Barcode, Workout, Privacy Export sowie QA-A/B-
Isolation wurden gegen dedizierte synthetische Konten ausgefuehrt. Workout
Process-Death-Restore, Finish, Offline Cached Start/Reconnect und der
physische Accountwechsel A -> B sind auf dem Samsung belegt. Food Scan bleibt
wegen eines echten Provider-Fehlers blockiert; ein mutierendes Offline Replay,
ein sicherer Next-Day-Test-Clock-Lauf und eine produktive mutierende Coach-
Action fehlen. Es wurden weder private Hauptkonten noch Production, Store,
Deployment, Commit oder Push veraendert.

## Historisches Artefakt dieses Zwischenstands

| Feld | Wert |
| --- | --- |
| APK | `mobile/android/app/build/outputs/apk/debug/app-debug.apk` |
| Groesse | 55.957.459 Bytes |
| SHA-256 | `561273DEE4C4EB9B79B043D28038BDF578C270E84D070A08968DD1E198AFAED7` |
| Version | 45.1 (46) |
| Installation | 2026-07-27, finaler QA-Reinstall |
| Device | Samsung SM-S931B, Android 16, SDK 36 |
| WebView | 150.0.7871.181 |
| Locale / Zeitzone | de-AT / Europe/Istanbul |
| Font / Motion | 1.0 / window, transition und animator jeweils 0.5 |
| Backend | lokaler Preview-API-Adapter via ADB reverse; Supabase/Auth ausschliesslich Preview |

Der vorherige Membership-Build
`48982F46748F651700544156863910C94264E2399AA8AE4D92011A159FF6BD9B`
bleibt historische Membership-Evidenz und ist nicht das aktuelle
Golden-Path-Artefakt.

## Implementierte Haertungen

### Workout-Durability

- Start verwendet eine stabile Request-ID und eine deterministische
  Session-ID.
- Aktive Sessions werden serverseitig auf genau eine Live-Session pro Account
  begrenzt. Die additive Migration
  `20260727102000_workout_session_durability.sql` enthaelt den partiellen
  Unique Index.
- Draft-, Pause- und Finish-Mutationen tragen einen geordneten
  `mutationCreatedAt`-Zeitpunkt.
- Gleiche Requests werden als Replay behandelt, aeltere Writes als stale
  ignoriert und ein abgeschlossenes Workout bleibt terminal.
- Offline Completion bleibt lokal sichtbar und kann nicht durch einen
  spaeter eintreffenden alten Active-Draft ersetzt werden.
- Live Replan wird nur bei einer tatsaechlichen ersten Completion ausgeloest.

Die neue Migration ist auf Preview angewendet. Ein echter QA-A/B-Test bestaetigt
den One-Live-Session-Guard und die Account-Isolation. Process Death, Restore,
Finish und History auf dem physischen Geraet bleiben offen.

### Coach-Action-Lifecycle

- Proposals referenzieren die canonical Recommendation mit ID, Regelversion,
  Modellversion und Erstellungszeitpunkt.
- Resolve ist accountgebunden, idempotent und lehnt eine stale canonical
  Recommendation ab.
- Ein Before-/After-Diff wird vor einer bestaetigbaren Action dargestellt.
- Die serverseitige Route liest das gespeicherte Ergebnis nach konkurrierenden
  Resolves erneut.

Der aktuelle Coach erzeugt nur Navigation beziehungsweise Check-in-Aktionen.
Eine echte mutierende, reversible Action ist im produktiven Vertrag nicht
vorhanden. Der geforderte Apply-/Reload-Golden-Path bleibt deshalb
`BLOCKED`; es wurde keine Action erfunden.

### Onboarding-Resume

- Draft und aktueller Schritt werden gemeinsam und accountgebunden
  persistiert.
- Legacy-Snapshots werden defensiv migriert und der Schritt auf den gueltigen
  Bereich begrenzt.
- Locale-Wechsel uebersetzen keine Nutzereingaben.
- Ungueltiges Continue zeigt lokalisierte Validierung und fokussiert das erste
  fehlerhafte Feld.
- Completion bleibt ueber den vorhandenen idempotenten Starterplan-Vertrag
  serverseitig abgesichert.

### Privacy und Isolation

- Die Privacy-Export-Tabelle ist zentral definiert und jede Query muss mit der
  authentifizierten User-ID gefiltert werden.
- Export-Tests pruefen Vollstaendigkeit, Redaction und Zwei-Account-Isolation.
- Delete-Vertraege pruefen Auth, Reauth, explizite Bestaetigung und
  idempotente lokale Bereinigung.
- Privacy Export und Account Delete besitzen keinen Plan-Gate.

### Android-Back

Die physische Regression fand einen reproduzierbaren Fehler:
`Training -> Account -> Android Back` sprang auf Today. Der atomare
Account-Navigation-Snapshot speichert jetzt den aufrufenden Root-Tab.
Der neu installierte Build stellte Training danach korrekt wieder her.

## Automatisierte Evidenz

| Gate | Ergebnis |
| --- | --- |
| Fokussierte Durability-Suite | 12 Dateien, 51/51 Tests |
| Ergaenzende fokussierte Suite | 9 Dateien, 48/48 Tests |
| Root-Navigation nach physischem Befund | 1 Datei, 8/8 Tests |
| Vollstaendige Suite | 134/134 Dateien, 662/662 Tests, 9,57 s |
| TypeScript | Exit 0 |
| ESLint quiet | Exit 0 |
| Next.js Build | Exit 0, 48 statische Seiten |
| Mobile Vite | Exit 0, 369 Module |
| Capacitor Sync | Exit 0 |
| Android Debug | Exit 0, 309 Tasks, 4 s |

Warnungen:

- `kryvio-product-ui` ist 512,99 kB minifiziert beziehungsweise 173,08 kB
  gzip und liegt ueber dem 500-kB-Hinweiswert.
- Next First Load JS bleibt auf zentralen Produktseiten gross, unter anderem
  Nutrition 612 kB, Workouts 599 kB und Dashboard 595 kB.
- Capacitor meldet fuer das ML-Kit-Barcode-Plugin weiterhin fehlende
  iOS-SPM-Kompatibilitaet.
- Gradle meldet `flatDir` und veraltete Features vor Gradle 9.

## Physische Samsung-Evidenz

Auf dem exakt gehashten APK wurden ohne Datenmutation geprueft:

- Installation und Cold Launch: erfolgreich.
- Root-Tabs Today, Nutrition, Training, Recovery und Coach: 5/5 erreichbar.
- Account und Membership: erreichbar.
- Free-, Pro- und Ultra-Vorschau: 3/3 wechselbar; der serverseitige aktuelle
  Plan blieb unveraendert Ultra.
- Membership Scroll, Fair Use, Manage Subscription und Restore Purchases:
  sichtbar; keine Store-Aktion ausgeloest.
- Android Back aus Account: vorheriger Root-Tab wird nach der Reparatur
  wiederhergestellt.
- Background und Foreground: erfolgreich.
- Gefilterter Prozesslog: 0 Crash-, ANR-, `TypeError`-,
  `ReferenceError`- oder ungefangene Runtimefehler.

Die UI-Dumps wurden nur temporaer verarbeitet und anschliessend geleert. Es
wurden keine privaten Screenshots, Videos oder Inhalte als Evidenz gespeichert.

## Startmessung

Zehn echte Kaltstarts auf dem Samsung:

| Metrik | Median | Langsamster Lauf |
| --- | ---: | ---: |
| Time to App Shell | 115,6 ms | 122,4 ms |
| Time to First Meaningful Content | 228,6 ms | 243,8 ms |
| Time to Today Decision | 228,6 ms | 243,8 ms |
| Time to Interactive | 228,6 ms | 243,8 ms |
| Bootstrap Network Duration | 2.735,3 ms | 4.368,6 ms |
| Android Activity Total Time | 328 ms | 340 ms |

Bei allen zehn Laeufen war der erste interaktive Zustand ein
accountgebundener Cache mit sichtbarer Shell und sichtbarer Decision. Der
Netzwerk-Bootstrap lief danach weiter. Die Messung deckt keine mutierenden
Save-, Reconnect- oder Providerlatenzen ab.

Das instrumentierte 50-Transition-Harness war im normalen APK nicht aktiviert
und meldete `qa_runtime_not_enabled`. Dieser Test wird nicht als bestanden
gezaehlt; die reale 5-Tab-Matrix ist separat bestanden.

## Historische Golden-Path-Matrix vor Preview-Provisionierung

| Flow | Automatisiert | Physisch | Status |
| --- | --- | --- | --- |
| Fresh Account und Onboarding Resume | Resume, Validation und Idempotenz getestet | lokale QA-Secrets und bestaetigter Preview-Ref fehlen | BLOCKED |
| Nutrition Search / Review / Save | gemeinsamer Confirm-Vertrag getestet | Preview-Mutation ohne Ref-Gate unzulaessig | BLOCKED |
| Barcode Scaling / Debounce / Save | Mapping- und Vertragsabdeckung vorhanden | Preview-Mutation ohne Ref-Gate unzulaessig | BLOCKED |
| Food Scan / Quota / Confirm | Fehler-, Quota- und Confirm-Vertraege vorhanden | QA-Bild, lokale QA-Secrets und Ref-Gate fehlen | BLOCKED |
| Meal Reload / Live Replan / History | Source Contracts und Idempotenz gruen | Save, Reload und Day Rollover nicht physisch | BLOCKED |
| Workout Start / Restore / Finish | Ordering, Replay, Terminal Finish und Queue gruen | Preview unbestaetigt; Migration-Historie divergent | BLOCKED |
| Coach Proposal / Apply / Reload | canonical Stale-/Replay-Vertrag gruen | Keine produktive mutierende Action | BLOCKED |
| Zwei-Account-Isolation | Cache-, Queue-, Retry- und Export-Isolation getestet | lokale QA-Secrets und Ref-Gate fehlen | BLOCKED |
| Offline Replay | account- und environmentgebundene Queue getestet | Kein mutierender Geraetetest | BLOCKED |
| Logout Cleanup | Orchestrator- und Fehlerfortsetzung getestet | Kein Zwei-Account-Geraetetest | BLOCKED |
| Health-/Weight-Retry | Owner- und Restart-Vertraege getestet | Kein Accountwechsel mit pending Retry | BLOCKED |
| Privacy Export | Vollstaendigkeit, Redaction und Isolation getestet | lokale QA-Secrets und Ref-Gate fehlen | BLOCKED |
| Account Delete | Auth-, Reauth- und Vertragspruefung gruen | Delete-Account ohne lokale Secret-Quelle nicht verifizierbar | BLOCKED |
| Google Play Billing | lokale Contract-Tests vorhanden | Internal Testing, Catalog und RTDN fehlen | BLOCKED |
| Legal / Operator | Vollstaendigkeit inventarisiert | Betreiberangaben und externe Freigabe fehlen | BLOCKED |

## Erforderliche QA-Konten

- QA Account A fuer mutierende Nutrition-, Workout- und Offline-Flows.
- QA Account B fuer Cache-, Queue-, Retry- und Export-Isolation.
- Separates loeschbares QA-Konto fuer Privacy Delete.

Alle Konten muessen synthetische Daten, keine privaten Health-Werte und keine
echten Hauptkontoinhalte verwenden. Bis diese Konten vorhanden sind, werden
keine destruktiven oder accountwechselnden Tests auf dem Samsung ausgefuehrt.

## Remote- und externe Blocker

1. Freigegebene Supabase-Preview und Anwendung der additiven
   Workout-Durability-Migration.
2. Physischer Nutrition-, Workout-, Offline- und Zwei-Account-Golden-Path.
3. Produktiv unterstuetzte, reversible Coach-Mutation oder bewusste
   Produktentscheidung, den mutierenden Coach-Gate zu entfernen.
4. Privacy Export und Delete mit dediziertem QA-Konto.
5. Google Play Internal Testing mit echten Providerpreisen, Pending,
   Acknowledgement, Restore, Upgrade, Downgrade, Grace, Expired, Refund,
   Account Conflict und RTDN.
6. Finale Betreiberangaben, Data Safety, Health Apps Declaration und externe
   Legal-/Datenschutzpruefung.
7. Performance-Arbeit an den grossen Web- und Product-UI-Bundles.

## Git-Sicherheit

- Branch / HEAD: `main` /
  `cb9c3d5e99489476cc07a00260143fe62ddebb0a`.
- Der bereits vor diesem Pass stark veraenderte Working Tree bleibt dirty:
  final 117 tracked geaenderte und 203 untracked Dateien, 0 staged.
- 105 untracked Dateien sehen nach Screenshot-, Video-, XML- oder anderer
  Evidenz aus. Sie wurden nicht gestaged und muessen vor einem spaeteren
  Review-Commit einzeln als synthetisch beziehungsweise nicht privat
  klassifiziert oder ausgeschlossen werden.
- Keine untracked Datei ab 5 MB und keine `.env`-, Key- oder
  Credential-benannte Statusdatei gefunden.
- `git diff --check`: Exit 0; nur bestehende LF/CRLF-Hinweise.
- High-Confidence-Secret-Scan im etwa 1,2-MB-Tracked-Diff: 0 Treffer.
- Vorab-Patch ausserhalb des Repositories:
  `C:\Users\aksoy\Downloads\kryvio-before-golden-paths-2026-07-27.patch`
- Patch SHA-256:
  `A6C859B3B08C6EF63C13A029561D27F65F7B735355E866B821FBEC735AD77DEA`
- Keine Datei wurde gestaged.
- Kein Commit und kein Push wurden erstellt.
- Ausschliesslich die vier freigegebenen Preview-Migrationen wurden remote
  angewendet; Production blieb unveraendert.
- Kein Deployment und kein Store-Upload wurden ausgefuehrt.

## Historischer Controlled QA Environment Preflight - 2026-07-27

Status zu diesem Zeitpunkt: **BLOCKED - PREVIEW PROJECT MISMATCH**

Der Owner meldet QA Account A, QA Account B und QA Delete Account als
vorhanden. Die vorgeschriebene lokale, ignorierte Secret-Quelle ist jedoch
nicht vorhanden: Keiner der sieben freigegebenen Variablennamen ist in
Prozess-, User- oder Machine-Environment oder in einer lokalen QA-Datei
gesetzt. Es wurden keine Werte ausgegeben, dokumentiert oder erzeugt.

App und Supabase CLI sind aktuell auf denselben Ref konfiguriert. Da
`KRYVIO_EXPECTED_PREVIEW_PROJECT_REF` fehlt, kann dieser Ref nicht als die
explizit freigegebene Preview bestaetigt werden. Die App-API zeigt auf den
bestehenden Vercel-Origin, ohne separates lokales Environment-Label.
Entsprechend wurde keine Remote-Mutation und kein Login mit einem unbekannten
oder privaten Account ausgefuehrt.

Die read-only Migrationsliste zeigt umfangreiche historische Abweichungen
zwischen lokal und remote. Insbesondere
`20260727102000_workout_session_durability.sql` ist nur lokal. Die Migration
wurde nicht angewendet. Vor einer Anwendung sind Ref-Bestaetigung,
Migrations-Reconciliation, Konfliktpruefung, RLS-Pruefung und eine
dokumentierte Rollback-Strategie erforderlich.

### In diesem Pass bestaetigt

- Backup-Patch lesbar, SHA-256 unveraendert.
- 117 tracked Modifications, 203 untracked Dateien, 0 staged.
- High-confidence Secret Scan: 0 Treffer.
- 134/134 Testdateien und 662/662 Tests bestanden.
- Typecheck und ESLint bestanden.
- Next.js Build mit 48/48 Seiten bestanden.
- Mobile Build, Capacitor Sync und Android Debug Build bestanden.
- APK: 54.620.613 Bytes, SHA-256
  `24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C`.
- APK per `adb install -r` auf SM-S931B installiert; Device-Hash stimmt exakt.
- Keine UI-Interaktion in eine unbekannte bestehende Account-Session.

Fresh Account, Nutrition, Next-Day History, Workout, Zwei-Account, Offline,
Logout, Privacy Export und Delete bleiben **BLOCKED**. Coach Apply bleibt
zusaetzlich **BLOCKED**, weil keine produktive mutierende reversible Action
existiert.

## Preview Schema Gate - 2026-07-27

Status: **PASS - PRODUCT GOLDEN PATHS REMAIN**

- Preview-Ziel ueber CLI, Web, Mobile QA, Auth und ignorierte lokale
  Konfiguration erneut bestaetigt.
- Genehmigter Baseline-SHA byte-for-byte bestaetigt.
- Exakt Baseline, Legal, Usage und Workout-Verifikation auf Preview
  angewendet.
- Lokale/remote Migration History 4/4 identisch; Follow-up-Dry-Run aktuell.
- 52 Tabellen, alle mit RLS; 17 Functions, 16 Trigger, 107 Policies,
  131 Indexes und zwei Buckets.
- Legal Own Read, A/B-Isolation und direkter Mutationsschutz bestanden.
- Usage Request-Idempotenz, A/B-Isolation und direkter Client-Deny bestanden.
- One-Live-Workout-Guard und A/B-Isolation bestanden.
- Temporaere Legal- und Workout-Pruefdaten entfernt; QA Usage restauriert.
- Production unveraendert: 35 Migrationen, 51 Tabellen, 51 mit RLS.

Fresh Account, Nutrition Save/Reload, physischer Workout Restore/Finish,
Offline Replay, Privacy Export/Delete, Google Play und Legal Review bleiben
weiterhin **BLOCKED**.

### Releaseurteile

| Ziel | Urteil |
| --- | --- |
| Nicht-destruktive Owner-QA | READY FOR OWNER QA |
| Single-Account Closed Beta | NOT READY - BLOCKERS REMAIN |
| Multi-Account Closed Beta | NOT READY - BLOCKERS REMAIN |
| Public Beta | NOT READY - BLOCKERS REMAIN |
| Paid Launch | NOT READY - BLOCKERS REMAIN |

## Historischer Mutating Preview Golden Path Zwischenstand - 2026-07-27

Dieser Abschnitt ist fuer den aktuellen Stand autoritativ. Fruehere
Preflight-Abschnitte bleiben historische Evidenz fuer korrekt geschlossene
Gates.

### Target und Grenzen

- Preview-Target vor Remote-Aktionen insgesamt 23-mal erfolgreich bestaetigt.
- CLI, Web, Mobile QA, Auth und erwarteter Ref stimmten ueberein; Production
  war verschieden.
- Production blieb bei 35 Migrationen, 51 `public` Tabellen und 51/51 RLS.
- Keine Production-Mutation, kein Account Delete, kein Store-Kauf, kein
  Deployment, kein Commit und kein Push.
- Verwendet wurden ausschliesslich synthetische Preview-QA-Daten.

### Flow-Ergebnisse

| Flow | Ergebnis | Beleg und Grenze |
| --- | --- | --- |
| Fresh Account / Onboarding / Relaunch | PASS WITH WARNINGS | initial leerer QA-Zustand, Legal/Onboarding, Bootstrap und Relaunch; spaeterer Rerun verweigerte einen destruktiven Reset |
| Nutrition Search / Review / Save / Reload | PASS WITH WARNINGS | `QA Test Food`, 100 -> 180 g, canonical Confirm, gleiche Idempotency-Key-Wiederholung ohne Duplikat, Reload/History |
| Barcode / Review / Save / Reload | PASS WITH WARNINGS | synthetischer OFF-Code, signiertes Review, Portionsskalierung, Save/Replay/Reload; Kamera, Torch und Android Back physisch |
| Food Scan | BLOCKED | synthetisches Bild erreichte den Endpunkt; Provider antwortete HTTP 503; keine Mahlzeit gespeichert und Usage nicht unfair mehrfach verbraucht |
| Live Replan | PASS WITH WARNINGS | Nutrition-/Workout-Refresh blieb idempotent; keine erfundene Recovery-Aenderung |
| Next-Day History | BLOCKED | kein sicherer Test-Clock-Mechanismus fuer diesen Lauf; reales Geraetedatum blieb unveraendert |
| Workout Start / Pause / Process Death / Restore / Finish | PASS WITH WARNINGS | stabile Session, Double-Start-Guard, Set 31 kg nach Process Death restauriert, weiteres Set, terminales Finish und History |
| Offline Cached Start / Reconnect | PASS | accountgebundene gecachte Today-Decision blieb sichtbar; Offline-Status, gueltige Session, Retry und Reconnect bestanden |
| Mutierendes Offline Replay | BLOCKED | Queue-/Owner-/Idempotenz-Vertraege automatisiert gruen; keine unterstuetzte physische Offline-Mutation bis Replay ausgefuehrt |
| Zwei-Account-Isolation | PASS WITH WARNINGS | A Logout -> B Login physisch; B zeigte eigenen Account, eigene Nutrition und keinen aktiven A-Workout-Zustand; RLS und Export A/B automatisiert/remote |
| Logout Cleanup | PASS WITH WARNINGS | Login-Screen nach A-Logout, anschliessender B-Login ohne alten sichtbaren Content; absichtlich fehlschlagender Cleanup-Pfad nur automatisiert |
| Privacy Export V2 | PASS | A und B separat exportiert; keine Tokens, Service Keys oder Fremddaten |
| Privacy Delete | NOT RUN | im Auftrag ausdruecklich verboten |
| Coach Action | BLOCKED | `NO MUTATING COACH ACTION IN CURRENT PRODUCT SCOPE`; keine Fake-Mutation erfunden |

Harness-Run: `qa-ms38nyot-95f5cb45`.

### Gemessene Remote-Zeiten

| Operation | Dauer |
| --- | ---: |
| Nutrition Search | 443,5 ms |
| Nutrition Save | 1.760,0 ms |
| Nutrition Idempotency Replay | 412,8 ms |
| Product Truth Refresh | 1.349,3 ms |
| Barcode Lookup | 477,9 ms |
| Barcode Save | 2.175,3 ms |
| Barcode Reload | 1.253,7 ms |
| Food-Scan-Fehler | 764,1 ms |
| Workout Start | 962,2 ms |
| erster Satz | 402,2 ms |
| Pause | 427,9 ms |
| Bootstrap Restore | 1.750,6 ms |
| Finish | 1.679,5 ms |
| History Reload | 1.513,9 ms |
| Privacy Export A / B | 2.768,7 / 4.014,7 ms |

Diese Werte sind End-to-End-Netzwerkzeiten des QA-Harness. Lokale UI-,
Server- und Render-Anteile wurden nicht kuenstlich getrennt oder geschaetzt.

### Samsung-Evidenz

- Finale APK: 55.957.459 Bytes, Version 45.1 (46), SHA-256
  `561273DEE4C4EB9B79B043D28038BDF578C270E84D070A08968DD1E198AFAED7`.
- Lokaler APK-Hash und Hash des installierten `base.apk` stimmen exakt
  ueberein.
- Finaler Cold-Activity-Launch: 362 ms; dies ist nicht gleich TTFMC.
- Sichtbarer `PREVIEW`-Marker und Preview-API via ADB reverse bestaetigt.
- Finale Root-Navigation: 50/50 kohaerente physische ADB-Taps.
- Laufzeitaudit des finalen APK: 0 Crash, 0 ANR, 0 `TypeError`,
  0 `ReferenceError`.
- Vorheriger Frame-Lauf im selben Codepass: 1.868 Frames, 4 janky (0,21 %),
  p50 8 ms, p90/p95/p99 16 ms. Der Android-Zaehler fuer hohe Input-Latenz
  war geraeteweit/kumulativ und wird nicht als App-Messwert interpretiert.
- Physische Workout-Regression fand eine Blur/Pause-Race-Condition. Die
  Hintergrundpersistenz blockiert den sichtbaren Pause-/Continue-Tap jetzt
  nicht mehr; Regression auf dem Samsung bestanden.
- Evidenzordner:
  `docs/kryvio-wow/evidence/preview-golden-paths-2026-07-27/`.

### Abschliessende technische Gates

| Kommando | Ergebnis |
| --- | --- |
| `npm.cmd test` | Exit 0; 137/137 Dateien; 665/665 Tests; 5,10 s |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; 48/48 Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; 369 Module; bekannte 512,99-kB-Chunk-Warnung |
| `npm.cmd run sync --workspace mobile` | Exit 0; bekannte iOS-SPM-Pluginwarnung |
| `npm.cmd run sync:qa --workspace mobile` | Exit 0; Preview-Marker und lokaler Preview-API-Adapter |
| `gradlew.bat assembleDebug` | Exit 0; 309 Tasks; Gradle-8-Deprecation-/flatDir-Warnungen |
| `adb install -r app-debug.apk` | Exit 0; finales APK auf SM-S931B |

Der erste direkte Gradle-Aufruf scheiterte an fehlenden Shell-Variablen
`JAVA_HOME`/`ANDROID_HOME`; mit den installierten Android-Studio-/SDK-Pfaden
bestand derselbe Build. Es liegt kein Compiler- oder Projektfehler vor.

### Finales Urteil

**NOT READY - BLOCKERS REMAIN**

Die zentralen Nutrition-, Workout-, Privacy-Export- und A/B-Vertraege sind
jetzt gegen Preview belegt. Food Scan, mutierendes Offline Replay,
kontrollierter Day-Rollover, mutierende Coach Action, QA Delete, Google Play
Internal Testing und externe Legal-/Betreiberfreigaben bleiben echte Gates.

## Remaining Preview Blockers - Abschluss 2026-07-27

Dieser Abschnitt ersetzt fuer die drei bearbeiteten Pfade den unmittelbar
vorherigen `BLOCKED`-Stand.

| Pfad | Ergebnis | Evidenz |
| --- | --- | --- |
| Food Scan | PASS | echte Providerantwort, Review, Grammkorrektur, Confirm, Reload, History, Quota Delta 1, Non-Food-Rejection |
| Mutierendes Offline Replay | PASS | Check-in Queue ueber Force Stop persistent, A/B-gebunden, Replay exakt einmal |
| Sicherer Day Rollover | PASS | QA-Test-Clock, N -> N+1, History erhalten, kein Meal verschoben, kein Starterduplikat |

Finale Regression: 143/143 Testdateien, 699/699 Tests sowie Typecheck, Lint,
Web-, Mobile-, QA-Capacitor- und Android-Build bestanden.

Finales APK: Version 45.2 (47), 54.485.512 Bytes, SHA-256
`6E38D5364A55A33402A2182BC5DC25AFF0DE9BD3ABF06AE60B99799B3FB0CB68`;
auf Samsung installiert, 5/5 Root-Tabs und Runtime-Log ohne Crash/ANR/
ungefangenen TypeError.

Kanonischer Detailbericht:
[REMAINING_PREVIEW_BLOCKERS_RESULTS.md](./REMAINING_PREVIEW_BLOCKERS_RESULTS.md).

Gesamturteil bleibt **NOT READY - BLOCKERS REMAIN**, weil Coach Apply,
autorisiertes QA Delete, Google Play Internal Testing und externe Legal-/
Betreiberfreigaben weiterhin offen sind.
