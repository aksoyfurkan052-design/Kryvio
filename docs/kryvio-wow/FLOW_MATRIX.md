# Kryvio - Critical Flow Matrix

Stand: 2026-07-27

## Definition of Done

`E2E complete` bedeutet: erreichbar, Hauptaktion funktioniert, Daten werden korrekt gespeichert und erneut geladen, Navigation bleibt stabil, Fehler/Berechtigungen/Entitlement werden behandelt, es entsteht kein Duplikat und betroffene Screens werden aktualisiert. Alles darunter ist ausdruecklich `teilweise` oder `offen`.

## Flow-Vertrag und Happy Path

| # | Flow | Start -> Ende | Voraussetzungen | Happy Path und Persistenz |
| --- | --- | --- | --- | --- |
| 1 | App oeffnen und Today verstehen | Kaltstart -> Today Decision | gueltige Session, Beta-Zugang | AAL pruefen, Bootstrap einmal laden, Today rendern; keine Mutation |
| 2 | Morning Briefing oeffnen | Today/Notification -> Briefing/Decision | Briefing aktiv, ggf. Notification Permission | Deep Link oeffnet aktuellen Tagesstatus; Settings persistiert |
| 3 | Mahlzeit manuell erfassen | Nutrition/Quick Add -> Food Review | Auth, Pro, Online fuer Suche | Referenz waehlen, Gramm pruefen, bestaetigen; Meal + Review speichern |
| 4 | Mahlzeit mit AI Food Scan | Nutrition/Quick Add -> Food Review | Auth, Quota, Kamera/Galerie, Online | Foto einmal analysieren, Komponenten pruefen; Foto nicht speichern |
| 5 | Barcode scannen | Nutrition/Quick Add -> Product Review | Auth, Pro, Kamera | EAN debounce, Produkt aufloesen, Frame einfrieren; noch keine Meal-Mutation |
| 6 | Scan-Ergebnis bearbeiten | Food/Product Review -> aktualisierte Review | signierte Referenz | Gramm/Komponenten aendern; Makros/Mikros deterministisch neu berechnen |
| 7 | Mahlzeit speichern | Review -> Nutrition Success/Timeline | gueltiger Draft, Idempotency Key | serverseitig neu berechnen, Meal speichern, Review verknuepfen, Reload |
| 8 | Tagesziele aktualisieren | gespeichertes Meal -> Today/Nutrition | erfolgreicher Meal Write | Nutrition Today und Decision invalidieren/refreshen, Recovery unveraendert |
| 9 | Gewicht eintragen | Quick Add/Profile -> Weight Trend | Auth, valider Wert | lokales/idempotentes Upsert, Sync, Bootstrap/Trend aktualisieren |
| 10 | Body Check-in durchfuehren | Recovery/Quick Add -> Check-in Summary | Auth, Consent | Schlaf/Energie/Stress/Soreness erfassen und validieren |
| 11 | Koerperbereich markieren | Check-in -> Body Map Selection | Check-in Draft | Front/Back Region waehlen, Textliste spiegeln, Draft speichern |
| 12 | Check-in speichern | Check-in Summary -> Recovery/Today | valider Draft, kein Safety Stop | Check-in upsert, Recovery + Decision serverseitig neu berechnen |
| 13 | Trainingsplan erstellen | Training Plans -> gespeicherter Plan | Auth, Pro | Aktivitaet, Uebungen, Sets/Reps/RPE validieren, Template speichern/reload |
| 14 | Training starten | Training Today/Plan -> Live Workout | kein anderer aktiver Workout | expliziter Start erzeugt genau eine aktive Session |
| 15 | Satz protokollieren | Live Workout -> naechster Satz | aktive Session | Gewicht/Reps/RPE speichern, Timer starten, Session aktualisieren |
| 16 | Training pausieren | Live Workout -> Paused | aktive Session | Status pausiert und Laufzeit persistiert |
| 17 | App waehrend Training neu starten | Paused/Active -> Kaltstart | aktive/pausierte Session | Bootstrap erkennt aktive Session; keine zweite Session |
| 18 | Training fortsetzen | Today/Training -> Live Workout | aktive/pausierte Session | existierende Session laden und weiterfuehren |
| 19 | Training abschliessen | Live Workout -> Summary/History | aktive Session | Status completed, Last/PR/History speichern, Recovery + Decision refreshen |
| 20 | Recovery oeffnen | Root Tab -> Recovery | Auth | aktuelle Recovery, Treiber, Freshness und Aktion laden; keine Mutation |
| 21 | Recommendation erklaeren | Today/Recovery -> Why Today | aktuelle Recommendation | Evidence, fehlende Signale, Confidence, Gueltigkeit anzeigen |
| 22 | Coach oeffnen | Root Tab -> Coach Home | Auth, Ultra | serverseitigen Kontext/Decision anzeigen; keine erfundenen Daten |
| 23 | Coach-Aktion ausfuehren | Coach Proposal -> Zielscreen/Result | bestaetigte Action, Entitlement | Diff zeigen, bestaetigen, serverseitig anwenden, Result/Undo falls moeglich |
| 24 | Health-Daten verbinden | Devices -> verbunden/synchronisiert | Android Health Connect, Pro, Consent | Runtime Permissions anfragen, lesen, Summaries upserten, Bootstrap refreshen |
| 25 | Berechtigung reparieren | Signalfehler -> System Permission -> Devices | fehlende/entzogene Permission | konkrete Einstellung oeffnen, erneut pruefen, Signalstatus aktualisieren |
| 26 | Supplement eintragen | Supplements -> Routine Timeline | Auth, Pro | Name/Menge/Einheit/Zeit validieren, Routine speichern, Reminder planen |
| 27 | Wochenbericht oeffnen | Recovery/Account -> Weekly Review | Ultra, ausreichende Daten | serverseitig belegte Trends laden; keine Muster bei geringer Abdeckung |
| 28 | Paywall oeffnen | Gate/Membership -> Contextual Paywall | nicht berechtigt | Capability-spezifischen Nutzen und Store-Katalog anzeigen |
| 29 | Kauf starten | Paywall -> Billing Provider | Store-Katalog, Konto, Online | Product/Offer aus Store, Purchase Token serverseitig verifizieren |
| 30 | Kauf abbrechen | Billing Provider -> Paywall | laufender Kauf | Cancel ohne Entitlement-Aenderung, UI reaktivieren |
| 31 | Kauf wiederherstellen | Membership -> Entitlement refresh | Store-Konto, Online | Store Purchases laden, serverseitig verifizieren, Bootstrap refreshen |
| 32 | Sprache wechseln | Settings -> gesamte App neue Locale | Supported Locale | sofort anwenden, localStorage/Preferences + Profil speichern |
| 33 | Daten exportieren | Settings -> Download/Share | Auth, aktuelle MFA falls verlangt | alle Nutzertabellen exportieren, temporaere Datei sicher behandeln |
| 34 | Account loeschen | Settings -> Delete Confirm -> Logout | Auth, Reauth/MFA, explizite Bestaetigung | serverseitig Accountdaten loeschen, Storage/Queues/Session bereinigen |
| 35 | Logout | Account -> Auth | Auth | Session, Cache, Queue, Notifications und sensitiven UI-State bereinigen |
| 36 | Login mit anderem Account | Auth -> neuer Today | zweites eingeladenes Konto | neue Session/Bootstrap; keinerlei Daten/Queue/Reminder des ersten Kontos |

