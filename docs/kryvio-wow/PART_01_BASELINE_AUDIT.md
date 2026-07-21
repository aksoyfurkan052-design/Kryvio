# Teil 1 - Baseline Audit

Stand: 2026-07-18  
Projektwurzel: `kryvio-v24-adaptive-i18n/kryvio-v24-adaptive-i18n`

## Executive Summary

Kryvio ist kein frueher Prototyp mehr. Auth, Supabase, Recovery, Nutrition, Training, Coach, Health Connect, Offline-Queue, Legal-Gates, Entitlements und Billing-Grundlagen sind real implementiert. Der aktuelle Build kompiliert stabil und die Android-App laedt reale Account- und Health-Daten.

Die Release-Wahrheit ist trotzdem enger: **technisch gruen ist nicht gleich end-to-end fertig**. Mehrere Kernfaehigkeiten existieren im Code, wurden in diesem Audit aber nicht mit einer realen Eingabe bis zur Persistenz nachgewiesen. Dazu kommen sichtbare Produktwidersprueche: gemischte Sprachen, duplizierte Empfehlungen, missverstaendliche Signalabdeckung, teils unpassende Recommendation-Evidence und weiterhin parallele Web-/Native-Screenlogik.

## Verifizierter Stack

| Bereich | Aktueller Stand |
| --- | --- |
| Web | Next.js 15.5.19, React 19.1, App Router |
| Native | Capacitor 8.4, Vite 8.1, Android target SDK 36 |
| Backend | Vercel Functions und Next Route Handlers |
| Daten/Auth | Supabase Auth und PostgreSQL mit RLS |
| AI | Vercel AI SDK/Gateway, Zod-validierte Antworten und Fallbacks |
| Payments | Stripe-Testpfad plus eigener Google-Play-Billing-Bridge/Server-Verifikation |
| Shared Code | npm Workspaces mit `packages/core` und `packages/product-ui` |
| Analytics | Vercel Analytics und PostHog mit Payload-Filter |
| Tests | Vitest; 60 Dateien, 247 Tests |

## Architektur

### Gute Grundlage

- Zentrale Core-Pakete enthalten Entitlements, Recovery, Nutrition, Intelligence und Contracts.
- Kritische AI-, Meal-, Recovery-, Recommendation- und Billing-Mutationen laufen serverseitig.
- Recovery bleibt deterministisch; AI erklaert statt Gesundheitswerte zu berechnen.
- Health Connect ist read-only und synchronisiert Tageszusammenfassungen statt Rohdaten.
- Englischer Locale-Fallback ist in Initial State und Locale-Resolver verankert.
- Produktive Demo-Health-Fixtures sind deaktiviert; reale leere Signale bleiben leer.
- Native Chunks bleiben unter 500 kB; groesster JS-Chunk: 321.37 kB.

### Strukturelle Risiken

| Datei | Zeilen | Risiko |
| --- | ---: | --- |
| `mobile/src/App.tsx` | 1,845 | Auth, Bootstrap, Navigation, Overlays und mehrere Domains bleiben gekoppelt |
| `packages/product-ui/src/tokens.css` | 1,382 | Token- und Screen-Stile sind schwer isoliert aenderbar |
| `components/providers/FitCoreProvider.tsx` | 1,308 | Web-Hydration, Reducer und Persistenz sind ein zentraler Fehlerbereich |
| `lib/i18n.ts` | 1,043 | Uebersetzungen sind zentral, aber schwer modular zu pruefen |
| `components/nutrition/PersonalCookbook.tsx` | 947 | UI, Datenzugriff und Interaktion sind zu stark gebuendelt |
| `mobile/src/api.ts` | 768 | Sehr breite native API-Schicht |

Web und Android teilen bereits Core-Modelle und einzelne Product-UI-Komponenten, besitzen fuer Hauptscreens aber weiterhin parallele Controller und Darstellung. Vollstaendige Paritaet ist deshalb eine Behauptung mit Teilnachweis, keine abgeschlossene Architektureigenschaft.

### Technische Landkarte

- Web Shell und Navigation: `components/layout/AppShell.tsx`
- Web State/Hydration: `components/providers/FitCoreProvider.tsx`
- Native Bootstrap/Navigation: `mobile/src/App.tsx`
- Native Sekundaerbereiche: `mobile/src/secondary.tsx`
- Native Health Connect: `mobile/src/health.ts`
- Native Offline-Queue: `mobile/src/offline.ts`
- Domain Contracts: `packages/core/src/contracts.ts`
- Recovery und Safety: `packages/core/src/recovery.ts`, `packages/core/src/recovery-safety.ts`
- Nutrition und Skalierung: `packages/core/src/nutrition.ts`
- Intelligence und Ranking: `packages/core/src/intelligence.ts`
- Capabilities und Quotas: `packages/core/src/entitlements.ts`
- Gemeinsame UI/Tokens: `packages/product-ui/src/`
- Server Intelligence: `lib/intelligence/server.ts`
- Datenbankhistorie: `supabase/migrations/`

## Reale Android-Befunde

Getestet auf Samsung SM-S931B, installierte App `com.kryvio.app`, Version `45.1` (`versionCode 46`).

### Funktioniert nachweislich

