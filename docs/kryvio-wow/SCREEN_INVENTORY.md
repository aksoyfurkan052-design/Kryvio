# Kryvio - Screen Inventory

Stand: 2026-07-19

## Bewertungslogik

- **Runtime**: auf dem physischen Samsung oder gegen Production beobachtet.
- **Code**: Route, Komponente und Vertrag inspiziert, aber nicht komplett live bedient.
- **E2E**: bis Persistenz, Reload und abhängige Aktualisierung belegt.
- **Qualitaet**: `Production-like`, `Beta-quality`, `Prototype`, `Internal/debug-like`, `Incomplete`, `Broken`, `Unreachable`, `Duplicate` oder `Deprecation candidate`.
- **A11y**: `Teilweise` bedeutet vorhandene Labels/Touchgroessen ohne vollstaendigen TalkBack- und Grossschrift-Nachweis.

Ein sichtbarer Button oder ein erfolgreicher Build gilt nicht als fertiger Screen.

## Screen-Vertraege

| ID | Screen / Route | Root | Zweck und Zielgruppe | Primaere Aktion | Sekundaere Aktionen | Daten / Businesslogik | Tier |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S01 | Landing `/` | Entry | Produktbeweis fuer ausgeloggte Interessenten | Beta-Zugang starten | Demo, Login, Legal | statischer Produktzustand, Auth-Routing | Public |
| S02 | Login/Register `/login`, `/register` | Entry | Auth fuer Tester | anmelden oder registrieren | Google, Recovery, Modus wechseln | Supabase PKCE, Turnstile, Redirect-Sanitizing | Public |
| S03 | MFA `/auth/mfa` | Entry | Owner-AAL2 absichern | TOTP verifizieren | anderes Konto, Retry | Supabase `challengeAndVerify`, Bootstrap-Deadline | Owner |
| S04 | Confirm/Recovery `/auth/confirm`, `/auth/recovery`, `/auth/update-password` | Entry | Email-Bestaetigung und Kontowiederherstellung | Token verbrauchen / Passwort setzen | resend, Email aendern, Retry | Supabase OTP/PKCE, lokalisierte Auth-Fehler | Public |
| S05 | Callback/Return `/auth/callback`, `/mobile-auth/callback`, `/mobile-return` | Entry | Browser- und Deep-Link-Rueckkehr | Session/Ziel aufloesen | Fehler wiederholen | PKCE, Nonce, Route-Allowlist | Public |
| S06 | Legal Gate + Onboarding `/onboarding` | Entry | Einwilligung und persoenliche Kalibrierung ab 18 | Kalibrierung abschliessen | zurueck, Draft fortsetzen | Legal Acceptance, servervalidierte Ziele, Starterplan | Invite |
| S07 | Today `/dashboard` | Heute | aktuellen Zustand und eine Hauptentscheidung verstehen | Empfehlung oeffnen | Why Today, Quick Add, Abend-Review | Bootstrap, Recovery, Recommendation Ranking | Ultra-Intelligence |
| S08 | Nutrition `/nutrition` | Ernaehrung | Tagesziel, Restwerte und Mahlzeiten steuern | Mahlzeit erfassen | Suche, Scan, Barcode, Cookbook | Meals, NutritionToday, deterministische Summen | Pro |
| S09 | Cookbook `Nutrition > Cookbook` | Ernaehrung | kuratierte Rezepte und Recovery Fuel | Rezept oeffnen | Favorit, eigenes Rezept | Recipes, Translations, Entitlements | Pro/Ultra |
| S10 | Food Search Sheet | Ernaehrung | internationale Lebensmittel finden | Ergebnis pruefen | Query aendern, Quelle ansehen | Kryvio Staples, USDA, Open Food Facts, Ranking | Pro |
| S11 | AI Food Capture | Ernaehrung | Foto aufnehmen/waehlen | Bild analysieren | Torch, Galerie, abbrechen | Capacitor Camera, Bildvalidierung, AI Gateway | Pro + Quota |
| S12 | Food Review Sheet | Ernaehrung | Bestandteile, Gramm und Naehrwerte bestaetigen | Mahlzeit speichern | Zutaten editieren, Retake, manuell | signierte Referenzen, `scaleNutrients`, Reconcile | Pro |
| S13 | Barcode Capture/Result `/barcode` | Ernaehrung | EAN/UPC erkennen und Produkt pruefen | Produkt uebernehmen | Torch, manueller EAN, Gramm aendern | ML Kit, Barcode API, OFF/USDA | Pro |
| S14 | Meal Detail/Edit | Ernaehrung | gespeicherte Mahlzeit korrigieren | Aenderungen speichern | Favorit, kopieren, loeschen | Meals API, Re-Score, Decision Refresh | Pro |
| S15 | Training Home `/workouts` | Training | heutige Einheit, Plaene und Verlauf | Training starten | Plan/Verlauf wechseln | Templates, Workouts, Recovery Snapshot | Pro |
| S16 | Plan Builder | Training | strukturierten Plan erstellen/bearbeiten | Plan speichern | Uebung hinzufuegen, duplizieren, loeschen | Workout Template API, Validation | Pro |
| S17 | Live Workout | Training | Sets/Cardio/Mobility protokollieren | Satz oder Session abschliessen | Timer, Pause, Wechsel, Abbruch | Workout Session API, lokale Restore-Daten | Pro |
| S18 | Workout Summary | Training | Abschluss, Last und Fortschritt verstehen | Abschluss bestaetigen | Share Card, Vorlage speichern | Session Completion, sRPE x Dauer | Pro |
| S19 | Recovery `/recovery` | Erholung | Readiness-Bedeutung, Treiber und naechste Aktion | kontextuelle Empfehlung | Check-in, Health, Analytics | Recovery V2, Baselines, Freshness | Ultra |
| S20 | Check-in Step 1-3 | Erholung | Schlaf/Energie/Stress/Muskelkater erfassen | Check-in speichern | zurueck, abbrechen | Daily Checkins, Safety, Recalculate | Pro |
| S21 | Body Map | Erholung | betroffene Bereiche vorne/hinten markieren | Auswahl uebernehmen | Ansicht wechseln, Reset, Textliste | Body Region State, Safety Rules | Pro |
| S22 | Coach `/ai` | Coach | datenbasierte Erklaerung und Aktionen | Frage senden / Aktion oeffnen | Quick Question, Meal Photo | serverseitiger Kontext, AI Gateway, Action Proposals | Ultra + Quota |
| S23 | Coach Meal Review | Coach | Mahlzeit im Tageskontext bewerten | Mengen bestaetigen | Rueckfrage, Retake, Nutrition oeffnen | Food Vision, Meal Fit Score, Allergy Rules | Ultra + Quota |
| S24 | Account Hub | Account | Plan, Systemmodule und Konto verwalten | Accountbereich oeffnen | Membership, Devices, Supplements, Logout | Bootstrap Profile/Entitlement | Alle |
| S25 | Devices `/connect` | Account | Health Connect verbinden, diagnostizieren, syncen | verbinden / synchronisieren | Berechtigung reparieren | Native Health Adapter, Device Connections, Summaries | Pro |
| S26 | Supplements `/supplements` | Account | heutige Routinen verwalten | genommen/uebersprungen | Routine anlegen, editieren | Supplement APIs, Local Notifications | Pro |
| S27 | Supplement Form | Account | Routine mit Menge, Einheit und Zeit anlegen | speichern | Reminder Toggle, abbrechen | numerische Validation, mg/g/mcg, Time | Pro |
| S28 | Membership `/premium` | Account | Tarifstatus und Kaufoptionen verstehen | Plan verwalten / Beta beitreten | Restore, Tarifvergleich | Capability Matrix, Billing Catalog | Alle |
| S29 | Profile/Settings `/profile`, `/settings` | Account | Koerperdaten, Sprache, Briefing und Datenschutz | Aenderung speichern | Export, Delete, Legal, Logout | Profile, Settings, Consents, Privacy APIs | Alle |
| S30 | Community `/community` | Account | Freunde/Challenges | Challenge/Freund oeffnen | Einladung | Friends, Challenges | Beta/Experimental |
| S31 | Feedback `/feedback` | Account | private Beta-Rueckmeldung | Feedback senden | Screenshot optional | Beta Feedback API, private Storage | Invite |
| S32 | Legal `/impressum`, `/datenschutz`, `/agb`, `/widerruf` | Public/Account | Offline-Rechtstexte | zurueck | Kontakt | Build-Konfiguration, lokale DE/EN/TR-Texte | Public |
| S33 | Kontakt `/kontakt` | Public/Account | Supportkontakt | Support anschreiben | Legal oeffnen | Public Legal Config | Public |
| S34 | Demo `/demo` | Public | statische 60-Sekunden-Produktdemo | Demo fortsetzen | Registrierung | lokale Beispieldaten, keine Writes | Public |
| S35 | Launch/Debug/Developer `/launch`, `/debug`, `/developer` | Internal | Intro und Diagnose fuer Owner | Diagnose ausfuehren | zurueck | lokale Capabilities, owner-only APIs | Internal |
| S36 | Analytics/Weekly Review | Erholung/Account | 7/30/90-Tage-Trends und Wochenstory | Zeitraum/Review oeffnen | Evidence | Analytics API, Weekly Reviews | Pro/Ultra |
| S37 | Quick Add Sheet | Global | kontextbezogene Erfassung starten | passende Aktion waehlen | schliessen | Plattform-Navigation, Entitlements | Alle |

