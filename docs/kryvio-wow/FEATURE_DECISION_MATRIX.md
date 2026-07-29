# Kryvio - Feature Decision Matrix

Stand: 2026-07-19

## Bewertungsrahmen

Alle Werte reichen von 0 bis 5. Positive Dimensionen: Nutzerwert (`NW`), Nutzungshauefigkeit (`NH`), Differenzierung (`KD`), Daily Loop (`DL`), Subscription (`SV`) und technische Reife (`TR`). Kosten/Risiken: Komplexitaet (`KX`), Wartung (`WK`), Betriebskosten (`BK`), Datenschutz (`DR`), Safety (`SR`) und UI-Clutter (`UC`). Hohe Risikowerte sind schlechter.

Analytics-Evidence bedeutet nur vorhandene datensparsame Events oder Codepfade. Es wurden keine Gesundheitswerte zur Nutzungsanalyse verwendet und keine Produktwirkung aus fehlenden Produktionsdaten erfunden.

## Feature-Inventar und Produktentscheidung

| ID | Feature / Screen | Status und geloestes Problem | Tier-Wert Free / Pro / Ultra | Daten, Betrieb und Risiken | Tests / Analytics | Schicht, Sichtbarkeit, naechste Entscheidung |
| --- | --- | --- | --- | --- | --- | --- |
| F01 | Auth, PKCE, MFA / Entry | Implementiert; sicherer personalisierter Zugang | Einstieg / Einstieg / Owner-AAL2 | Supabase Auth; hohe Security-, geringe Betriebskosten | Auth Unit; Flow Events ohne Email | **Core**, sichtbar; Fresh-account/OAuth-E2E schliessen |
| F02 | Legal Gate + Consent / Entry | Implementiert; Einwilligung und 18+-Grenze | Pflicht / Pflicht / Pflicht | Legal Acceptance; rechtliche Fachpruefung extern | Legal/Onboarding Tests | **Core**, verpflichtend; finale Texte/Betreiberangaben |
| F03 | Kalibrierung + Starterplan / Onboarding | Teilweise E2E; verhindert leeren Erststart | Basis / voller Plan / intelligente Startentscheidung | Profil, Settings, Templates; sensible Koerperdaten | Validation/API Tests | **Core**, sichtbar; Fresh-account Persistenz belegen |
| F04 | Today Decision / Today | Runtime; reduziert taegliche Entscheidungsarbeit | begrenzte Aktion / Tracking-Aktion / gerankte adaptive Aktion | Recovery, Meals, Workouts, Recommendations | Recommendation Tests; action event | **Core**, Hero; Evidence-Kohaerenz reparieren |
| F05 | Morning Briefing / Today | Implementiert; komprimiert den Tagesstatus | Preview / statischer Status / adaptive Briefing-Story | Settings, Notifications, Decision | Notification Tests; kein Live-Deep-Link | **Supporting/Ultra**, kompakt; Runtime-E2E |
| F06 | Recovery Range / Recovery | Runtime; Belastbarkeit ohne Fake-Praezision | No-data Hinweis / Basistrends / Range+Evidence | Health, Check-in, Workouts; Health Privacy | umfangreiche Core Tests | **Core/Ultra**, prominent; Signalstatus klaeren |
| F07 | Personal Baselines / Recovery | Implementiert; persoenliche statt allgemeine Referenz | - / Basisverlauf / 28-Tage robust | Health/Recovery; geringe Ops | Baseline Unit Tests | **Expert/Ultra**, progressiv; Datenmindestmenge zeigen |
| F08 | Body Check-in + Body Map / Recovery | Teilweise runtime; subjektive Signale strukturiert erfassen | Einstieg / voll / adaptive Evidence | Check-ins; Safety- und Privacy-Risiko | State/Safety Tests; start/complete events | **Core/Pro**, sichtbar; TalkBack und Submit-E2E |
| F09 | Health Connect Read / Devices | Runtime; Schlaf/Aktivitaet automatisch erfassen | - / Sync / adaptive Interpretation | Health Plugin, Summaries; hohes Privacy-Risiko | Health Unit; reale Records | **Core/Pro**, kontextuell; Queue isolieren, Permissions E2E |
| F10 | Sync-Diagnose / Devices | Runtime; fehlende Daten reparierbar machen | Basis / Signalstatus / Intelligence Evidence | Device Connections/Freshness | API/adapter tests | **Supporting**, Account; Permission vs Datenabdeckung trennen |
| F11 | Nutrition Tracking / Nutrition | Runtime; Kalorien/Makros und Restwerte | begrenzt / voll / adaptive Interpretation | Meals, Nutrient Profiles | Nutrition Unit/API; log events | **Core/Pro**, Root; Timeline/Offline vervollstaendigen |
| F12 | Internationale Food Search / Nutrition | Runtime; Produkte weltweit finden | klein / voll / voll | Local+USDA+OFF; Providerkosten niedrig | Ranking/Provider Tests | **Core/Pro**, Quick Capture; Offline- und Visual-Semantik |
| F13 | Barcode Scan / Nutrition | Teilweise E2E; schnelle Markenprodukterfassung | - / voll / voll | ML Kit+OFF; Kamera/Privacy moderat | Mapping Tests, Runtime Resolve | **Core/Pro**, Quick Add; Kamera->Save E2E |
| F14 | AI Food Scan / Nutrition | Teilweise; sichtbare Bestandteile erfassen | 3 pro lokalem Tag / 60 pro Monat (Entscheidung offen) / Fair-Use-unbegrenzt | AI Gateway; hohe Ops/Privacy, Foto temporaer | Schema/Fallback/Quota Tests; Non-food Runtime | **Supporting/Pro**, prominent aber nicht Ultra-Hero; echtes Food E2E und Legal Review |
| F15 | Food Review + Grammskalierung / Nutrition | Runtime/Tests; Nutzer kontrolliert Naehrwerte | Basis / voll / voll | signierte Referenz, deterministic math | Scale/Reconcile Tests; 100->200g Runtime | **Core**, obligatorisch; Save/Reload/Live Replan belegen |
| F16 | Meal Coach Feedback / Nutrition | Implementiert; Restprotein und eine Verbesserung | lokal / Regeltext / datenkontextuelle Erklaerung | Review, Goals; moderate AI-Kosten optional | Score/Allergy Tests | **Supporting**, Success Sheet; echten Meal-E2E pruefen |
| F17 | Cookbook / Nutrition | Implementiert; wiederverwendbare Mahlzeiten | Preview / 30 Rezepte+Favoriten / AI-Rezept | Recipes/Assets; Contentwartung | Recipe API/Entitlement Tests | **Supporting/Pro**, Tab; Asset-/Lock-Audit |
| F18 | Workout Templates / Training | Teilweise runtime; Plaene wiederverwenden | Starter / CRUD / adaptive Vorschlaege | Templates API | CRUD/Validation Tests | **Core/Pro**, Root; Persistenz-E2E |
| F19 | Live Strength Session / Training | Implementiert, nicht runtime-belegt; Set-Tracking | - / voll / adaptive Hinweise | Workouts, local restore; Datenverlust-Risiko | Session Unit/API | **Core/Pro**, prominent; Start/Restart/Finish Gate |
| F20 | Cardio + Mobility / Training | Implementiert; nicht nur Krafttraining | Basis / Sessions / adaptive Mobility | Workouts, Health Metrics | Domain Tests | **Supporting/Pro/Ultra**, Training; Real-Session pruefen |
| F21 | Training Progression / Training | Teilweise; vorherige Leistung und PRs | - / Basis / adaptive Erklaerung | Workout History | Unit/API Tests | **Core/Pro**, Detail; echte Historie/0-Minuten bereinigen |
| F22 | Technikclips / Live Workout | Architektur vorhanden; Uebungsausfuehrung erklaeren | - / Clips / Kontext | Storage/Media; Rechte + Bandbreite | keine reale Medienabnahme | **Experimental/Hide**, bis Material freigegeben |
| F23 | Coach Home + Text / Coach | Runtime; Daten in Handlung uebersetzen | Test / begrenzt / datenbewusst | AI Gateway, serverseitiger Kontext | AI Schema/Fallback; reale Antwort | **Core/Ultra**, Root; Confidence-Konsistenz/Latency |
| F24 | Coach Meal Photo / Coach | Teilweise; Mahlzeit im Tageskontext bewerten | - / - / voll | Food Vision/Review; AI/Privacy | Safe Reject Runtime, Unit | **Expert/Ultra**, sekundaer; echtes Meal-Review E2E |
| F25 | Coach Action Proposals / Coach | Implementiert; Chat wird zu bestaetigter Aktion | - / Vorschau / apply after confirm | Proposals, server writes; Sicherheitsrelevant | Action API Tests | **Core/Ultra**, nach Antwort; Resolve/Reload/Undo E2E |
| F26 | Weekly Review / Reports | Implementiert; Woche als Story statt Karten | Basiszahlen / Standardreport / Intelligence Story | bestehende Tabellen, no new analytics table | Report Tests, Record vorhanden | **Core/Ultra**, 1x/Woche; Datenmangel-Copy pruefen |
| F27 | 7/30/90 Trends / Recovery | Runtime teilweise; Verlauf verstehen | - / Standard / erweitert | Analytics API; moderate Querykosten | Analytics Unit/API | **Supporting/Pro**, progressive disclosure; Charts/A11y |
| F28 | Weight Tracking / Quick Add/Profile | Implementiert; Zielverlauf beobachten | Basis / Trend / Interpretation | Profile/Health; sensible Daten | Validation/API Tests | **Core/Pro**, Quick Add; P0 Retry Storage fixen |
| F29 | Supplements + Reminders / Account | Teilweise runtime; Routine nicht vergessen | - / voll / adaptive Tageshinweise begrenzt | Routines/Logs/Local Notifications | API Tests; UI runtime | **Supporting/Pro**, Account/Today compact; Format/Timezone E2E |
| F30 | Quick Add / Global | Runtime; haeufige Aktionen schnell starten | voll / voll / kontextsortiert | Navigation/Entitlements | UI/domain tests teilweise | **Core**, global; doppelte Einstiege vereinheitlichen |
| F31 | Profile/Settings / Account | Runtime; Personalisierung und Kontrolle | voll / voll / voll | Profile/Settings/Consents | API/validation tests | **Core**, Account; lange Card-Struktur reduzieren |
| F32 | Privacy Export/Delete / Settings | Implementiert, unvollstaendig belegt; Nutzerrechte | Pflicht / Pflicht / Pflicht | alle Nutzer-Tabellen; hohes Legal/Privacy-Risiko | API/RLS Tests | **Core**, Settings; Export erweitern, Delete Real-E2E vor Public |
| F33 | Beta Feedback / Account | Implementiert; Closed-Beta-Lernen | Invite / Invite / Invite | private Feedback/Storage | API/RLS tests | **Supporting**, Account; echter Submit/Supportprozess |
| F34 | Community/Challenges / Account | Prototypisch; soziale Motivation | - / Beta / Beta | Friends/Challenges; Moderation/Privacy | geringe Tests, keine Usage-Evidence | **Experimental/Hide**, nicht Kern; nach Beta neu entscheiden |
| F35 | Membership + Capability Gates / Account | Runtime/Code; Tarifwert und Zugriff | aktueller Plan / Tracking / Intelligence | Bootstrap, Capability Matrix | Entitlement Tests | **Core**, Account/context paywall; Legacy-Drift entfernen |
| F36 | Stripe Web Billing | Testmodus; Web-Abo verwalten | - / Produkt / Produkt | Stripe; rechtlich/operativ hoch | Webhook/idempotency tests | **Supporting/Hide in Closed Beta**; Legal/Testmatrix abwarten |
| F37 | Google Play Billing | Code kompiliert, extern unbewiesen | - / Produkt / Produkt | Play Billing, Vercel verify, RTDN | Build/API Tests, kein Store-E2E | **Supporting/Hide**, Internal Track konfigurieren |
| F38 | Privacy-safe Product Analytics | Implementiert; Friktion messen | alle / alle / alle | PostHog/Vercel, keine Healthwerte | Payload Filter Tests | **Supporting**, unsichtbar; Eventaudit fortsetzen |
| F39 | Public Demo | Runtime HTTP; Wert ohne Account beweisen | Public / Public / Public | lokale Beispieldaten, keine Writes | route/build smoke | **Supporting**, Landing; keine Produktwahrheit vortaeuschen |

