# Kryvio WOW - Execution Plan, Teile 2 bis 12

Stand: 2026-07-19

## Leitregel

Jeder Teil endet mit einem reviewbaren, getesteten Produktinkrement. `Code vorhanden` ist kein Exit-Kriterium. Ein Flow gilt nur mit Persistenz, Reload, Fehlerbehandlung, Entitlement, Account-Isolation und relevantem Cross-Screen-Refresh als abgeschlossen.

## Teil 2 - Account-isolierte Native Foundation

**Ziel:** Kein Offline-, Health-, Weight-, Notification- oder Cache-Zustand kann zwischen Konten wechseln.

**Umfang**

- Queue Item um `userId`, `environment`, `schemaVersion`, `createdAt`, `idempotencyKey` erweitern.
- Storage Namespace pro Supabase-Projekt/Umgebung/User.
- Health-/Weight-Retry in Android Keystore/Secure Storage verschieben.
- atomaren Logout-Cleanup fuer Session, Queue, Sync-State, Notifications, Tempfiles und UI-State.
- Persistenzseiteneffekte aus React-State-Updatern entfernen.
- Migration bestehender Queue nur, wenn der Owner eindeutig zuordenbar ist; sonst sicher verwerfen und melden.

**Tests/Gate**

- Unit: Namespace, Migration, Encryption Adapter, Idempotenz, falscher User.
- Zwei-Account-E2E: A offline schreibt, Logout, B login, A-Operation wird nie mit B gesendet.
- Android: Offline, Prozesskill, Resume, Logout, Login B.
- `npm test`, Typecheck, Lint, Next/Mobile Build, Android Debug.

**Exit:** P0-01 bis P0-04 geschlossen. Kein Redesign als Ersatz.

## Teil 3 - Authoritative Bootstrap und Live Replan

**Ziel:** Web und Native lesen eine Produktwahrheit; Zustandsupdates sind pure und idempotent.

**Umfang**

- `BootstrapPayload` und Repository als authoritative Quelle definieren.
- Auth-, Bootstrap-, Navigation-, Overlay- und Domain-Controller aus Monolithen extrahieren.
- Event-Invalidation fuer Meal, Weight, Workout, Check-in, Health und Supplements.
- Recommendation/Evidence/Confidence mit gemeinsamer Version und `expiresAt`.
- stale Requests abbrechen, Single Flight und deduplizierte Refreshes.

**Tests/Gate**

- Race-, Retry-, StrictMode-, Duplicate-Submit- und stale-response Tests.
- Today/Recovery/Coach zeigen dieselbe Recommendation-Version.
- Live Replan aktualisiert nur betroffene Bereiche.

## Teil 4 - i18n, Navigation, Accessibility und Design Foundation

**Ziel:** Konsistente Root-/Detail-Navigation und robuste Darstellung ohne Produktlogikumbau.

**Umfang**

- EN als Fallback; Profil -> local storage/preferences -> English.
- alle direkten Systemstrings DE/EN/TR zentralisieren.
- Root Topbar, Detail Topbar, Scaffold, Sheet und Android Back vereinheitlichen.
- Account aus Bottom Tab heraushalten; Profileinstieg konsistent.
- Grossschrift, Safe Area, Keyboard, Focus, Reduced Motion, 48-dp-Ziele.
- Token-/Icon-/Surface-Alias-Audit; keine neuen dekorativen Assets ohne Bedarf.

**Tests/Gate**

- 320/360/390/412/430 px, kleine Hoehe, font scale 1.3/1.5, Keyboard.
- TalkBack-Smoke fuer Root Tabs, Quick Add, Body Map und Formulare.
- Locale-Reload/Logout/Google-Callback Tests.

## Teil 5 - Today und Recovery Decision Loop

**Ziel:** Eine glaubwuerdige Tagesentscheidung mit derselben Evidence auf allen Screens.

**Umfang**

