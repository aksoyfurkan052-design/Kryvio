# Produktinventar

Statuslegende:

- **Runtime-verifiziert:** im aktuellen Audit auf dem echten Samsung oder gegen Production beobachtet.
- **Implementiert:** Code, API und Tests existieren, aber kein vollstaendiger Real-Input-E2E in diesem Audit.
- **Teilweise:** Kern ist vorhanden, ein Produkt- oder Nachweisbestandteil fehlt.
- **Extern blockiert:** App-Code vorhanden, Freigabe haengt von Store, Legal, Medien oder externer Konfiguration ab.

## Produktfaehigkeiten

| Bereich | Faehigkeit | Daten/Persistenz | Tier | Status | Wahrheit / offener Punkt |
| --- | --- | --- | --- | --- | --- |
| Entry | Email/Passwort, Google, PKCE | Supabase Auth | Alle | Implementiert | Frischer kompletter Signup-E2E in Teil 1 nicht erneut ausgefuehrt |
| Entry | TOTP MFA/AAL2 | Supabase Auth | Owner | Runtime-verifiziert | Bestehender Owner bootstrapped erfolgreich |
| Entry | Recovery und Passwortwechsel | Supabase Auth | Alle | Implementiert | Route und Tests vorhanden; Live-Mailflow nicht erneut geprueft |
| Entry | Invite-only Beta Gate | `beta_invites` + API | Beta | Implementiert | Eingeladen/nicht eingeladen nicht mit zwei neuen Konten geprueft |
| Legal | Versionierte Legal-Annahme | `legal_acceptances` + API | Alle | Implementiert | Produktionstexte benoetigen finale fachliche Freigabe |
| Onboarding | 18+-Gate und 7-Phasen-Kalibrierung | `onboarding_calibrations`, Profil, Settings | Alle | Implementiert | Fresh-account Persistenz-E2E ist Release-Nachweis offen |
| Today | One Daily Decision | `daily_decisions`, Recommendations | Ultra | Runtime-verifiziert | Eine klare Aktion sichtbar; Evidence passt nicht immer zur Aktion |
| Today | Live Replan / Ultra Activity | `recommendations`, Intelligence API | Ultra | Runtime-verifiziert | Eventhistorie wiederholt semantisch gleiche Empfehlung |
| Recovery | Readiness-Bereich und Confidence | `recovery_daily_states` | Ultra | Runtime-verifiziert | Deterministisch; HRV fehlt ehrlich, Active Energy veraltet |
| Recovery | 28-Tage-Baselines | `personal_baselines` | Ultra | Implementiert | Personalisierung erst ab 7 validen Tagen; HRV methodenspezifisch |
| Recovery | 30-Sekunden-Check-in | `daily_checkins` | Pro+ | Implementiert | Einstieg geprueft, neuer Submit in Teil 1 nicht ausgefuehrt |
| Recovery | Body Map und Safety Gate | Check-in Payload + Safety-Regeln | Pro+ | Implementiert | Unit-Tests vorhanden; Accessibility/Screenreader real offen |
| Health | Health Connect Permission/Read | Native Plugin | Pro+ | Runtime-verifiziert | Schlaf, RHR, HR und Schritte real gelesen |
| Health | HRV, aktive Energie, Workouts | Native Plugin | Pro+ | Teilweise | API funktioniert, aber aktuelles Testkonto lieferte keine 24-h-Daten |
| Health | Daily Summary Sync | `health_daily_summaries` + API | Pro+ | Runtime-verifiziert | Reale Summaries vorhanden; Status-Semantik ist missverstaendlich |
| Nutrition | Tageskalorien und Makros | `meals`, Bootstrap | Alle/Pro | Runtime-verifiziert | Persistierte Daten und Restwerte sichtbar |
| Nutrition | Mikronaehrstoffe | Referenzprofil, Meal-Quellen | Pro | Runtime-verifiziert | 7/8 Abdeckung sichtbar; fehlende Daten werden markiert |
| Nutrition | Internationale Suche | lokale Staples, USDA, OFF | Pro | Runtime-verifiziert | `banana` lieferte lokale und USDA-Ergebnisse; Offlinefehler wird noch faelschlich als No-Match gezeigt |
| Nutrition | Meal Timeline / Bearbeiten / Loeschen | Meal APIs | Pro | Runtime-verifiziert/Implementiert | Timeline sichtbar; Mutation wurde zum Schutz der Nutzerdaten nicht ausgefuehrt |
| Scan | Native Barcode-Kamera | ML Kit, Barcode API | Pro/Credits | Runtime-verifiziert | Kamera, Debounce-UI, Torch und EAN-Fallback oeffnen |
| Scan | Barcode Produktauflösung | OFF/USDA/Referenz-API | Pro/Credits | Runtime-verifiziert | Nutella via EAN aufgeloest und 100/200-g-Skalierung belegt; Meal-Persistenz offen |
| Scan | AI Food Foto | Camera/Gallery, AI Gateway | Pro/Quota | Teilweise | Non-food-Bild wurde kontrolliert abgelehnt; echtes Essen bis Review/Save bleibt offen |
| Scan | Komponenten, verstecktes Oel, Confidence | Food Vision/Reconcile | Pro/Quota | Implementiert | Zod, deterministische Makros und Tests vorhanden; Realbild-Nachweis offen |
| Scan | Gramm-Skalierung und Mikros | `scaleNutrients` / Food Review | Pro | Implementiert | Unit-Tests vorhanden; reale Scan-Korrektur nicht erneut durchlaufen |
| Cookbook | 30 kuratierte Rezepte | Recipe-Tabellen/Assets | Pro | Implementiert | UI/Assets vorhanden; vollstaendiger visueller Katalog nicht in Teil 1 geprueft |
| Cookbook | Favoriten und eigene Rezepte | Recipe APIs | Pro | Implementiert | Persistenzpfade vorhanden; E2E offen |
| Cookbook | AI-Rezept | AI Gateway | Ultra | Implementiert | Quota/API vorhanden; Live-E2E offen |
| Training | Today/Plans/History | Templates und Workouts | Alle/Pro | Runtime-verifiziert | Starterplan sichtbar; Start bewusst nicht ausgeloest |
| Training | Template CRUD | Workout APIs | Pro | Implementiert | API/Tests vorhanden; kompletter Mobile CRUD E2E offen |
| Training | Expliziter Start und Session Restore | Workout Session API/local state | Pro | Implementiert | Kein Autostart; Real-Restart einer aktiven Session offen |
| Training | Sets, Gewicht, Reps, RPE, Timer | Workout Session | Pro | Implementiert | Screen/Tests vorhanden; physischer Abschluss-E2E offen |
| Training | Cardio und Mobility | Workout Session/Plan | Pro/Ultra | Implementiert | Adaptive Mobility Ultra; reale Session offen |
| Training | Echte Technikclips | Storage/ExerciseMedia | Pro/Ultra | Extern blockiert | Rohmaterial und Nutzungsfreigabe fehlen |
| Coach | Datenbasierte Startansicht | Bootstrap/Recommendations | Ultra | Runtime-verifiziert | Status und Next Step sichtbar |
| Coach | Textantwort mit Evidence/Actions | AI Gateway + serverseitiger Kontext | Ultra/Quota | Runtime-verifiziert | reale Antwort nach rund 19 s; `HIGH` widerspricht der genannten mittleren Datenbasis |
| Coach | Meal Photo Review | AI + deterministic score | Ultra/Quota | Teilweise | Non-food-Bild fiel sicher zurueck; echtes Meal bis Score/Action/Save offen |
| Coach | Bestaetigbare Aktionen | `coach_action_proposals` | Ultra | Implementiert | Kein ungefragtes Anwenden; realer Resolve-E2E offen |
| Supplements | Routinen und Tagesstatus | `supplement_routines`, `supplement_logs` | Pro | Runtime-verifiziert | Daten sichtbar; `28.001 g` zeigt Formatierungsproblem |
| Supplements | Lokale Erinnerungen | Capacitor Notifications | Pro | Implementiert | Permission/Zeitzonen-E2E nicht erneut ausgefuehrt |
| Reports | 7/30/90 Analytics | aggregierte bestehende Tabellen | Pro/Ultra | Runtime-verifiziert | Recovery zeigt Analytics; mehrere Reihen sind wegen Datenmangel partial |
| Reports | Weekly Review | `weekly_reviews` | Ultra | Implementiert | Ein Live-Record vorhanden; narrative Qualitaet nicht voll geprueft |
| Account | Sprache EN/DE/TR | Profil + localStorage/Preferences | Alle | Runtime-verifiziert | Englisch aktiv; alte Systeminhalte bleiben teils deutsch |
| Account | Export/Loeschen | Privacy APIs | Alle | Implementiert | Nicht ausgefuehrt, da destruktiv/sensitiv |
| Account | Feedback mit optionalem Bild | `beta_feedback`, privater Bucket | Beta | Implementiert | Screen vorhanden; kein Testfeedback gesendet |
| Community | Freunde und Challenges | `friends`, `challenges` | Beta | Teilweise | Screen laedt; Challenge-Systemtexte sind fest deutsch und wirken prototypisch |
| Billing | Stripe Test Checkout/Portal/Webhook | Stripe + `subscriptions` | Web | Implementiert | Production-Kauf bewusst gesperrt |
| Billing | Play Catalog/Purchase/Restore/RTDN | Native Plugin + Vercel API | Android | Extern blockiert | Code kompiliert; Internal Testing und echte Store-Produkte nicht nachgewiesen |
| Entitlements | Zentrale Capability Matrix | `packages/core` + Bootstrap | Alle | Implementiert | Pro/Ultra-Trennung zentral; reale Store-Synchronisation offen |
| Analytics | Produkt-Events ohne Health-Werte | Vercel/PostHog | Alle | Implementiert | Key-Filter vorhanden; Event-Review bei neuen Flows weiterhin Pflicht |