## Numerische Entscheidungsmatrix

| ID | NW | NH | KD | DL | SV | TR | KX | WK | BK | DR | SR | UC | Kategorie |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| F01 | 5 | 3 | 1 | 3 | 1 | 4 | 4 | 3 | 1 | 4 | 1 | 1 | Core |
| F02 | 5 | 1 | 1 | 1 | 1 | 4 | 3 | 4 | 0 | 5 | 3 | 1 | Core |
| F03 | 5 | 1 | 3 | 4 | 4 | 3 | 4 | 4 | 1 | 4 | 3 | 3 | Core |
| F04 | 5 | 5 | 5 | 5 | 5 | 4 | 4 | 4 | 1 | 3 | 3 | 2 | Core |
| F05 | 4 | 5 | 4 | 4 | 4 | 3 | 3 | 3 | 1 | 3 | 2 | 1 | Supporting |
| F06 | 5 | 5 | 5 | 5 | 5 | 4 | 5 | 4 | 1 | 5 | 4 | 2 | Core |
| F07 | 4 | 4 | 5 | 4 | 5 | 4 | 4 | 4 | 1 | 5 | 4 | 1 | Expert |
| F08 | 5 | 4 | 5 | 5 | 4 | 3 | 5 | 4 | 1 | 5 | 5 | 2 | Core |
| F09 | 5 | 5 | 4 | 5 | 4 | 3 | 5 | 5 | 1 | 5 | 4 | 1 | Core |
| F10 | 4 | 2 | 4 | 3 | 3 | 3 | 4 | 4 | 1 | 5 | 3 | 2 | Supporting |
| F11 | 5 | 5 | 3 | 5 | 5 | 4 | 4 | 4 | 1 | 4 | 2 | 2 | Core |
| F12 | 5 | 5 | 2 | 5 | 4 | 4 | 4 | 4 | 2 | 3 | 1 | 2 | Core |
| F13 | 5 | 4 | 2 | 4 | 4 | 4 | 4 | 4 | 1 | 3 | 1 | 1 | Core |
| F14 | 4 | 3 | 3 | 4 | 4 | 3 | 5 | 5 | 5 | 5 | 2 | 2 | Supporting |
| F15 | 5 | 5 | 3 | 5 | 4 | 4 | 4 | 4 | 1 | 4 | 2 | 2 | Core |
| F16 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 2 | 4 | 3 | 2 | Supporting |
| F17 | 3 | 2 | 2 | 3 | 3 | 4 | 4 | 5 | 2 | 2 | 2 | 3 | Supporting |
| F18 | 5 | 3 | 3 | 4 | 4 | 4 | 4 | 4 | 1 | 3 | 3 | 2 | Core |
| F19 | 5 | 4 | 3 | 5 | 5 | 3 | 5 | 5 | 1 | 4 | 4 | 2 | Core |
| F20 | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 4 | 1 | 4 | 4 | 2 | Supporting |
| F21 | 4 | 3 | 3 | 4 | 4 | 3 | 4 | 4 | 1 | 3 | 3 | 2 | Core |
| F22 | 3 | 2 | 2 | 2 | 3 | 1 | 4 | 5 | 4 | 3 | 4 | 2 | Hide |
| F23 | 5 | 4 | 5 | 5 | 5 | 3 | 5 | 5 | 5 | 5 | 5 | 2 | Core |
| F24 | 4 | 2 | 4 | 3 | 4 | 2 | 5 | 5 | 5 | 5 | 4 | 2 | Expert |
| F25 | 5 | 3 | 5 | 5 | 5 | 3 | 5 | 5 | 3 | 5 | 5 | 2 | Core |
| F26 | 4 | 1 | 5 | 3 | 5 | 3 | 4 | 4 | 2 | 5 | 4 | 2 | Core |
| F27 | 4 | 2 | 3 | 3 | 3 | 4 | 4 | 4 | 2 | 5 | 3 | 3 | Supporting |
| F28 | 5 | 3 | 2 | 4 | 3 | 3 | 3 | 3 | 1 | 5 | 3 | 1 | Core |
| F29 | 3 | 5 | 2 | 3 | 3 | 3 | 4 | 4 | 1 | 4 | 4 | 2 | Supporting |
| F30 | 5 | 5 | 2 | 5 | 2 | 4 | 2 | 2 | 0 | 1 | 1 | 2 | Core |
| F31 | 5 | 2 | 1 | 2 | 1 | 4 | 4 | 4 | 1 | 5 | 3 | 3 | Core |
| F32 | 5 | 1 | 2 | 1 | 1 | 3 | 5 | 5 | 2 | 5 | 3 | 1 | Core |
| F33 | 3 | 1 | 1 | 1 | 1 | 3 | 3 | 3 | 2 | 4 | 2 | 1 | Supporting |
| F34 | 2 | 1 | 1 | 1 | 1 | 2 | 5 | 5 | 3 | 5 | 3 | 5 | Hide |
| F35 | 5 | 2 | 3 | 3 | 5 | 3 | 5 | 5 | 2 | 3 | 2 | 2 | Core |
| F36 | 4 | 1 | 1 | 2 | 5 | 3 | 5 | 5 | 3 | 4 | 2 | 1 | Hide beta |
| F37 | 4 | 1 | 1 | 2 | 5 | 2 | 5 | 5 | 3 | 4 | 2 | 1 | Hide beta |
| F38 | 3 | 5 | 1 | 2 | 2 | 4 | 3 | 3 | 2 | 4 | 1 | 0 | Supporting |
| F39 | 3 | 1 | 3 | 1 | 2 | 4 | 2 | 3 | 1 | 1 | 1 | 1 | Supporting |

## Vorlaeufige Produktentscheidung

1. **Unbedingt schuetzen und schliessen:** Today Decision, Recovery, Nutrition Tracking, Food Review, Body Check-in, Health, Templates, Live Workout, Coach Actions, Privacy Controls.
2. **Pro vollwertig halten:** Barcode, AI Scan mit transparentem Kontingent, Cookbook, Workout-Tracking, Health Sync, Supplements und Basis-Trends.
3. **Ultra klar machen:** Priorisierung, Baselines, Evidence, adaptive Vorschlaege, Live Replan, data-aware Coach und Weekly Review.
4. **Bis Nachweis verstecken:** Community-Wachstum, Technikclips, Production Checkout und Play Kaufoberflaechen.
5. **Nicht loeschen in Teil 1:** Alle Entscheidungen sind dokumentiert; Produktcode und Daten bleiben unveraendert.