## Zustands- und Qualitaetsmatrix

Abkuerzungen: `L/E/R/O` = Loading/Empty/Error/Offline, `Y` vorhanden, `P` teilweise, `N` nicht belegt. `Dup` nennt doppelte Einstiege.

| ID | L/E/R/O | A11y | i18n | Visuell | Funktional / Tests | Bugs, Duplikate und Bewertung |
| --- | --- | --- | --- | --- | --- | --- |
| S01 | Y/Y/Y/P | Teilweise | P | Beta-quality | HTTP-Smoke, Build; kein aktueller Visual-E2E | Landing und Demo konkurrieren als Einstieg; **6/10** |
| S02 | Y/Y/Y/P | Teilweise | P | Beta-quality | Auth Unit-Tests; Fresh Signup offen | Turnstile/OAuth real nicht komplett belegt; **5/10** |
| S03 | Y/N/Y/P | Teilweise | P | Beta-quality | Owner-AAL2 runtime-verifiziert | Bootstrap-Datenfehler muss ohne neuen Code recovern; **6/10** |
| S04 | Y/Y/Y/P | Teilweise | P | Incomplete | Code/Tests, kein Live-Mail-E2E | Provider-/Tokenfaelle extern offen; **4/10** |
| S05 | Y/N/Y/P | Teilweise | P | Incomplete | PKCE/Route-Tests | echter Google-/Native-Deep-Link offen; **4/10** |
| S06 | Y/Y/Y/P | Teilweise | P | Beta-quality | Validation/Onboarding-Tests | Fresh Account, Resume und Starterplan-Persistenz offen; **4/10** |
| S07 | Y/Y/Y/P | Teilweise | P | Beta-quality | Samsung runtime, Recommendation Tests | grosse Hero-Dichte, wiederholte Activity, Evidence teils unklar; **6.5/10** |
| S08 | Y/Y/Y/P | Teilweise | P | Beta-quality | Samsung runtime, Nutrition Tests | langer Screen, Quelle-Badges missverstaendlich; **6.5/10** |
| S09 | Y/Y/Y/P | Teilweise | P | Beta-quality | Code/Build | voller Katalog, Locks und Favoriten-E2E offen; **5/10** |
| S10 | Y/Y/Y/P | Teilweise | P | Beta-quality | Live `banana`, Provider Tests | Offline wird als kein Treffer gezeigt; dupliziert manuelle Erfassung; **6/10** |
| S11 | Y/N/Y/P | Teilweise | P | Beta-quality | Kamera/Galerie + Safe Reject runtime | kein echtes Food Happy Path, generischer Datenfehler moeglich; **4/10** |
| S12 | Y/Y/Y/P | Teilweise | P | Incomplete | Scale/Reconcile Unit-Tests | echter Scan bis Save/Reload/Live Replan offen; **4/10** |
| S13 | Y/Y/Y/P | Teilweise | P | Beta-quality | Nutella + 100/200-g runtime | Kameraerkennung und persistierter Meal-E2E offen; **6/10** |
| S14 | Y/Y/Y/P | Teilweise | P | Incomplete | API/Unit-Tests | Mutation im Audit nicht ausgefuehrt; **5/10** |
| S15 | Y/Y/Y/P | Teilweise | P | Beta-quality | Samsung runtime, Template Tests | 0-Minuten-Historie ohne Kontext; **6/10** |
| S16 | Y/Y/Y/P | Teilweise | P | Beta-quality | strukturierter Builder runtime, API Tests | CRUD Persistenz/Reload nicht live belegt; **6/10** |
| S17 | Y/Y/Y/P | Teilweise | P | Incomplete | Session Unit/API-Tests | Start, Satz, Pause, Restart, Restore, Finish offen; **4/10** |
| S18 | Y/Y/Y/P | Teilweise | P | Incomplete | Code/Tests | kein physischer Abschluss-E2E; **4/10** |
| S19 | Y/Y/Y/P | Teilweise | P | Beta-quality | Samsung runtime, Recovery Tests | global aktuell vs 13 Tage alte Energie; **6.5/10** |
| S20 | Y/Y/Y/P | Teilweise | P | Beta-quality | Einstieg runtime, Safety Tests | Draft 8 h widerspricht Health 4.8 h ohne Erklaerung; **5/10** |
| S21 | N/Y/Y/N | Teilweise | P | Beta-quality | Front/Back runtime, State Tests | TalkBack/Textalternative nicht real verifiziert; **6/10** |
| S22 | Y/Y/Y/P | Teilweise | P | Beta-quality | reale Antwort + Fallback runtime | `HIGH` vs Datenbasis `medium`, ~19 s; **6/10** |
| S23 | Y/Y/Y/P | Teilweise | P | Incomplete | sicherer Non-food Reject runtime | echtes Meal bis Score/Action/Save offen; **4.5/10** |
| S24 | Y/Y/Y/P | Teilweise | P | Beta-quality | Samsung runtime | uebergrosser Hero, Card-Dichte, sekundaere Root-Navigation; **5.5/10** |
| S25 | Y/Y/Y/P | Teilweise | P | Beta-quality | Health runtime | `10/10` ist Permission-, nicht Datenabdeckung; **5.5/10** |
| S26 | Y/Y/Y/P | Teilweise | P | Beta-quality | Routinen runtime, API Tests | `28.001 g`, Notification-E2E offen; **6/10** |
| S27 | Y/Y/Y/P | Teilweise | P | Beta-quality | numerisches Feld runtime | Save/Reminder/Timezone nicht ausgefuehrt; **5.5/10** |
| S28 | Y/Y/Y/P | Teilweise | P | Beta-quality | Beta-Tier runtime, Billing Tests | echte Storeprodukte, Kauf und Restore extern offen; **5/10** |
| S29 | Y/Y/Y/P | Teilweise | P | Beta-quality | Settings runtime, Privacy Tests | sehr langer Stack; Export unvollstaendig; Delete nicht real belegt; **5.5/10** |
| S30 | Y/Y/Y/P | Teilweise | N | Prototype | Code/Runtime teilweise | fest deutsche Systemtexte, geringe Kernintegration; **3.5/10** |
| S31 | Y/Y/Y/P | Teilweise | P | Beta-quality | API/Storage Tests | Submit nicht ausgefuehrt; **5/10** |
| S32 | Y/N/Y/Y | Teilweise | P | Incomplete | Production HTTP 200 | Betreiber-Platzhalter und Fachpruefung offen; **3/10** |
| S33 | Y/N/Y/Y | Teilweise | P | Beta-quality | Production HTTP 200 | Supportprozess extern nicht belegt; **5/10** |
| S34 | Y/Y/Y/Y | Teilweise | P | Beta-quality | Production HTTP 200 | kein Beleg fuer vollstaendige visuelle Paritaet; **6/10** |
| S35 | P/P/P/P | Teilweise | P | Internal/debug-like | Build/owner checks | `/launch` Deprecation-Kandidat; nie Beta-Navigation; **4/10** |
| S36 | Y/Y/Y/P | Teilweise | P | Beta-quality | Recovery Analytics runtime, API Tests | Datenarme Reihen, Weekly Story nicht voll geprueft; **5/10** |
| S37 | N/Y/Y/N | Teilweise | P | Beta-quality | Samsung runtime | Zugriff auch ueber Bereichs-CTAs; Kontextsortierung begrenzt; **6/10** |

## Duplicate Entry Points und Kandidaten

- Food Scan und Barcode sind korrekt ueber Nutrition und Quick Add erreichbar; die Navigation muss aber denselben Review-Flow verwenden.
- Check-in ist ueber Today, Recovery und Quick Add erreichbar. Das ist sinnvoll, solange alle Einstiege denselben Draft und dieselbe Recalculate-Pipeline nutzen.
- Profile/Settings, Account Hub und Root-Navigation erscheinen auf Sekundaerscreens gleichzeitig. Diese Hierarchie ist zu reduzieren.
- `/launch`, `/debug` und `/developer` bleiben intern. `/launch` ist ein Deprecation-Kandidat, falls Intro-State vollstaendig im Bootstrap liegt.
- Community ist **Experimental/Hide** fuer die Closed Beta, bis i18n, Fehlerfaelle und Kernintegration belegt sind.

## Nicht belegte Bildschirmzustaende

- Kein vollstaendiger TalkBack-Durchlauf.
- Kein kompletter Scan-Happy-Path mit echtem Essen bis Reload.
- Kein Live-Workout mit Restart/Restore/Finish.
- Kein echter Store-Kauf oder Restore.
- Kein destruktiver Account-Delete.
- Kein iOS-Runtime-Nachweis.
