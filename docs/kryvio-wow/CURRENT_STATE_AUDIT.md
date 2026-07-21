# Kryvio - Current State Audit

Stand: 2026-07-19

## Urteil

Kryvio ist technisch deutlich weiter als ein UI-Prototyp: reale Supabase-Daten, deterministische Recovery, Health Connect, globale Nahrungssuche, Barcode-Aufloesung, Trainingstemplates, Coach und Datenschutz-APIs existieren. Der aktuelle Build ist jedoch nur fuer einen kontrollierten Owner-Test bedingt geeignet. Der wichtigste Release-Blocker ist nicht visuell, sondern eine moegliche Accountverwechslung in globalen Native Offline-/Health-Queues.

## Verwendeter Stack

| Bereich | Stand |
| --- | --- |
| Web | Next.js 15.5.19 App Router, React 19.1, TypeScript |
| Native | Capacitor 8, Vite/React, Android zuerst, iOS-Projekt vorhanden |
| Backend | Next Route Handler auf Vercel |
| Daten/Auth | Supabase Auth, Postgres, RLS, Storage |
| AI | Vercel AI Gateway, strukturierte Ausgaben, serverseitiger Kontext |
| Health | `@capgo/capacitor-health`, Health Connect read-only |
| Kamera/Barcode | Capacitor Camera/Photo Picker, ML Kit Barcode Scanner |
| Billing | Stripe-Testgrundlage, Google Play Billing Bridge/API |
| State | React Context und lokale States; kein Redux/Zustand |
| Shared | `packages/core` und `packages/product-ui` |
| Tests | Vitest/Node; keine gerenderte Component- oder E2E-Suite |

## Repository-Wahrheit

- Projektwurzel: `kryvio-v24-adaptive-i18n/kryvio-v24-adaptive-i18n`.
- 34 Web-Seiten, 56 API-Routen, 60 Testdateien und 247 Tests.
- Der Checkout besitzt keine verwendbare Git-Metadatenbank. `git status` und `git diff` enden mit Exit 128. Provenienz und ein sauberer Diff koennen daher nicht belegt werden.
- Es existiert keine `AGENTS.md` im Checkout.
- Bestehende, nicht zuordenbare Dateien oder Aenderungen wurden nicht zurueckgesetzt.

## Architekturstaerken

1. Recovery und Nahrwerte werden deterministisch berechnet; AI erklaert, statt die Fachwerte frei zu erfinden.
2. Kritische AI-, Billing- und Intelligence-Mutationen laufen serverseitig.
3. Alle 50 auditierten Public-Tabellen besitzen RLS; service-only Tabellen haben restriktive Grants.
4. Root-Navigation ist auf Today, Nutrition, Training, Recovery und Coach konsolidiert.
5. Fehlende HRV- und Aktivitaetsdaten werden im aktuellen Build nicht mit Fake-Werten ersetzt.
6. Barcodewerte skalieren live von 100 g auf 200 g und zeigen Protein, Kohlenhydrate und Fett.
7. Health Connect zeigt pro Signal geladene oder fehlende Records.
8. Coach-Antworten enthalten Basis, Disclaimer und konkrete, getrennt bestaetigbare Aktionen.

## Architekturprobleme

| Problem | Evidenz | Risiko |
| --- | --- | --- |
| Globale Offline Queue ohne `userId` | `packages/core/src/offline-queue.ts`, `mobile/src/offline.ts` | Daten koennen nach Accountwechsel mit falscher Session gesendet werden |
| Separate Health-/Weight-Queue in `localStorage` | `mobile/src/health.ts` | sensible Daten unverschluesselt und account-ungebunden |
| Logout-Cleanup unvollstaendig | Native Logout/Notifications | alte Queue-/Reminder-Zustaende koennen bestehen bleiben |
| Seiteneffekt im React-State-Updater | `components/providers/FitCoreProvider.tsx` | React darf Updater wiederholen; Duplicate Writes moeglich |
| Parallele Produktwahrheit | Bootstrap, `FitCoreProvider`, Native Controller | State-, Plan- und Freshness-Drift |
| Monolithische Controller | `mobile/src/App.tsx`, `FitCoreProvider.tsx` | hohe Aenderungs- und Regressionkosten |
| Entitlement-Drift | Core Matrix plus Legacy-Planchecks | falsche Gates in Randpfaden moeglich |
| Privacy Export unvollstaendig | `lib/privacyData.ts` | neuere Intelligence-Daten fehlen im Export |

