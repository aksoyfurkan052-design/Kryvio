# Kryvio Repository Audit

Stand: 2026-07-18

## 1. Zweck und Evidenzgrenze

Dieses Dokument beschreibt den tatsaechlichen technischen Zustand des aktuellen
Checkouts. Es bewertet vorhandenen Code, Konfiguration, Schema, automatisierte
Pruefungen und die bereits dokumentierte Samsung-/Vercel-/Supabase-Evidenz. Es
behauptet keine Funktion als end-to-end fertig, wenn nur UI, Code oder Build
vorhanden sind.

Vor dem Audit wurden die vorhandenen Produkt-, Architektur-, Design-, Security-,
V26-V48- und WOW-Dokumente gelesen. Im Checkout wurde keine `AGENTS.md` gefunden.

### Git-Einschraenkung

Der eigentliche Projektordner besitzt keine verwendbare Git-Metadatenbank. Im
aeusseren Ordner existiert nur ein leerer `.git`-Ordner. Deshalb schlagen
`git status`, `git diff`, Branch- und Commit-Provenienz fehl. Der aktuelle
Dateistand wurde nicht zurueckgesetzt oder bereinigt. Eine belastbare Aussage,
welche Datei aus welchem frueheren Prompt oder Commit stammt, ist in diesem
Checkout nicht moeglich.

## 2. Executive Summary

Kryvio ist kein Prototyp ohne Substanz. Web, Android, Supabase, Recovery,
Nutrition, Scanner, Training, Coach, Legal Gate, Datenschutzfunktionen und
Billing-Grundlagen sind real implementiert. Die technische Baseline ist stabil:
60 Testdateien mit 247 Tests, TypeScript, ESLint, Next-Build, Mobile-Build,
Capacitor-Sync und Android-Debug-Build bestehen.

Der Build ist dennoch nicht fuer eine externe Multi-Account-Beta freigabefaehig.
Der wichtigste neue Befund ist eine konto-ungebundene Offline-Persistenz im
Native Client. Health-, Weight-, Meal- und Supplement-Operationen koennen nach
einem Accountwechsel mit dem Token des danach angemeldeten Kontos gesendet
werden. Es gibt keinen Nachweis, dass dies bereits passiert ist; die
Implementierung erlaubt es jedoch. Das ist vor weiteren Testern zu beheben.

Weitere zentrale Risiken sind:

- Seiteneffekte innerhalb eines React-State-Updaters mit Risiko doppelter Writes.
- Unterschiedliche Entitlement-Auslegung zwischen Client und Server.
- Zwei konkurrierende Datenpfade: Web liest direkt aus Supabase, Native nutzt
  primaer den Bootstrap-Serververtrag.
- Unvollstaendiger Datenschutzexport fuer neuere Intelligence-Daten.
- Health-Metadaten koennen in einem Legacy-Pfad Aktualitaet und Coverage zu
  positiv darstellen.
- Umfangreiche Monolithen, lokale Copy-Bloecke und verbleibende Hardcodes.
- Keine automatisierten Browser-/Android-E2E- oder gerenderten Component-Tests.

## 3. Projekt- und Plattformarchitektur

| Bereich | Aktueller Stand | Evidenz |
| --- | --- | --- |
| Framework Web | Next.js 15.5.19 App Router, React 19.1 | `package.json`, `app/` |
| Sprache | TypeScript; SQL fuer Supabase; Kotlin/Java/Swift in nativen Plugins/Bridges | Quellbaum |
| Zielplattformen | Web/PWA, Android via Capacitor; iOS-Projekt vorhanden, nicht runtime-verifiziert | `app/`, `mobile/android/`, `mobile/ios/` |
| Build-System | Next Build, Vite 8 fuer Mobile, Gradle fuer Android, Capacitor Sync | Root-/Mobile-Scripts |
| Paketverwaltung | npm Workspaces mit `package-lock.json` | `package.json` |
| Workspaces | Root Web, `mobile`, `@kryvio/core`, `@kryvio/product-ui` | `package.json`, `packages/*` |
| Web-Einstieg | `app/layout.tsx` -> `AnalyticsProvider` -> `FitCoreProvider` | `app/layout.tsx` |
| Native-Einstieg | `mobile/src/main.tsx` -> `mobile/src/App.tsx` | Mobile-Quellen |
| Web-Routing | Dateibasiert ueber Next App Router; 34 `page.tsx` | `app/` |
| API-Routing | 56 Next Route Handler | `app/api/` |
| Root Navigation | Heute, Ernaehrung, Training, Erholung, Coach | `components/layout/AppShell.tsx`, Native App |
| Sekundaernavigation | Account/Profil, Devices, Supplements, Community, Legal, Feedback | Web-/Native-Routen |
| Deep Links | Verifizierte HTTPS App Links plus temporaeres `kryvio://`; PKCE-Callbacks | Android Manifest, Core Deep-Link Parser |
| State Management | React Context und lokale React States; kein Redux/Zustand | `FitCoreProvider`, Native App |
| Dependency Injection | Leichtgewichtig ueber Provider, Props und Plattformadapter; kein DI-Container | Core/Product-UI/Mobile Adapter |
| Shared Domain | Contracts, Recovery, Nutrition, Entitlements, Offline Queue, Intelligence | `packages/core/src/` |
| Shared UI | Tokens und Product-Komponenten; keine vollstaendige Screen-Paritaet | `packages/product-ui/src/` |