- Today: eine Hauptaktion, kompakter Tagesplan, relevante Signale, Why Today.
- Recovery: Meaning-first, Range, Haupttreiber, per-signal Freshness.
- Permission Coverage, Data Availability und Input Coverage getrennt benennen.
- Check-in Draftquelle/Datum erklaeren; Health-Wert nicht still ueberschreiben.
- Abend-Review und Recommendation Resolve idempotent.

**Tests/Gate**

- missing/partial/stale/full signals, 7-Tage-Kalibrierung, 48h Carryover.
- Today/Recovery/Coach Snapshot fuer dieselbe Bootstrap-Version.
- keine erfundenen Werte; keine Confidence-Widersprueche.

## Teil 6 - Nutrition, Suche, Barcode und Food Review

**Ziel:** Manuell, Suche und Barcode enden im selben kontrollierten Meal-Contract.

**Umfang**

- eine Makrohierarchie, dauerhafte Protein-Restmenge, Meal Timeline.
- internationale Suche mit klarer Quelle/Qualitaet und korrekten Visuals.
- Offline/No-Match/Provider-Partial sauber unterscheiden.
- Barcode Camera -> Freeze -> Product -> Gramm -> Mikros -> Confirm.
- `POST /api/meals/confirm` als einzige autoritative Speicherung.

**Tests/Gate**

- realer Proteinriegel und Nutella bis Save/Reload/Delete auf QA-Konto.
- 100->200 g alle Makros/Mikros; Decimal comma; fehlende Micros `nicht verfuegbar`.
- Offline Replay ohne Duplicate und accountgebunden.

## Teil 7 - Food Vision und Coach Meal Review

**Ziel:** Echtes Foto liefert sichere, editierbare Komponenten ohne erfundene Zutaten.

**Umfang**

- Capture Lifecycle, Compression/Metadata Strip, Timeout/Cancel/Retry.
- visible/likely_hidden/user_confirmed Komponenten.
- maximal eine Rueckfrage zu Portion/Oel/Sauce.
- Datenbank-Reconcile und deterministische Makros; AI nur Erklaerung.
- Food Scan und Coach Photo teilen Service und Review-Komponenten.

**Tests/Gate**

- echtes Food, mehrere Zutaten, Tomatensuppe+moegliches Oel, Blur, no food, offline, provider timeout.
- kein Foto gespeichert oder geloggt.
- Save aktualisiert Protein-Rest und Decision, nicht rueckwirkend Recovery.

## Teil 8 - Training OS Golden Path

**Ziel:** Workout ist verlaesslich speicherbar, fortsetzbar und abschliessbar.

**Umfang**

- Template CRUD und genau eine aktive/pausierte Session.
- Sets, Reps, Weight, RPE, Timer, Pause, Exercise Switch.
- Cardio/Mobility, lokales Autosave und serverseitige Idempotenz.
- Process Kill/Restart Restore und konfliktfreie Synchronisierung.
- Body Check-in kann Anpassung vorschlagen; Plan aendert sich erst nach Bestaetigung.

**Tests/Gate**

- Samsung: Create -> Start -> Set -> Pause -> Kill -> Restart -> Resume -> Finish -> History.
- Offline mitten im Workout und Replay.
- keine 0-Minuten-Historie ohne Status/Erklaerung.

## Teil 9 - Action Coach

**Ziel:** Coach erklaert eine belegte Entscheidung und kann nur bestaetigte Aktionen ausfuehren.

**Umfang**

- strukturierte Antwort: direct answer, evidence, missing signals, confidence, action.
- Proposal Diff, Confirm, serverseitige Validation, Result und Undo wo sinnvoll.
- serverseitiger Kontext; Clientwerte ignorieren.
- Timeout, Rate Limit, invalid schema, offline/manual fallback.
- medizinische Safety-Policy in DE/EN/TR.

**Tests/Gate**