## Datenwahrheit

- Es werden keine fehlenden HRV-, Active-Energy- oder Workout-Werte erfunden.
- `lib/demo.ts` enthaelt einen klar benannten Demo-Foodkatalog und statische Starter-Workoutvorlagen. Diese werden fuer Demo/Starterlogik verwendet, duerfen aber nicht als reale Nutzerhistorie erscheinen.
- Starter-Challenges und der initiale Coach-Text sind derzeit deutsch hartcodiert. Das ist Produktinhalt, kein Nutzerdatum, und muss lokalisiert werden.
- Device Sync zeigt reale Records, aber die Bezeichnung `10/10 Shared Signals` uebersetzt Permission-Abdeckung faelschlich in vermeintliche Datenabdeckung.

## API-Inventar

56 Route Handler decken folgende Gruppen ab:

- AI und Coach: Coach, Food Scan, Meal Review, Feedback, Action Resolve
- App und Intelligence: Bootstrap, Analytics, Refresh, Recovery, Energy, Weekly Reports
- Nutrition: Search, Reference, Reconcile, Scan Confirmation, Meals, Recipes, Barcode
- Training: Templates und Sessions
- Health/Privacy: Summaries, Health-/Wearable-Consent, Export und Account-Loeschung
- Account/Beta/Legal: Invite Access, Feedback, Legal Acceptance, Onboarding
- Supplements: Routinen und Logs
- Billing: Catalog, Stripe Checkout/Portal/Webhook, Google Verify/Restore/RTDN
- Operations: owner-only Capabilities und production-disabled Env Check