### Architekturfluss

```text
Web UI ----------------------> FitCoreProvider -----> Supabase Client
   |                                 |                    |
   +-------------------------------> Next APIs ----------+

Android UI -> Mobile API Client -> Next APIs -> Supabase Admin/User Context
     |             |
     |             +-> local offline queues
     +-> Capacitor adapters -> Camera / Health / Notifications / Billing

Shared Core -> contracts / deterministic calculations / entitlements
Shared Product UI -> tokens / icons / selected cross-platform components
```

Die Zielarchitektur ist erkennbar, aber noch nicht abgeschlossen: Web und Native
verwenden nicht durchgehend dieselben Repositories, View-Models und Screens.

## 4. Konfiguration, Theme und UI-System

| Bereich | Aktueller Stand | Auditurteil |
| --- | --- | --- |
| Theme | Dunkles Titanium/Data-first Theme | Vorhanden und produktweit erkennbar |
| Design Tokens | Zentrale CSS-Tokens in `packages/product-ui/src/tokens.css` | Gute Basis, aber nicht vollstaendig durchgesetzt |
| Komponentenbibliothek | Eigene Product-UI plus Phosphor/Lucide | Mehrere Icon-Pfade und lokale Varianten verbleiben |
| Typografie | Zentrale Rollen teilweise vorhanden | Lokale Screen-Stile und Groessen bleiben |
| Motion | Framer Motion/CSS/Native Haptics, Reduced-Motion-Unterstuetzung teilweise | Nicht zentral in allen Flows |
| Safe Area | Web/Capacitor CSS und Overlay-Basis vorhanden | Reale Kleingeraete-QA bleibt noetig |
| Lokalisierung | EN/DE/TR, Englisch als Resolver-Fallback | Copy ist noch nicht vollstaendig zentralisiert |

Statische Heuristik:

- 290 Hex-Farbliterale im relevanten Quellbaum.
- 234 davon ausserhalb der zentralen Token-Datei.
- 395 Treffer fuer direkte Farbexpressionen inklusive `rgba(...)`.
- Mindestens 35 lokale Copy-Objekte oder direkte Locale-Ternaries.

Diese Zahlen enthalten auch legitime Asset-, Chart- und Token-Definitionen. Sie
sind kein automatischer Fehlerzaehler, belegen aber, dass die zentrale
Token-/i18n-Migration noch nicht abgeschlossen ist.

### Lokalisierungsbefunde

- Resolver-Prioritaet ist korrekt: explizite Auswahl, Profil, Storage, Englisch.
- Browser- oder Geraetesprache erzwingt kein Deutsch.
- `app/layout.tsx` setzt dennoch statisch `lang="de"` und deutsche Metadata.
- `lib/coreLoop.ts` enthaelt deutsche Starter-/Challenge-/Coach-Copy.
- Native Profile, Consent, Community und Fehlertexte besitzen lokale
  Sprachobjekte direkt in `mobile/src/App.tsx`.
- Quelltexte sind gueltiges UTF-8. Mojibake in einzelnen PowerShell-Ausgaben ist
  kein Nachweis fuer defekte Dateibytes.

## 5. Daten, Storage und Remote APIs

### Lokale Speicherung

| Speicher | Verwendung | Risiko |
| --- | --- | --- |
| Browser `localStorage` | Locale, UI-Zustaende, Intro, Web-/Native Queue-Helfer | Nicht fuer sensible kontouebergreifende Queues geeignet |
| Capacitor Preferences | Allgemeine Native Preferences | Plattformabstraktion vorhanden |
| Android Keystore/SecureStorage | Session-nahe sichere Werte | Custom Plugin vorhanden |
| Native Health Queue in `localStorage` | Health Summaries und Weight Retry | **Kritisch: unverschluesselt und nicht accountgebunden** |
| Core Offline Queue | Meals, Workouts, Health, Supplements | **Kritisch: globale Queue ohne User-ID** |

### Remote APIs

- 56 API-Routen.
- 53 verlangen eine authentifizierte Supabase-Session.
- Stripe Webhook und Google RTDN verwenden Provider-Signaturen.
- `/api/env-check` ist nur ausserhalb Production erreichbar und liefert dort
  begrenzte Diagnose; Production antwortet 404.
- Gemeinsame Guards pruefen Methode, Origin, Content-Type, Payload-Groesse und
  Idempotency-Key, soweit fuer die Route relevant.
- Native Requests duerfen ohne Browser-Origin arbeiten; Auth bleibt Bearer/JWT.
- Kritische AI-, Billing-, Recommendation- und Intelligence-Mutationen laufen
  serverseitig.