## Aktuelle Runtime-Befunde

### Konsistent

- Today, Recovery und Coach verwenden Readiness `33-55` und dieselbe Hauptentscheidung `Prioritize recovery today`.
- Recovery nennt Schlaf 4 h 45 min, Ruhepuls 51 bpm sowie fehlende HRV/Energy/Stress-Signale.
- Barcode `3017620422003` wurde als Nutella aus Open Food Facts aufgeloest.
- 100 g zeigen 539 kcal, 6.3 g Protein, 57.5 g Kohlenhydrate und 30.9 g Fett; 200 g verdoppeln diese Werte auf 1,078 kcal, 12.6 g, 115 g und 61.8 g.
- Globale Suche nach `banana` liefert lokale und USDA-Ergebnisse mit Quelle und Portion.
- Health Sync kehrte nach beobachteten rund 21 Sekunden von `Syncing health` zu `Health is current` zurueck.
- Coach-Text lieferte nach rund 19 Sekunden eine echte Antwort mit Evidence und Actions.
- Food- und Coach-Fotoanalyse lehnten ein Nicht-Food-Bild kontrolliert ab; keine Mahlzeit wurde erfunden oder gespeichert.

### Widerspruechlich oder missverstaendlich

- Coach zeigt `CONFIDENCE: HIGH`, obwohl seine Basis explizit `data confidence medium` nennt.
- Devices zeigt `SHARED SIGNALS 10/10`, obwohl HRV, aktive kcal und Training keine 24-h-Daten besitzen. Das ist Permission-Abdeckung, keine Datenabdeckung.
- Der globale Status `Health is current` steht neben einem 13 Tage alten Active-Energy-Wert.
- Offline-Food-Suche wird als `No matching product found` dargestellt, nicht als Netzwerk-/Offlinefehler.
- Alle Banana-Suchergebnisse verwenden dasselbe Banana-Portrait; USDA-Produkte tragen ein visuell als `AI` lesbares Badge.
- Check-in startet mit 8 h Schlaf, Qualitaet 5/5 und Regularitaet 4/5, obwohl Recovery 4.8 h aus Health Connect anzeigt. Das kann ein resumierter Draft sein, ist aber ohne Erklaerung nicht vertrauenswuerdig.
- Trainingshistorie enthaelt mehrere 0-Minuten-Sessions ohne Kontext.

## Bekannte Problemklassen

### Information Overload

- Today besitzt eine klare Hauptaktion, aber Readiness, Tagesplan, Signale und Aktivitaet ergeben einen langen Screen.
- Recovery stapelt Hero, Evidence, sieben Signale und sieben Analytics-Karten.
- Account, Profile und Devices wiederholen Root-Titel und grosse Inhaltsheroes.
- Technische Confidence/Freshness ist teilweise prominenter als die konkrete Handlungsfolge.

### Card Inflation

- Account zeigt drei gleichwertige Ultra-Modulkarten und mehrere grosse Systemzeilen.
- Nutrition setzt Kalorienring und alle Makros in einen grossen Container; Suchergebnisse sind jeweils voll umrandete Karten.
- Supplements verwendet grosse Routinenkarten plus vier Einzelaktionen je Routine.
- Sekundaerscreens kombinieren Root-Header, Inhalts-Back, Hero und Root-Bottom-Navigation.

### Recommendation-Kohaerenz

- Today, Recovery und Coach stimmen im aktuellen Lauf bei Entscheidung und Readiness ueberein.
- Coach-Confidence widerspricht der eigenen Datenbasis.
- Action `Start Mobility Workout` passt zur Recovery-Empfehlung; ihre Anwendung wurde nicht persistiert getestet.