## Zustands-, Risiko- und Evidenzmatrix

Abkuerzungen: `L/E/C/O` = Loading/Error/Cancel/Offline. `R` = runtime beobachtet, `A` = automatisiert, `C` = Codeaudit, `X` = extern blockiert.

| # | L/E/C/O | Navigation, Duplikate und Sicherheit | Status / Evidenz | Score |
| --- | --- | --- | --- | --- |
| 1 | Y/Y/Y/P | Single-flight erforderlich; Health/Queue erst nach Bootstrap | **Teilweise E2E**: Owner cold start R; Auth/Bootstrap A | 7/10 |
| 2 | Y/Y/Y/Y | Accountgebundener Day-Key-/Versions-Receipt; Skip; aktives Workout/Overlay blockiert; sensible Copy bleibt ausserhalb des Receipts | **Code/Automatisierung gruen**, Notification- und erster-Tagesstart-Runtime im Teil-5-Build offen | 7/10 |
| 3 | Y/Y/Y/P | Einstieg via Nutrition/Quick Add; derselbe Review-Vertrag noetig | **Teilweise**: Search R, Save nur A/C | 5/10 |
| 4 | Y/Y/Y/P | Capture-Lifecycle, einmalige Analyse, kein Foto-Logging | **Teilweise**: Non-food Reject R; echter Food-Happy-Path offen | 4/10 |
| 5 | Y/Y/Y/P | ML Kit debounce; manueller EAN als Fallback | **Teilweise**: Nutella-Aufloesung R; Kamera-EAN bis Review offen | 6/10 |
| 6 | Y/Y/Y/P | Client-Summen duerfen Server nicht steuern | **Teilweise**: 100 -> 200 g R; Komponenten-Edit nur A/C | 7/10 |
| 7 | Y/Y/Y/P | Idempotency und accountgebundene Offline Queue kritisch | **Nicht live belegt**; API/Unit A | 4/10 |
| 8 | Y/Y/N/P | nur Nutrition/Decision invalidieren; keine Recovery-Rueckwirkung | **Automatisiert/Code gruen**, persistierender Save/Reload-Nachweis offen | 6/10 |
| 9 | Y/Y/Y/P | Retry ist accountgebunden und Keystore-gesichert; physischer Accountwechsel bleibt zu pruefen | **Code/Automatisierung gruen**, physischer Zwei-Account-Retry offen | 5/10 |
| 10 | Y/Y/Y/P | Draft muss Quelle/Datum erklaeren | **Teilweise runtime**, kein neuer Submit | 5/10 |
| 11 | N/Y/Y/N | Front/Back und Textalternative; Farbe nie allein | **Runtime** Front/Back; TalkBack offen | 6/10 |
| 12 | Y/Y/Y/P | Safety Stop darf keine normale Trainingsempfehlung liefern | **Automatisiert**, Persistenz-E2E offen | 5/10 |
| 13 | Y/Y/Y/P | doppelte Submits verhindern; Templates account-isoliert | **Teilweise** Builder R, CRUD API A | 6/10 |
| 14 | Y/Y/Y/P | DB-Regel maximal eine aktive/pausierte Session | **Nicht live belegt**; A/C | 4/10 |
| 15 | Y/Y/Y/P | Offline/autosave und Serverkonflikt | **Nicht live belegt**; A/C | 4/10 |
| 16 | Y/Y/Y/P | Pausestatus und Timer atomar | **Nicht live belegt**; A/C | 4/10 |
| 17 | Y/Y/N/Y | Queue-/Retry-Isolation ist implementiert; Prozesskill und Accountwechsel muessen physisch belegt werden | **Code/Automatisierung gruen**, Restore-E2E offen | 5/10 |
| 18 | Y/Y/Y/P | Resume darf keine zweite Session erzeugen | **Nicht live belegt**; A/C | 4/10 |
| 19 | Y/Y/Y/P | idempotenter Finish, kein erfundener Recovery-Effekt | **Nicht live belegt**; A/C | 4/10 |
| 20 | Y/Y/Y/Y | Root Tab stabil; maximal vier zentral gerankte Treiber; stale/missing pro Signal markieren | **Physisch bestanden** fuer finale Recovery und Missing HRV; kontrollierte no-Health/offline-Matrix offen | 8/10 |
| 21 | Y/Y/Y/Y | Recommendation, Reason, Evidence und Confidence muessen dieselbe Version und zentrale Mapping-Funktion verwenden | **Physisch bestanden** fuer Recovery/Evidence/Back; Coach-Phase offen | 8/10 |
| 22 | Y/Y/Y/P | Client-Healthkontext wird ignoriert; serverseitige Account-Isolation | **Runtime** Home + Antwort | 6/10 |
| 23 | Y/Y/Y/P | sichtbare Bestaetigung; Proposal accountgebunden | **Implementiert**, Resolve/Reload nicht live | 4/10 |
| 24 | Y/Y/Y/P | Consent, Runtime Permissions, sichere accountgebundene Queue | **Runtime teilweise**; P0 Queue-Risiko | 5/10 |
| 25 | Y/Y/Y/P | Android Settings Rueckkehr und erneute Pruefung | **Teilweise**, revoke/partial nicht getestet | 4/10 |
| 26 | Y/Y/Y/P | Reminder-ID und Queue muessen accountgebunden sein | **Teilweise runtime**, Save/Timezone offen | 5/10 |
| 27 | Y/Y/Y/P | keine ungestuetzten Muster; Zeitraeume lokalisieren | **Implementiert**, Story-E2E teilweise | 5/10 |
| 28 | Y/Y/Y/Y | Back/Close sichtbar; keine Dark Patterns | **Runtime** Membership, Context Paywall nur C | 5/10 |
| 29 | Y/Y/Y/Y | Client darf Tier nie setzen; Token serverseitig pruefen | **Extern blockiert**, Production locked | 4/10 Cap |
| 30 | Y/Y/Y/Y | Cancel darf keine Subscription schreiben | **Code/Tests**, Store-runtime offen | 4/10 |
| 31 | Y/Y/Y/Y | Account-Konflikt/Grace/Pending behandeln | **Extern blockiert**, Restore-Button nur R | 4/10 Cap |
| 32 | Y/Y/N/Y | Prioritaet Auswahl -> Profil -> Storage -> English; Logout darf Locale behalten | **Automatisiert gruen**, DE/EN/TR Reload/Logout/OAuth runtime offen | 7/10 |
| 33 | Y/Y/Y/P | temporaere Datei, sichere Freigabe, keine fremden Accounts | **Unvollstaendig**: neue Intelligence-Tabellen fehlen | 3/10 |
| 34 | Y/Y/Y/P | destruktiv, Reauth, serverseitige Vollstaendigkeit | **Nicht live belegt**; API/Tests | 3/10 P0 vor Public |
| 35 | Y/Y/Y/Y | Cleanup-Orchestrator ist implementiert; Reminder und Fehlerpfad muessen auf dem Geraet belegt werden | **Code/Automatisierung gruen**, physischer Cleanup-E2E offen | 5/10 |
| 36 | Y/Y/Y/P | Owner-/Environment-Mismatch blockiert vor dem Netzwerk; reale Konten muessen den Vertrag bestaetigen | **Code/Automatisierung gruen**, kein Zwei-Account-Geraete-E2E | 5/10 |