### Supabase

- 50 Public-Tabellen im live auditierten Projekt, alle mit RLS.
- Kritische service-only Tabellen besitzen keine normalen Client-Grants.
- 33 lokale Migrationen; Live-History und Checkout sind nicht exakt deckungsgleich.
- 79 Performance-Advisories, darunter fehlende FK-Indizes und RLS-Initplan-Themen.
- Leaked-password protection ist im aktuellen Projekt nicht aktiviert.
- RLS reduziert serverseitige Account-Risiken, schuetzt aber nicht vor einer
  lokalen Queue, die Daten mit dem Token des falschen angemeldeten Kontos sendet.

## 6. Authentifizierung, Account-Trennung und Security

### Authentifizierung

- Supabase Email/Passwort und Google PKCE sind vorhanden.
- OAuth-Code wird im Callback verarbeitet; sichere relative Weiterleitungen
  werden gefiltert.
- Owner-Zugriff verlangt AAL2/TOTP.
- Closed-Beta-Zugriff wird serverseitig ueber Einladungen geprueft.
- API-Authentifizierung prueft Bearer-Token und Assurance mit dem Token.
- Initialer Web-Bootstrap behandelt jedoch jeden unerwarteten Session-/Live-State-
  Fehler als `signed_out`; ein transienter Datenfehler kann wie Logout aussehen.

### Account-Trennung

Serverseitig ist die Grundlage gut: RLS, user-scoped Queries und service-only
Writes sind vorhanden. Clientseitig besteht aber ein kritischer Bruch:

1. `packages/core/src/offline-queue.ts` verwendet den globalen Key
   `kryvio-offline-operations-v1`.
2. `OfflineOperation` enthaelt keine Account-ID.
3. `mobile/src/offline.ts` fuehrt die Queue mit der jeweils aktuellen Session aus.
4. Logout loescht diese Queue nicht.
5. `mobile/src/health.ts` speichert Health- und Weight-Retries separat unter
   globalen `localStorage`-Keys, ebenfalls ohne Account-ID.
6. Nach einem Accountwechsel kann ein alter Queue-Eintrag mit dem neuen Token
   persistiert werden.
7. Geplante Supplement-Notifications werden beim Logout nicht accountbezogen
   entfernt.

Das ist ein realer Designfehler mit moeglicher konto- und datenschutzrelevanter
Auswirkung. Es wurde kein bereits erfolgter Leak nachgewiesen.

### Web Security

- Nonce-basierte CSP ueber Middleware; Preview Report-only, Production erzwungen.
- HSTS, `nosniff`, Frame-Schutz, Referrer- und Permissions-Policy vorhanden.
- Production blockiert Debug-/Developer-/Launch-Routen.
- AI-Bilder werden auf Signatur, Groesse und Pixelzahl geprueft und mit Sharp neu
  codiert; Metadaten werden entfernt.
- Keine API-Schluessel wurden als absichtliche Client-Konfiguration gefunden.

### Android Security

- `usesCleartextTraffic=false`, Backups deaktiviert, Release-R8 aktiv.
- FileProvider ist nicht exportiert und auf einen Cache-Pfad begrenzt.
- App Links und PKCE-Deep-Link-Validierung vorhanden.
- Sessions koennen ueber Keystore/SecureStorage geschuetzt werden.
- Health-/Weight-Offline-Queues umgehen diesen sicheren Storage derzeit.

## 7. Analytics, Crash Reporting und Logging

| Bereich | Stand | Bewertung |
| --- | --- | --- |
| Product Analytics | PostHog EU, consent-gated | Autocapture und Session Recording deaktiviert |
| Web Analytics | Vercel Analytics | Seiten-/Web-Vital-Pfad vorhanden; gemeinsame Consent-Semantik pruefen |
| Sensitive Payload Filter | Vorhanden | Health-Werte/Freitext sollen nicht gesendet werden |
| Crash Reporting | Nicht vorhanden | Kein Sentry/Crashlytics; Produktionsfehler nur begrenzt diagnostizierbar |
| Logging | Sparse `console`-/Serverlogs | Keine Raw-Health-Payloads gefunden |

Gefundene Log-Inhalte:

- Feedback kann User-ID, Kategorie und Plattform protokollieren.
- Onboarding protokolliert bei Fehlern Feldnamen sowie Datenbank-Code/-Message.
- Keine Mahlzeitenbilder, Coach-Texte oder kompletten Health-Payloads wurden in
  den auditierten Logpfaden gefunden.

## 8. Feature Flags, Subscriptions, Entitlements und Billing

### Feature Flags

Es existiert kein allgemeines Flag-System. Verhalten wird durch Environment,
Closed-Beta-Gate, Plan/Capability und Production-Locks gesteuert. Das ist fuer
die aktuelle Beta ausreichend, aber Release- und Experimentzustand sind verteilt.

### Entitlements

`packages/core/src/entitlements.ts` definiert die aktuelle Capability-Matrix:

