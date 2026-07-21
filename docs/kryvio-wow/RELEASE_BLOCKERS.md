# Kryvio - Release Blockers

Stand: 2026-07-21

## Release-Entscheidung

| Ziel | Urteil | Grund |
| --- | --- | --- |
| Owner, ein Account, kontrolliert | **Conditional Go** | Code- und Automations-Gates fuer Account-Isolation, Secure Storage und Logout sind gruen; destruktive und Multi-Account-Szenarien bleiben ausgeschlossen |
| Fuenf externe Closed-Beta-Tester | **No-Go** | Die implementierte Account-Isolation, Secure-Storage- und Logout-Bereinigung wurde noch nicht mit zwei realen QA-Konten und relevanten Offline-/Notification-Zustaenden auf einem physischen Geraet validiert |
| Public Beta | **No-Go** | Privacy/Delete, Accessibility, Legal und Kern-E2E offen |
| Paid Launch | **No-Go** | Billing/Restore/Store/Legal/Release-Signatur nicht freigegeben |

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
| P0-06 | Privacy Export war fachlich unvollstaendig | **Code geschlossen:** Schema V2 umfasst Baselines, Recommendations, Plan Adjustments, Weekly Reviews, Legal Acceptances und weitere nutzerbezogene Tabellen; Secrets werden redigiert. Remote-Migration und Account-Isolation sind noch nicht abgenommen. | additive Migration in Preview, Vollstaendigkeitsvertrag und Zwei-Account-Test fuer alle Nutzerdaten |
| P0-07 | Production Legal zeigt Platzhalter | **Code geschlossen:** gemeinsame versionierte DE/EN/TR-Texte, oeffentliche/offline Routen und Public/Paid-Release-Gate existieren. Reale Betreiberangaben und fachliche Freigabe fehlen weiterhin. | finale Betreiberangaben, Rechtsgrundlagen, Retention, Processor-Vertraege, fachliche Pruefung, Migration und Production-Smoke |
| P0-08 | Subscription-Freischaltung nicht durch reale Stores belegt | Billing Bridge/APIs kompilieren; kein Internal-Track-Nachweis | serververifizierter Kauf/Restore/Pending/Grace/Cancel/Account-Konflikt |
| P0-09 | **Geschlossen:** Stable Production erlaubt `X-Kryvio-Timezone` fuer die freigegebenen Native Origins | Shadow `dpl_7xCRCREDrc83hKbV6xgmsWvjuH4d` wurde als `dpl_BZazqJX6DqJUivaVF86HeBU87gXL` promoviert; Native Preflight und authentifizierter Samsung-Bootstrap ohne Wrapper bestanden | Erfuellt; Rollback bleibt `dpl_6U7f381BK27LmAvLhKmjLrPf3Xhp` |

## P1 - Kernqualitaet und Produktvertrauen

1. **Fresh Account Golden Path:** Register/Login, Invite, Legal, Onboarding, Starterplan und erste Decision auf Web und Android speichern und neu laden.
2. **AI Food Scan Happy Path:** echtes Essen, Bildqualitaet, Komponenten, maximal eine Rueckfrage, Grammkorrektur, Makros/Mikros, Save, Reload und Live Replan.
3. **Barcode Happy Path:** reale Kameraerkennung bis vollstaendige Review und persistierte Mahlzeit; keine doppelte Produktoeffnung.
4. **Meal Mutation:** manuell/Search/Scan teilen exakt denselben serverseitigen Review-/Confirm-Vertrag.
5. **Workout Golden Path:** Plan CRUD, Start, Satz, Timer, Pause, Prozess/App-Neustart, Restore, Finish, History und genau eine aktive Session.
6. **Coach Action:** Proposal-Diff, sichtbare Bestaetigung, serverseitiges Apply, Result, Reload und Undo wo moeglich.
7. **Confidence-Vertrag:** `HIGH` darf nicht neben `data confidence medium` stehen; Recommendation, Evidence und Datenversion muessen identisch sein.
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
21. **Readiness-Meter-Geraeteabnahme:** Gemeinsamer Meter, No-Midpoint-Vertrag, Zustandsmatrix, Builds und Debug-APK sind abgeschlossen. Die neue APK wurde nicht installiert und besitzt keine physischen After-Screenshots, weil das Samsung derzeit nicht verbunden ist.
22. **Legal-/Privacy-Runtime-Abnahme:** Gemeinsame Legal-Copy, Release-Gate, Acceptance-Audit, Analytics-Minimierung, Export und Delete sind lokal implementiert. Offen bleiben Preview-Migration, Zwei-Account-/Reauth-E2E, offline mobile Legalansicht, finale Betreiberangaben, fachliche Legal-Pruefung und Google-Play-Formulare.

## P2 - Produkt- und Wartungsqualitaet

1. Account/Settings und Supplemente von uebergrossen Heroes und gleichwertigen Cards befreien.
2. Root-/Sekundaernavigation nicht gleichzeitig zeigen; doppelte Einstiege auf denselben View-Model-Vertrag fuehren.
3. `mobile/src/App.tsx` und `FitCoreProvider.tsx` weiter in Controller/Repository/View-Model zerlegen; Teil 3 hat Product Truth zentralisiert, aber die Dateien bleiben zu gross.
4. Web/Native verwenden aktuell gemeinsame Typen, aber nicht durchgehend dieselben Screens/View-Models.
5. Nutrition Search: USDA-Zeilen nicht mit visuell irrefuehrendem `AI`-Badge versehen; Kategorie-Visuals statt identischer Banana-Portraits.
6. Trainingshistorie: 0-Minuten-Sessions erklaeren, reparieren oder als unvollstaendig markieren.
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
5. Die Readiness-Visualisierung ist auf dem gemeinsamen Product-Truth-Vertrag implementiert und automatisiert gruen. Installation und physische Visual-/Accessibility-Matrix bleiben bis zur erneuten Samsung-Verbindung offen.
6. Der Legal-, Privacy-, Support- und App-Protection-Pass ist lokal implementiert und automatisiert gruen. Als Naechstes folgen kontrollierte Preview-Migration, Zwei-Account-/Delete-E2E und fachliche Freigabe; keine Production-Promotion erfolgt ohne gesondertes Release-Gate.

## Teil-5-Auslieferungsgrenze

- Stable Production akzeptiert `X-Kryvio-Timezone` fuer `capacitor://localhost` und `https://localhost`; es gibt keinen Client-Wrapper.
- Die getestete Promotion und das Rollback-Ziel sind dokumentiert.
- Der finale lokalisierte Reparaturbuild ist installiert: 55.424.660 Bytes, SHA-256 `3645B301084206AD545EE4015EC735528F3EFEEDF77EC597BAD0CBB1BF0CC85C`.
- Es besteht kein USB-/ADB- oder Server-CORS-Blocker fuer die belegte Teil-5-Kernabnahme.
- Fuer die neu gebaute Readiness-APK besteht aktuell ein externer USB-/Geraeteverfuegbarkeitsblocker; dies aendert nicht die historische Teil-5-Kernabnahme.
- Auch die Legal-/Protection-APK mit SHA-256 `780428BE8F6E9AD1E27EA303AC98150DFEFE0016A8198C2C9796C03681A980D9` ist wegen des getrennten Samsung nicht installiert oder physisch abgenommen.