## Gesamturteil

- Vollstaendig runtime-belegt ohne Datenmutation: App-Start, Root-Navigation, Recovery-Ansicht, Barcode-Aufloesung und Grammskalierung, globale Suche, Coach-Antwort, Health-Diagnose.
- Teilweise: AI Scan, manuelle Mahlzeit, Check-in, Plan Builder, Supplements, Weekly Review, Locale.
- Nicht end-to-end belegt: Meal Save/Reload/Live Replan, kompletter Workout-Lifecycle, Coach Action Resolve, Fresh Account, Privacy Export/Delete, Billing/Restore.
- Nicht freigabefaehig fuer Multi-Account: Die sichere Implementierung ist automatisiert belegt, aber Logout, Retry, Reminder und Accountwechsel mit pending Native Queues sind noch nicht mit zwei dedizierten QA-Konten auf dem physischen Geraet abgenommen.

## Teil-5-Ergaenzung

- Flow 1 nutzt auf Today das gemeinsame `DailyIntelligenceViewModel`; bei Refresh-Fehler bleibt gecachte Product Truth sichtbar.
- Flow 2 besitzt jetzt einen accountgebundenen Trigger- und Persistenzvertrag und darf weder bei jedem Tabwechsel noch ohne neue Version erneut erscheinen.
- Flow 20 und 21 teilen Recommendation, Readiness, Evidence und Confidence mit Today; Recovery berechnet keine parallele Produktwahrheit.
- Prepared Activity und Plan Update werden nur aus echten Plan-/Recommendation-Ereignissen gebaut.
- Stable Production akzeptiert den nativen Timezone-Vertrag. Die finale Reparatur-APK belegt Morning Briefing, Skip/Relaunch, Today, Recovery, Evidence und Android Back ohne Client-Wrapper. Current-Day-Sync und Briefing-Repeat sind physisch nachgeprueft. Offen bleiben Notification-Einstieg, TalkBack sowie kontrollierte no-Health-/Offline-/Live-Replan-Zustaende.