- Free: Basis Nutrition/Workout plus kleine Testkontingente.
- Pro: Scans, Cookbook, Device Sync, Supplements, Body Check-in, Basic Trends.
- Ultra: Readiness, Baselines, Adaptive Nutrition/Training/Mobility, Evidence,
  Data-aware Coach, Weekly Report, Advanced Insights/Forecasts.

AI-Kontingente sind serverseitig definiert und werden atomar ueber Usage Events
gezaehlt. Food-Scan verwendet ein Monatskontingent; der technische Daily-Limit-
Wert entspricht bewusst demselben Monatsmaximum.

### Drift in der Planlogik

- Web `FitCoreProvider` behandelt nur `active|trialing` als bezahlt.
- Serverauth akzeptiert zusaetzlich gueltige `grace_period`- und noch laufende
  `canceled`-Perioden.
- `lib/plans.ts` und einzelne Legacy-Helfer bestehen parallel zur Core-Matrix.
- `lib/mobility.ts` und neuere Ultra-Capabilities besitzen abweichende Historie.
- Einzelne Scanner-/UI-Pfade orientieren sich noch am lokalen Planstatus statt
  ausschliesslich am aktuellen Server-Snapshot.

Folge: Ein Nutzer kann im Client Free sehen, waehrend APIs sein bezahltes
Entitlement noch korrekt akzeptieren.

### Billing

- Stripe Test-Checkout, Portal, Webhook und serverseitige Entitlement-Synchronisierung
  sind implementiert.
- Google Play Billing Bridge, Verify, Restore und RTDN-Endpunkt sind vorhanden.
- Raw Purchase Tokens werden nicht als normale Data-API-Daten exponiert.
- Keine produktiven hartcodierten Preisstrings wurden im relevanten Source-Audit
  gefunden; Catalog/Store ist die vorgesehene Quelle.
- Production Checkout ist absichtlich gesperrt.
- Google Internal Testing, Service Account, Produkte, Pending/Grace/Restore und
  reales Acknowledgement sind externe, noch nicht belegte Schritte.

## 9. Health, Device Sync und Notifications

### Health Connect

- Native Integration ueber `@capgo/capacitor-health`.
- Android Manifest deklariert Read-Rechte fuer Schlaf, Schritte, aktive Energie,
  HRV, Ruhepuls/Herzfrequenz, Gewicht und Workouts entsprechend dem Adapter.
- Runtime-Permissions werden vom Plugin angefordert und erneut gelesen.
- Sync ist fuer Login, Start, Resume und manuell vorgesehen.
- Schritte und aktive Energie werden aggregiert; Schlaf/HRV/Ruhepuls/Workouts
  werden methodenspezifisch verarbeitet.
- Quellen werden dedupliziert; HRV-Methoden werden nicht direkt vermischt.
- Supabase erhaelt Tages-Summaries, nicht die komplette rohe Record-Historie.
- Im Samsung-Nachweis waren Schlaf und Ruhepuls real plausibel; fehlende HRV,
  aktive Energie oder Workouts werden nicht durch Fake-Werte ersetzt.

### Health-Befunde

1. `packages/core/src/analytics.ts` wandelt ein Permission-Objekt mit `String(...)`
   in `[object Object]` um. Per-Signal-Diagnose kann dadurch zu generisch werden.
2. Der serverseitige Bootstrap interpretiert dasselbe Objekt differenzierter.
3. `lib/recovery.ts` erzeugt fuer Legacy-Provider einen Summary-Fallback mit
   `coverage: 0.72`, `workoutLoad: 0` und bei ungueltigem Sync-Zeitpunkt mit
   aktueller Zeit. Stale oder unvollstaendige Legacy-Daten koennen dadurch zu
   frisch wirken.
4. Die UI-Anzeige `10/10 Shared Signals` beschreibt Berechtigungs-/Kanalabdeckung,
   nicht zehn vorhandene aktuelle Datensignale. Das Label ist irrefuehrend.
5. Nicht autorisierte Signale werden im Native Payload pauschal als `denied`
   abgebildet; `not_requested` geht verloren.
6. Health-/Weight-Retry-Daten liegen global und unverschluesselt in localStorage.

### Weitere Health-Integrationen

- Apple HealthKit-Entitlements und Usage Descriptions sind im iOS-Projekt
  vorhanden.
- Kein aktueller iOS-Runtime-Test, keine TestFlight-Evidenz und kein Store-Nachweis.
- Direkte WHOOP/Garmin/Oura-Integrationen sind nicht als produktiv belegt.

### Notifications

- Lokale Morning-Briefing- und Supplement-Erinnerungen sind implementiert.
- Supplement-Body kann Dosisdetails auf dem Lockscreen enthalten.
- Supplement-Scheduling fordert Permission in einem Bootstrap-Effekt an, statt
  immer erst nach einer expliziten Nutzeraktion.
- Notification-IDs und Zeitplaene sind nicht accountgebunden und werden bei
  Logout nicht vollstaendig bereinigt.
- Notification-Copy ist nicht durchgehend im zentralen i18n-System.

## 10. Produktdomainen