### Confidence und Readiness

- Kein unbegruendeter 100-%-Readinesswert gefunden.
- Readiness ist als Bereich dargestellt und fehlende Signale werden genannt.
- Confidence-Taxonomie ist zwischen deterministischem Zustand und AI-Antwort nicht konsistent.
- Active Energy ist veraltet, waehrend der globale Health-Status aktuell bleibt.

### Training

- Plan Builder ist strukturiert: Aktivitaet, Minuten, Uebungen, Sets, Reps, Gewicht und RPE.
- Expliziter Start, Template-CRUD und Verlauf sind sichtbar.
- Satzmodus, Pause, Neustart/Restore und Finish sind im Code vorhanden, aber in diesem Audit nicht mutierend ausgefuehrt.
- Body Map ist erreichbar; end-to-end Auswirkung auf einen gespeicherten Plan bleibt offen.

### Coach

- Keine leere Chat-Startansicht: Status, Empfehlung, Meal Review und Quick Questions sind vorhanden.
- Echter Textrequest funktioniert, aber die beobachtete Latenz von rund 19 Sekunden ist hoch.
- Nicht-Food-Foto wird sicher abgewiesen; echter Food-Happy-Path bleibt offen.
- Evidence und Actions existieren; Action Resolve wurde nicht ausgefuehrt.

### Ultra

- Ultra zeigt Readiness, Recommendation, Evidence, Recovery und Action Coach.
- Membership nennt weiterhin stark featureorientiert Cookbook, Device Sync und Adaptive Mobility.
- Ein sichtbarer `Live Replan`-Vorher/Nachher-Beleg fehlt.
- Persoenliche Baseline und Weekly Review sind implementiert, aber nicht als wiederkehrender Premium-Moment live abgenommen.

### Localization

- Englisch ist im aktuellen Profil aktiv und Root-Screens erscheinen Englisch.
- Nutzerdaten wie `Kreatin`, `Proteinpulver` und Ziel `Fettabbau` bleiben erwartungsgemaess in ihrer gespeicherten Sprache.
- Systembereiche besitzen weiterhin lokale Copy-Bloecke ausserhalb des zentralen i18n-Systems.
- Grosse Schrift 1.3 schneidet Bottom-Labels zu `Nutriti...` und `Recov...` ab.
- Supplementmenge `28.001 g` ist fuer eine Nutzermenge unnoetig praezise.

### Rechtliche Platzhalter

- Production-Impressum sagt: `Complete provider details are not configured for the closed beta.`
- `support@kryvio.app` ist sichtbar.
- Offline Legal-Seiten und versioniertes Gate existieren.
- Fachliche Rechtspruefung und finale Betreiberangaben fehlen; Paid Launch ist deshalb gesperrt.

## Release-Wahrheit

| Ziel | Urteil | Hauptgrund |
| --- | --- | --- |
| Owner, ein Account | Conditional Go | keine pending Queue beim Accountwechsel |
| Fuenf externe Tester | No-Go | moegliche Accountverwechslung in Queues |
| Public Beta | No-Go | P0 Queue/Storage plus offene Kernflow-E2E |
| Paid Launch | No-Go | Billing, Legal, Export/Delete und Store-Freigaben offen |

## Evidenzgrenzen

- Kein frischer Testaccount und kein echter OAuth-/Mail-Golden-Path.
- Kein echtes Food-Foto bis bestaetigte Persistenz.
- Keine Mahlzeit, kein Check-in und kein Workout mutierend gespeichert.
- Kein Accountwechsel mit pending Queue, weil dies den bekannten P0 ausloesen koennte.
- Kein Account-Delete; destruktiver Test benoetigt dediziertes Testkonto.
- Kein Play-/Stripe-Kauf.
- Kein TalkBack-Test; Accessibility-Urteil bleibt teilweise.
- Kein iOS-Runtime-Test.