## Golden-Path-Gate 2026-07-27

| Flow | Code-/Contract-Status | Physischer Status | Release-Status |
| --- | --- | --- | --- |
| Fresh Account -> Onboarding -> Today -> Relaunch | Resume, Validation und idempotenter Completion-Vertrag gruen | lokale QA-Secrets und bestaetigter Preview-Ref fehlen | BLOCKED |
| Search -> Review -> Meal Save -> Reload | gemeinsamer Confirm-Vertrag und Idempotenz gruen | Preview-Mutation ohne Ref-Gate unzulaessig | BLOCKED |
| Barcode -> Review -> Save -> Reload | Scaling-/Debounce-Vertraege vorhanden | Preview-Mutation ohne Ref-Gate unzulaessig | BLOCKED |
| Food Scan -> Review -> Save -> Reload | Quota-, Failure- und Confirm-Vertraege vorhanden | QA-Bild, lokale QA-Secrets und Ref-Gate fehlen | BLOCKED |
| Meal Save -> Today -> History -> Day Rollover | Source Contract und Live-Replan-Idempotenz gruen | Save und kontrollierter Day Rollover offen | BLOCKED |
| Workout Start -> Draft -> Kill -> Restore -> Finish | stabile IDs, Write Ordering, Replay, terminales Finish und Offline Completion gruen | Preview nicht bestaetigt; Migration-Historie divergent; lokale QA-Secrets fehlen | BLOCKED |
| Coach Proposal -> Diff -> Confirm -> Apply -> Reload | canonical Stale-/Replay-Vertrag gruen | keine produktive mutierende Action | BLOCKED |
| Account A -> Offline -> Account B -> Replay | Queue-/Cache-/Retry-Isolation gruen | QA A/B koennen ohne lokale Secret-Quelle und Ref-Gate nicht sicher verwendet werden | BLOCKED |
| Logout Cleanup | Orchestrator und Fehlerfortsetzung gruen | Zwei-Account-Geraete-E2E offen | BLOCKED |
| Privacy Export | Scope, Vollstaendigkeit und Redaction gruen | lokale QA-Secrets und bestaetigter Preview-Ref fehlen | BLOCKED |
| Privacy Delete | Auth, Reauth und Vertrags-Cleanup gruen | Delete-Account kann ohne lokale Secret-Quelle nicht sicher verifiziert werden | BLOCKED |
| Google Play | lokale Billing Contracts | kein Internal-Track | BLOCKED |