### Nutrition und Food Database

- Lokale internationale Basisdaten plus USDA FoodData Central und Open Food
  Facts sind integriert.
- Suche kann Teilresultate liefern und Provider-Ausfaelle abfangen.
- Makros und vorhandene Mikros werden ueber eine gemeinsame per-100-g-Referenz
  deterministisch skaliert.
- Verfuegbare Nahrstoffe werden separat ausgewiesen; fehlende Werte sollen nicht
  als gemessene Null interpretiert werden.
- Barcode-Resolver liefert einen einheitlichen Vertrag und signierte Referenzen.
- Open-Food-Facts-Mapping setzt fehlende Zahlen im Amount-Objekt technisch auf
  `0`, waehrend `availableNutrients` die Wahrheit traegt. Jede UI, die die
  Availability ignoriert, kann unbekannt faelschlich als Null anzeigen.
- Meal Writes sind serverseitig und idempotent vorgesehen; alte direkte
  Supabase-Pfade bestehen in Provider/Native-Helfern weiter.

### AI Food Scan und Coach Meal Review

- Auth, Consent, Groessen-/Dateisignatur-/Pixelpruefung und Sharp-Re-Encode.
- AI Gateway mit Zod-strukturierter Ausgabe, Modell-Fallback und Privacy Flags.
- Sichtbare Komponenten und hoechstens eine bestaetigungspflichtige Annahme fuer
  versteckte Zutaten.
- Datenbank-Reconciliation und Makroberechnung sind deterministisch.
- Keine automatische Speicherung; Nutzer bestaetigt und kann Gramm korrigieren.
- Kein erfundenes Chicken-Bowl-Fallback bei AI-Ausfall.
- Bilder werden nicht als Produktdaten persistiert.
- Realer Foto-E2E bis Persistenz und Live Replan ist noch nicht belegt.

### Recovery und Readiness

- Stabile BMR-Basis, adaptive Energy Plan statt direkter Schlaf-BMR-Manipulation.
- Deterministische Recovery-Logik mit 28-Tage-Baseline und Personalisierung ab
  sieben validen Tagen.
- Fehlende Signale werden neu gewichtet; keine erfundene Standard-Readiness.
- 48-h Carryover, Confidence, Range, Coverage, Freshness und Forecast Range.
- HRV-Methoden bleiben getrennt.
- AI erklaert, berechnet aber nicht den Score.
- Client und Server koennen dieselbe Fachlogik auf getrennten Pfaden ausfuehren;
  das birgt Drift- und Double-Replan-Risiken.
- `FitCoreProvider` berechnet Tagesziele/adaptive Energie clientseitig, obwohl
  Server-Bootstrap und Intelligence ebenfalls fachliche Zustande liefern.

### Recommendations und Daily Decision

- Core Intelligence besitzt Signal-Evidence, Baselines, Ranking, Invalidation,
  Plan Adjustments und Weekly Review.
- Safety, Relevanz, Dringlichkeit, Confidence und Umsetzbarkeit sind als
  deterministische Grundlage vorhanden.
- Today kann eine Hauptentscheidung darstellen.
- Persistente Recommendation-/Decision-Daten existieren serverseitig.
- UI-, Provider- und Serverpfade sind noch nicht auf einen einzigen
  authoritative Refresh-Vertrag reduziert.

### Body Check-in

- Daily Check-in, Muskelkater/Stress/Energie und Recovery-Recalculation vorhanden.
- Body-Region- und Safety-Modelle existieren; akute Warnzeichen fuehren zu einem
  konservativen Stop statt Diagnose.
- Bild-/Body-Map-UI und textuelle Alternative sind vorhanden, aber reale TalkBack-
  und Grossschrift-QA fehlt.
- Check-in kann Trainingsvorschlaege beeinflussen; dauerhafte Planaenderungen
  brauchen Bestaetigung.

### Training und Workout Logging

- Workout Templates, CRUD-APIs, Planansichten, expliziter Start, aktive/pausierte
  Session, Sets, Gewicht, Wiederholungen, RPE, Timer, Cardio und Mobility.
- Datenbankregel fuer maximal eine aktive/pausierte Session ist vorgesehen.
- Recovery darf Anpassungen vorschlagen, aber gespeicherte Plaene nicht still
  umschreiben.
- Native/Web enthalten weiterhin direkte Workout-Mutationen neben neuen
  serverseitigen Endpunkten. Dadurch koennen Validierung, Safety und
  Idempotenzpfade umgangen werden, obwohl RLS Account-Isolation erzwingt.
- Vollstaendiger Restart/Restore/Finish-E2E ist noch nicht belegt.
- Reale Trainingsclips fehlen mangels freigegebenem Rohmaterial.

### AI Coach

- Server baut den Coach-Kontext aus Profil, Meals, Recovery, Decision, Training
  und Entitlement; Client-Healthwerte werden ignoriert.