- Authentifizierter Bootstrap laedt ohne MFA-Endlosschleife.
- Root-Navigation Today, Nutrition, Training, Recovery und Coach ist bedienbar.
- Account, Quick Add, Supplements, Devices und Profil oeffnen.
- Barcode-Scanner startet Kamera und stellt Torch, Cancel sowie manuelle EAN bereit.
- AI-Food-Scan-Einstieg bietet Kamera und Galerie.
- Health Connect liefert echte Records fuer Schlaf, Ruhepuls, Herzfrequenz und Schritte.
- Nutrition zeigt persistierte Mahlzeiten, Makros und Quellen.
- Recovery zeigt Readiness-Bereich, Confidence, Datenalter und fehlende Signale.

### Sichtbare Widersprueche

1. **Recommendation-Evidence:** „Close your nutrition gap“ wird mit „Sleep debt is weighing on recovery“ begruendet. Die Evidence ist real, erklaert aber die Nutrition-Aktion nicht direkt.
2. **Doppelte Empfehlung:** Ultra Activity wiederholt dieselbe Nutrition-Empfehlung nach mehreren Events, statt die uebernommene Arbeit kompakt zu gruppieren.
3. **Signalabdeckung:** Devices zeigt `10/10 Shared Signals`, obwohl HRV, aktive Kalorien und Workouts fuer 24 h keine Daten liefern. Das wirkt wie Datenabdeckung, ist aber eher Permission-/Kanalabdeckung.
4. **Aktualitaet:** Recovery zeigt aktive Energie als 13 Tage alt, waehrend Today allgemein „Health ist aktuell“ signalisieren kann.
5. **i18n:** Community-Challenges und Startertexte bleiben deutsch in englischer UI. Gespeicherte Nutzernamen duerfen unveraendert bleiben, Systemtexte nicht.
6. **Mengenformat:** Supplement `Proteinpulver` wird mit `28.001 g` dargestellt. Das ist fuer eine alltaegliche Dosis unplausibel und deutet auf Parsing/Formatierungsdrift hin.
7. **Navigation:** Sekundaerscreens zeigen Root-Topbar, einen zusaetzlichen Back-Control und die Root-Bottom-Navigation gleichzeitig. Das erzeugt doppelte Hierarchie.
8. **Branding:** Das K-Monogramm kann weiterhin als Zurueck-Pfeil gelesen werden.
9. **Dichte:** Recovery und Account verwenden sehr grosse Hero-Typografie; relevante Folgedaten liegen weit unter dem Fold.

## Web und Vercel

- Neueste Production und Preview stehen auf `Ready`.
- Stable Production antwortet fuer Landing, Login, Register, Demo und alle Legal-Seiten mit HTTP 200.
- `/api/env-check` antwortet in Production mit 404.
- Bootstrap und Barcode antworten ohne Auth mit 401.
- Next Production-Build erzeugt 48 statische/dynamische Seiten erfolgreich.
- First Load JS der Kernseiten liegt bei etwa 518 bis 549 kB; Nutrition ist mit 549 kB am schwersten.

Eine authentifizierte Web-Screenshot-Paritaetspruefung wurde in Teil 1 nicht erneut durchgefuehrt. Die Android-App und der gemeinsame Code wurden geprueft; visuelle Web/Native-Paritaet bleibt deshalb als eigener Nachweis offen.

## Supabase

- Projektzustand: `ACTIVE_HEALTHY`, Region EU Central, PostgreSQL 17.6.
- 50 Public-Tabellen, alle mit RLS.
- Service-only Tabellen fuer Usage, Rate Limits und Billing besitzen keine `anon`/`authenticated` Grants.
- Sensitive abgeleitete Tabellen sind fuer Nutzer nur lesbar; Mutationen sind serverseitig.
- Advisor: 79 Performance-Hinweise (13 fehlende FK-Indizes, 53 RLS-Initplan-Hinweise, 13 ungenutzte Indizes).
- Leaked-password protection ist deaktiviert.
- Lokale und angewandte Migrationshistorie sind nicht vollstaendig deckungsgleich. Der Live-Zustand ist funktionsfaehig, aber nicht sauber aus dem Checkout reproduzierbar.

## Security und Privacy

### Positiv

- Production-Dependency-Audit: 0 bekannte Schwachstellen.
- Android: Backup aus, Cleartext-Traffic aus, FileProvider nicht exportiert.
- Health Connect read-only; Rohdaten bleiben auf dem Geraet.
- Analytics-Filter blockiert offensichtliche Health-, Meal-, Search- und Coach-Payload-Schluessel.
- AI-/Barcode-Endpunkte verlangen Auth; `/api/env-check` ist production-disabled.

### Offen

- Leaked-password protection benoetigt Supabase-Konfiguration/Plan.
- Owner-MFA und Turnstile muessen als laufende Produktionskonfiguration separat nachgewiesen werden.
- Migration-Drift und Advisor-Hinweise muessen vor groesserem Scale behoben werden.
- Legal-Betreiberangaben und finale Texte brauchen fachliche Freigabe.

## Fazit

Kryvio besitzt eine belastbare technische Basis und einen erkennbaren Produktkern. Der naechste Overhaul darf diese Arbeit nicht ersetzen. Er muss die belegten Brueche schliessen: Recommendation-Evidence, Datenstatus-Semantik, i18n, Screen-Hierarchie, echte Web/Native-Paritaet und reale End-to-End-Abnahme der kosten- und vertrauenskritischen Flows.