- Prompt Injection, fremder Account, manipulierte Action, Duplicate Confirm.
- Plan-/Nutrition-Aenderung erst nach sichtbarer Bestaetigung.
- keine sensiblen Prompts in Logs/Analytics.

## Teil 10 - Account, Privacy, Devices und Supplements

**Ziel:** Konto- und Systembereiche sind kompakt, vollstaendig und rechtlich technisch belastbar.

**Umfang**

- Account/Settings Hierarchie ohne doppelte Root-Navigation.
- Export um alle Intelligence-/Billing-relevanten Nutzerdaten erweitern.
- Delete Transaction mit Storage/Queue/Notification Cleanup.
- Devices: Permission vs Data Availability, Repair Actions, per-signal Freshness.
- Supplements: lokalisierte Mengen, Timezone/Permission/Reminder-Reconcile.
- Community fuer Closed Beta ausblenden, solange experimentell.

**Tests/Gate**

- zwei Accounts fuer Export/RLS; dediziertes Delete-Konto.
- full/partial/revoked Health Permissions, Offline, Timezone Shift.
- Reminder darf nach Logout nicht fuer vorherigen Account feuern.

## Teil 11 - Billing, Legal und Entitlements

**Ziel:** Tracking (Pro) und Intelligence (Ultra) sind zentral und store-verifiziert.

**Umfang**

- Legacy-Planchecks auf Capability Snapshot reduzieren.
- Stripe Testmatrix und Google Play Internal Testing.
- Kauf, Pending, Verify, Acknowledge, RTDN, Grace, Cancel, Upgrade/Downgrade, Restore, Account-Konflikt.
- Preise ausschliesslich aus Katalog.
- finale Betreiberkonfiguration und versionierte Legal Acceptance.
- Production Checkout bleibt bis schriftlichem Gate gesperrt.

**Tests/Gate**

- kein Clientpayload kann Tier freischalten.
- Replay/Idempotenz und Webhook-/RTDN-Authentisierung.
- Legal- und Support-Smokes in Production-Konfiguration.

## Teil 12 - Release QA und Produktqualitaetsreview

**Ziel:** belegte Freigabe statt Featurezaehlung.

**Umfang**

- automatisierte Browser- und Android-E2E-Suite fuer alle 36 kritischen Flows.
- Visual Diffs bei 360/390/412 und Web 1440x900.
- TalkBack, grosse Schrift, Reduced Motion, Keyboard, Cutouts.
- Performance/Chunk/AI-Latency/Health-Sync Profiling.
- Security/RLS/Zwei-Account/Logout/Privacy-Audit.
- zweite 42-Punkte-Scorecard und Screen-fuer-Screen-Review.

**Release Gates**

- Closed Beta: keine P0, alle taeglichen Kernflows E2E, Crash-/Supportprozess.
- Public Beta: Legal/Privacy/Delete/A11y und Store Listing freigegeben.
- Paid Launch: Billing/Restore/Entitlement in echten Stores, signierte Artefakte, Production Monitoring.

## Pflichtkommandos pro Teil

```text
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint -- --quiet
npm.cmd run build
npm.cmd run build --workspace mobile
npx.cmd cap sync android
mobile\android\gradlew.bat -p mobile\android assembleDebug
```

Zusaetzlich werden nur die fuer den Teil relevanten realen Flows auf dem Samsung ausgefuehrt. Datenmutationen erfolgen ausschliesslich auf ausdruecklichen QA-Konten.

## Naechste exakte Aktion

Teile 2 bis 4 sind abgeschlossen. Teil 5 besitzt ein gruenes Code- und Automations-Gate. Sobald das Samsung wieder verfuegbar ist, wird die Teil-5-APK installiert und Morning Briefing, Today, Recovery, Evidence, Missing/stale/Offline, grosse Schrift und Reduced Motion physisch abgenommen. Danach beginnt Teil 6 mit Nutrition, Search, Barcode und gemeinsamem Food Review. Stable Production bleibt bis zur ausdruecklichen Freigabe unveraendert.