- Safety Policy verhindert medizinische Diagnose-/Therapieaussagen.
- Strukturierte Antwort, Evidence, Confidence, Actions und Confirmation-Proposals.
- AI darf formulieren; Actions werden serverseitig validiert.
- Timeout, Schema-Fehler, Rate Limit und lokalisierter Fallback sind vorhanden.
- Client fuehrt parallel einen lokalen Proposal-State; eine vollstaendige
  Vereinheitlichung mit serverseitigen Proposals fehlt.
- Realer aktueller Coach-Provider-E2E ist nicht belegt.

### Reports und Trends

- 7/30/90-Tage-Analytics fuer Gewicht, Schlaf, HRV, Ruhepuls, Readiness,
  Trainingslast und Nutrition sind serverseitig vorgesehen.
- Weekly Review wird aus vorhandenen Daten persistiert/generiert.
- Bei geringer Coverage sollen keine Muster behauptet werden.
- Automatisierte Chart-Accessibility- und visuelle Accuracy-Tests fehlen.

### Supplements

- Routinen, Templates, eigene Menge/Einheit/Zeit, Aktivierung und Logs.
- Heute-Status `taken|skipped|pending` und lokale Reminder.
- Offline-Log ist idempotent vorgesehen, aber globale Queue/Notification-ID ist
  accountkritisch.
- Keine medizinische Dosierungslogik ist Bestandteil des Produkts.

### Onboarding und Legal

- Resumierbare siebenphasige Kalibrierung mit 18+-Gate und validierten Pflichtdaten.
- Gesundheits-, Wearable-, AGB-, Datenschutz- und Wellness-Einwilligungen sind
  getrennt und standardmaessig nicht erteilt.
- Abschluss laeuft serverseitig, validiert und idempotent; Starterplan, Targets
  und erste Decision werden vor `onboarding_done` angelegt.
- `lib/onboardingServer.ts` leitet den Decision-Tag mit UTC
  `toISOString().slice(0,10)` ab, obwohl eine Zeitzone vorliegt. Rund um Mitternacht
  kann der lokale Tag falsch sein.
- Frischer Account Golden Path ist runtime-seitig noch nicht vollstaendig belegt.

### Einstellungen, Datenschutz, Export und Account-Loeschung

- Profil, Gewicht, Locale, Allergien, Morning Briefing, Consents, Legal, Export,
  Account-Loeschung und Logout sind vorhanden.
- Legal Copy ist lokal/offline, Betreiberkonfiguration bleibt externer Launch-
  Blocker.
- `lib/privacyData.ts` exportiert die neueren V47-Intelligence-Tabellen
  `personal_baselines`, `recommendations`, `plan_adjustments` und
  `weekly_reviews` nicht. Der Export ist fuer aktuelle Nutzerdaten unvollstaendig.
- Account-Loeschung ist serverseitig vorhanden; ihr kompletter Storage-/Queue-/
  Notification-Cleanup ist nicht end-to-end belegt.

## 11. Grosse Dateien und Strukturprobleme

| Datei | Zeilen | Hauptproblem |
| --- | ---: | --- |
| `mobile/src/App.tsx` | 1845 | Auth, Navigation, Screens, Account, Onboarding und Overlays gekoppelt |
| `components/providers/FitCoreProvider.tsx` | 1308 | Fetch, Mapping, Fachlogik, Persistenz und UI-State in einem Provider |
| `lib/i18n.ts` | 1043 | Grosse globale Stringdatei plus trotzdem lokale Copy-Bloecke |
| `components/nutrition/PersonalCookbook.tsx` | 947 | Daten, Filter, Entitlement und Darstellung gekoppelt |
| `mobile/src/api.ts` | 768 | Breite API-Fassade ohne Domainmodule |
| `lib/types.ts` | 709 | Legacy-/Web-Typen parallel zu Core Contracts |
| `packages/core/src/contracts.ts` | 519 | Sehr breiter zentraler Vertrag |
| `packages/core/src/intelligence.ts` | 504 | Viele Intelligence-Anliegen in einem Modul |
| `lib/intelligence/server.ts` | 456 | Aggregation, Persistenz und Refresh gekoppelt |
| `mobile/src/health.ts` | 450 | Permission, Lesen, Aggregation, Queue und Sync gekoppelt |
| `components/overlays/ScannerOverlay.tsx` | 413 | Webkamera, Barcode, AI und Review in einem Overlay |

### Duplizierte Businesslogik

- Web `FitCoreProvider` und `/api/app/bootstrap` bauen Plan, Today, Recovery,
  Nutrition und History auf unterschiedlichen Pfaden.
- Client- und Server-Tagesziel-/Energy-Berechnung.
- Core Entitlements plus Legacy `lib/plans.ts`/weitere Planchecks.
- Health Permission-/Coverage-Mapping in Core Analytics, Bootstrap und Native.
- Coach Proposal-State client- und serverseitig.
- Direct Supabase Mutations parallel zu validierten APIs.

### Duplizierte UI

- Shared Product-UI existiert, aber komplette Root Screens sind Web und Native
  weiterhin separat komponiert.
