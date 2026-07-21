# Kryvio - Release Scorecard

Stand: 2026-07-21

## Gates

| Bereich | Code | Automatisiert | Physisch/E2E | Urteil |
| --- | --- | --- | --- | --- |
| Web Build | gruen | gruen | Production-Smoke vorhanden | Go |
| Mobile Build | gruen | gruen | Finale Reparatur-APK installiert; Briefing/Today/Recovery/Evidence/Back ohne Wrapper belegt | Conditional Go fuer Owner-QA |
| Product Truth / Bootstrap V8 | gruen | 7 neue Teil-3-Tests plus volle Regression | Samsung-Launch zeigt V8-Today-Struktur | Go fuer weitere QA |
| Native API Deployment | gruen | Shadow- und Stable-Preflight gruen | Authentifizierter Stable-Bootstrap auf Samsung ohne Wrapper | Go fuer Teil-5-QA |
| Account Queue Isolation | gruen | 18 neue P0-Tests | Zwei-Account-Geraetetest offen | No-Go fuer externe Beta |
| Health-/Weight-Retry | gruen | Storage-/Restart-Tests gruen | Offline-/Logout-E2E offen | No-Go fuer externe Beta |
| Logout Cleanup | gruen | Orchestrator-Tests gruen | Reminder/Account-Delete offen | No-Go fuer externe Beta |
| Nutrition/Scan | vorhanden | Domain-/API-Tests gruen | Save/Reload-Golden-Path offen | Conditional |
| Training | vorhanden | Domain-/API-Tests gruen | Restore/Finish-Golden-Path offen | Conditional |
| Coach | vorhanden | Schema/Safety/Quota-Tests gruen | Action Apply/Reload offen | Conditional |
| Billing | Testvertraege | lokale Tests | Store-Internal-Track offen | No-Go fuer Paid Launch |
| Legal | Beta-Gate vorhanden | Route/Build gruen | Betreiber- und Fachfreigabe offen | No-Go fuer Public Launch |
| Locale | gruen im Vertrag | Core/Web/Android-Prioritaet und EN-Fallback getestet | EN-Default sichtbar; DE/TR Reload/Logout/OAuth offen | Conditional |
| Day-Key | gruen | Vienna/UTC, DST, Mitternacht und Timezone-Change getestet | physischer Mitternachtswechsel offen | Conditional |
| Live Replan | gruen im Vertrag | fuenf Ereignisse, Invalidation und Idempotenz getestet | persistierende Golden Paths offen | Conditional |
| Teil-5 Decision Experience | gruen | 83 Testdateien / 360 Tests; gemeinsame Recommendation/Readiness/Evidence/Confidence plus Repeat-/Current-Day-/Source-Copy-Regressionen | Briefing, Today, Recovery, Evidence und Back physisch; kontrollierte Offline-/Accessibility-Restmatrix offen | Conditional |
| Readiness Meter | gruen | 84 Testdateien / 372 Tests; kein Midpoint, reale Score-/Trendquellen, Missing-/stale-/Confidence-/Locale-Zustaende | Neue APK gebaut, aber wegen getrennter USB-Verbindung nicht installiert oder visuell aufgenommen | Conditional |

## Aktuelles Release-Urteil

- Owner-Single-Account: lokal testbar; neue APK ist installiert und startet.
- Externe Multi-Account Closed Beta: No-Go bis physische P0-Abnahme.
- Public Beta: No-Go.
- Paid Launch: No-Go.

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
| Release Readiness | 7/10 | alle lokalen Gates und APK-Build gruen; Installation und Samsung-Zustandsmatrix offen |