Nicht-destruktiv auf dem aktuellen APK bestanden:

- Today, Nutrition, Training, Recovery und Coach 5/5.
- Account und Membership.
- Free-, Pro- und Ultra-Preview bei unveraendertem serverseitigem Current.
- Background/Foreground.
- Android Back stellt den aufrufenden Root-Tab wieder her.
- Zehn cached-first Kaltstarts.
- Runtime-Log ohne Crash, ANR oder JavaScript-Laufzeitfehler.

Aktuelles APK: 54.620.613 Bytes, SHA-256
`24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C`.

Vollstaendiger Nachweis:
[GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md).

## Controlled Preview QA Flow Gate - 2026-07-27

| Flowgruppe | Ergebnis |
| --- | --- |
| Preflight, Backup, Secret Scan | PASS |
| Preview-Ref-Verifikation | BLOCKED - erwarteter Ref fehlt |
| QA A/B/Delete Login | BLOCKED - lokale Secret-Quelle fehlt |
| Preview-Migration | BLOCKED - Ref unbestaetigt und History divergent |
| Fresh/Nutrition/Workout/Offline/Privacy | BLOCKED - keine Remote-Mutation erlaubt |
| Coach Apply | BLOCKED - keine produktive mutierende reversible Action |
| Tests und Builds | PASS WITH WARNINGS |
| APK-Installation und Hash | PASS |

## Mutating Preview Flow Matrix - Final 2026-07-27

| Flow | Finaler Status | Aktuelle Evidenz |
| --- | --- | --- |
| Fresh -> Legal -> Onboarding -> Today -> Relaunch | PASS WITH WARNINGS | initial leerer QA-Zustand und Rerun-Guard; kein erneuter destruktiver Reset |
| Search -> Review -> Meal Save -> Replay -> Reload | PASS WITH WARNINGS | 100 -> 180 g; genau ein Datensatz pro Idempotency Key |
| Barcode -> Review -> Scale -> Save -> Reload | PASS WITH WARNINGS | synthetischer OFF-Code; Kamera/Torch/Back physisch |
| Food Scan -> Review -> Save -> Reload | BLOCKED | Preview-Provider HTTP 503; kein Meal gespeichert |
| Meal -> Today -> History -> Day Rollover | BLOCKED | Save/Today/History belegt; sicherer Day-Rollover fehlt |
| Workout -> Pause -> Kill -> Restore -> Finish | PASS WITH WARNINGS | physisch auf SM-S931B; terminales Finish und History |
| Offline Cached Start -> Retry -> Reconnect | PASS | gecachte Product Truth und Session erhalten |
| Offline Mutation -> Kill -> A/B -> Replay | BLOCKED | automatisierter Queue-Vertrag; physischer Mutationslauf fehlt |
| Logout A -> Login B -> eigene Daten | PASS WITH WARNINGS | Account-/Nutrition-/Workout-Isolation sichtbar |
| Privacy Export A/B | PASS | Scope V2, keine Tokens/Fremddaten |
| Privacy Delete | NOT RUN | gemaess Auftrag verboten |
| Coach Proposal -> Apply -> Reload | BLOCKED | keine produktive mutierende Action im aktuellen Scope |
| Root Navigation | PASS | finales APK 50/50 kohaerent |

Finales APK: 55.957.459 Bytes; SHA-256
`561273DEE4C4EB9B79B043D28038BDF578C270E84D070A08968DD1E198AFAED7`.