- Account/Profile/Legal/Supplements besitzen eigene Native Copy- und Layoutpfade.
- Empty/Error/Loading Patterns sind vorhanden, aber nicht durchgehend dieselben
  Komponenten und Semantiken.

## 12. Konkrete Findings nach Prioritaet

### P0 - Vor Multi-Account-Beta beheben

1. **Globale Offline-Queues koennen Daten dem falschen Account zuordnen.**
   Betroffen: `packages/core/src/offline-queue.ts`, `mobile/src/offline.ts`,
   `mobile/src/health.ts`, Logout-Pfade. Queue-Key und Payload sind nicht
   accountgebunden; Flush nutzt die aktuelle Session.
2. **Health-/Weight-Queue speichert sensible Daten unverschluesselt.**
   Die separate Health Queue liegt in WebView-`localStorage`, obwohl ein
   Keystore-Adapter existiert.
3. **Logout bereinigt Queue, Health-Sync-Status und Supplement-Notifications
   nicht vollstaendig.** Alte Erinnerungsinhalte koennen nach Accountwechsel
   bestehen bleiben.
4. **Seiteneffekte in React-State-Updater.** `FitCoreProvider.dispatch()` ruft
   Persistenz und weitere Setter innerhalb von `setState(prev => ...)` auf.
   React darf Updater wiederholen; doppelte Inserts/Requests sind moeglich.

### P1 - Vor kontrollierter externer Beta beheben

1. Entitlement-Status zwischen Client und Server vereinheitlichen.
2. Web auf denselben Bootstrap-/Repository-Vertrag wie Native umstellen.
3. Privacy Export um alle nutzerbezogenen Intelligence-Daten erweitern.
4. Legacy Health Summary darf keine aktuelle Freshness/0.72-Coverage erfinden.
5. Permission-Objekt und Signalstatus in allen Schichten identisch modellieren.
6. Initialen Web-Bootstrapfehler von echtem Logout trennen.
7. UTC-Onboarding-Tag in Nutzerzeitzone berechnen.
8. Direkte kritische Supabase-Mutationen zugunsten validierter APIs entfernen.
9. Reale E2E fuer Fresh Account, Scan, Coach, Barcode, Workout und Billing.
10. Fehlende Intelligence-Tabellen in Datenschutzexport und Loeschpfad pruefen.

### P2 - Produktqualitaet und Wartbarkeit

1. Root-Monolithen in Controller, Repositories, View-Models und Screens zerlegen.
2. Token- und i18n-Migration abschliessen.
3. `app/layout.tsx` Locale-/Metadata-faehig machen.
4. `10/10 Shared Signals` in Permission Coverage und Data Availability trennen.
5. Missing Nutrient nie als gemessene Null rendern.
6. Notification Permission nur nach expliziter Nutzeraktion anfragen.
7. Deep-Link-Allowlist um sichere echte Produktziele wie Recovery/Supplements
   erweitern oder bewusst dokumentieren.
8. Versionen konsolidieren: Root 45, Mobile/Android 45.1, Core/UI 41,
   Feedback- und Stripe-App-Versionen sind aelter.
9. Fehlenden Export `@kryvio/core/mobile-copy` reparieren oder entfernen.
10. Web First Load JS reduzieren: Kernseiten liegen zwischen 521 und 549 kB.

## 13. Health-Berechnung in UI und Datenwahrheit

Direkte Readiness-Formel wurde nicht in einem visuellen Leaf-Component gefunden.
Die grobe Trennung ist korrekt: `packages/core` und Server berechnen, UI rendert.
Der `FitCoreProvider` ist jedoch gleichzeitig Datenzugriff, Mapping und
Business-Schicht. Er ruft Tagesziel-/Adaptive-Energy-Berechnungen clientseitig
auf und baut Today-/Health-State selbst. Damit liegt fachliche Logik weiterhin
zu nah an der Web-UI und parallel zum Server.

Ein klar erfundener produktiver Wert wurde gefunden:

- `FitCoreProvider` setzt `water` auf `2.1`, sobald mindestens ein Food-Eintrag
  existiert, sonst `0`. Das ist kein gemessener Wasserwert und darf nicht als
  Nutzermetrik erscheinen.

Kein Beleg fuer erfundene Schlaf-, HRV-, Ruhepuls-, Schritt- oder
Aktivenergie-Records wurde gefunden.

## 14. Kamera, Race Conditions und Double Submit

### Kameraressourcen

Im auditierten Web-Scanner werden ZXing, `requestAnimationFrame`, Timer,
MediaStream-Tracks und `srcObject` beim Moduswechsel/Schliessen/Unmount bereinigt.
Der native Barcode-Flow entfernt Listener, stoppt Torch/Scanner und behandelt
Back/Timeout. Es wurde kein konkretes Kamera-Leak gefunden.

### Race-/Submit-Risiken

- React-State-Updater mit Persistenzseiteneffekt ist der hoechste konkrete
  Duplicate-Write-Risikopfad.
- Viele Servermutationen verwenden Idempotency Keys und Busy States.
- Offline Queue dedupliziert nur nach Operation-ID, nicht nach Account.
- `health_summary_upsert` wird vom Core-Queue-Validator akzeptiert, im allgemeinen
  Offline-Executor aber nicht ausgefuehrt; daneben existiert eine zweite Health-
  Queue. Das ist inkonsistent und erschwert Retry-Wahrheit.
- Doppelte Bootstrap-/Refresh-/Health-Sync-Pfade koennen State in anderer
  Reihenfolge aktualisieren; Single authoritative refresh fehlt.

## 15. Tests und CI

| Testart | Stand |
| --- | --- |
| Unit Tests | 60 Dateien / 247 Tests, Node/Vitest |
| Component Tests | Einige Komponentenlogik als Unit getestet; kein DOM-/Widget-Harness |
| Integration | API-/Core-nahe Tests vorhanden |
| Browser E2E | Kein automatisiertes Playwright-E2E im aktuellen Gate |
| Android E2E | Manueller physischer Samsung-Nachweis; kein Appium/Maestro-Test |
| Visual Regression | Screenshots vorhanden; kein automatisierter Diff-Gate |
| RLS | Dokumentierter Live-/Zwei-Account-Audit, aber nicht als vollstaendiges CI-Gate |
| CI | Nur manueller Native-Beta-Workflow; kein automatisches Web-Test/Lint/Build-Gate |

Ausgefuehrte aktuelle Baseline:

| Kommando | Ergebnis |
| --- | --- |
| `npm.cmd test` | 60 Testdateien, 247 Tests bestanden |
| `npm.cmd run typecheck` | bestanden |
| `npm.cmd run lint -- --quiet` | bestanden |
| `npm.cmd run build` | bestanden; 48 generierte Seiten |
| `npm.cmd run build --workspace mobile` | bestanden; 304 Module |
| `npx.cmd cap sync android` | bestanden; 7 Plugins |
| `mobile/android/gradlew.bat assembleDebug` mit Android-Studio-JBR | bestanden; 309 Tasks |

Buildgroessen:

- Web `/nutrition`: 549 kB First Load JS.
- Web `/workouts`: 537 kB.
- Web `/dashboard`: 532 kB.
- Web `/ai`: 529 kB.
- Web `/recovery`: 521 kB.
- Mobile groesster einzelner JS-Chunk: 321.37 kB.

## 16. Unfertige oder widerspruechliche fruehere Arbeit

- V31/V32/V33-Ziel echter Web-/Native-Paritaet ist nur teilweise erreicht.
- V37 Security-Haertung ist serverseitig weit, Native Queue-Verschluesselung und
  Account-Cleanup sind aber nicht abgeschlossen.
- V39 Access/Scan-Arbeit ist implementiert, realer Food-Vision-E2E fehlt.
- V40 Onboarding/Supplements sind vorhanden, frischer Account und Notifications
  wurden nicht als komplette Matrix nachgewiesen.
- V45/V47 Intelligence-/Navigation-/Billing-Grundlagen sind vorhanden, aber
  Migration-Drift, Play Internal Testing und authoritative Refresh bleiben offen.
- DE/EN/TR-Prioritaet ist korrigiert, sichtbare Copy ist noch nicht vollstaendig
  zentralisiert.
- Premium Training Media bleibt extern blockiert.
- Legal-Betreiberangaben, fachliche Pruefung und Production Checkout bleiben
  bewusst blockiert.

## 17. Release-Wahrheit

| Ziel | Urteil | Begruendung |
| --- | --- | --- |
| Lokaler Owner-Test mit genau einem Account | Bedingtes GO | Build stabil; keine Accountwechsel mit pending Queue |
| Fuenf externe Tester | NO-GO | Account-ungebundene Offline-/Health-Queues |
| Android Internal Testing | NO-GO | Queue-Fix und Kernflow-E2E fehlen |
| Bezahlter Launch | NO-GO | Legal, Store, Migrationen, E2E und Security-Cleanup offen |

## 18. Exakt naechste technische Schritte

1. Alle Offline-Operationen mit `userId` und Schema-Version speichern; Keys pro
   Account und Environment namespacen.
2. Health-/Weight-Queue in SecureStorage verschieben und bei Logout atomar
   abbrechen/loeschen; ausstehende Supplement-Notifications canceln.
3. Executor muss den Operation-Owner gegen die aktuelle Session pruefen.
4. Seiteneffekte aus `setState` entfernen; Reducer rein halten und Persistenz in
   einen kontrollierten Effect/Command-Handler verschieben.
5. Entitlement-Resolver client/server vereinheitlichen.
6. Privacy Export/Delete um alle aktuellen Intelligence-Daten erweitern.
7. Health Permission/Freshness/Coverage als einen gemeinsamen Contract verwenden.
8. Danach Fresh-Account-, AI-Scan-, Coach-, Barcode-, Workout- und
   Accountwechsel-E2E auf dem Samsung ausfuehren.

Erst nach diesen Schritten sollte Teil 2 des WOW-Overhauls Produktcode weiter
veraendern.
