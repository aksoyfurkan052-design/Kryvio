# Kryvio - Data Trust Contract

Stand: 2026-07-27

## Grundsatz

Kryvio trennt Nutzerdaten strikt nach Account, Backend-Environment und Supabase-Projekt. Fehlende Daten werden nicht ersetzt. AI erklaert validierte Ergebnisse, berechnet aber weder Recovery noch Nahrwerte oder Entitlements.

## Client-Namespaces

Jede offline gespeicherte Operation enthaelt:

- `id`, `userId`, `environment`, `projectId` und `schemaVersion`;
- `createdAt`, `updatedAt`, `idempotencyKey` und `operationType`;
- `payload`, `retryCount`, `lastError` und `nextRetryAt`.

Vor jedem Flush werden gespeicherter Owner und explizit uebergebene Session erneut verglichen. Ein Mismatch blockiert vor jedem Netzwerkaufruf. Environment und Projekt werden aus normalisierten Origins abgeleitet, nicht aus einem frei gesetzten Tarif- oder UI-Wert.

Ownerlose Legacy-Queues werden verworfen. Ihre Payload wird weder gelesen noch in einen aktuellen Account kopiert. Eine Migration speichert nur ein nicht sensibles Ereignis.

## Health und Gewicht

Health-/Weight-Retry verwendet auf Android ausschliesslich Keystore-gestuetztes Secure Storage. Es gibt keinen `localStorage`-Fallback. Kann Secure Storage nicht geoeffnet werden, stoppt der Sync mit einem typisierten Fehler und behaelt keine neue unverschluesselte Kopie.

Rohdaten bleiben auf dem Geraet. Kryvio sendet nur die bereits definierten Tageszusammenfassungen. HRV-Methoden bleiben getrennt. Fehlende Signale reduzieren Coverage und Confidence.

## Logout-Reihenfolge

1. In-Memory-Account und Session-Referenz sofort invalidieren.
2. Auth-Refresh und kontoabhaengige Lifecycle-Aktionen stoppen.
3. Offline-Operationen und Health-/Weight-Retries des Accounts loeschen.
4. Bootstrap-, Sync-, Recommendation-, Check-in-, Draft- und Temp-Zustaende bereinigen.
5. Geplante accountbezogene Notifications entfernen.
6. Globalen Sign-out versuchen und lokalen Sign-out immer ausfuehren.

Sprache und abgeschlossener Intro-Status duerfen geraeteweit erhalten bleiben. Accountdaten duerfen es nicht.

## React-State

Reducer und State-Updater bleiben rein. Netzwerk, Storage und Analytics laufen nach der konkreten State-Berechnung. Dadurch koennen React Strict Mode oder wiederholte Updater keine Persistenz doppelt ausloesen.

## Canonical Product Truth

Der App-Bootstrap liefert ab `BootstrapPayloadV8` einen canonical `truth` Snapshot. Web und Android sollen daraus dieselbe sichtbare Produktwahrheit ableiten:

- Nutzer, Profil, Locale, Plan, Capabilities und Entitlement;
- heutige Nutrition-, Check-in-, Workout- und Readiness-Zustaende;
- eine priorisierte Empfehlung statt konkurrierender Screen-Fallbacks;
- wichtige Health-Signale mit Status, Aktualitaet, Quelle und Reparaturaktion;
- Connection- und Notification-State ohne sensible Rohwerte.

V7-Felder bleiben vorerst fuer alte APKs und kompatible Screenpfade erhalten. Neue Screens duerfen daraus keine widerspruechliche Produktwahrheit ableiten, wenn `truth` vorhanden ist.

Der Server waehlt heutige Recovery-, Check-in- und Decision-Daten exakt nach `date_key`. Health Sync berechnet den Zieltag mit `currentHealthSyncDayKey(timeZone, now)` aus dem aktuellen lokalen Zeitpunkt und nicht aus dem neuesten historischen Upload-Record. Der zentrale `DayContext` bindet day-bound Requests an die Nutzerzeitzone; Vienna/UTC, DST, Mitternacht und Timezone-Change sind automatisiert getestet. Stable Native-CORS akzeptiert `X-Kryvio-Timezone`; der authentifizierte Samsung-Smoke in `Europe/Istanbul` ist belegt. Die authentifizierte Vienna-/UTC-Matrix und physische Mitternachtsabnahme mit kontrolliertem QA-Datensatz bleiben offen.

AI bleibt Erklaerungsschicht. Readiness, Nahrwerte, Entitlements, Health-Signalstatus und Empfehlungsauswahl werden deterministisch beziehungsweise serverseitig validiert.

## Readiness-Anzeigevertrag

- Ein sichtbarer Score stammt ausschliesslich aus einem realen `recovery_daily_states.readiness`-Wert.
- Eine gespeicherte Spanne ist Unsicherheit und wird niemals zu einem Mittelpunkt-Score umgerechnet.
- Range-only erzeugt keinen Analytics-Trendpunkt.
- Trend wird nur aus realem aktuellem und realem vorherigem Score abgeleitet.
- Today, Recovery, Morning Briefing, Evidence und Coach Preview verwenden dasselbe zentrale Meter-View-Model.
- Missing, stale und offline-cache bleiben als solche sichtbar; keine Null oder Aktualitaet wird erfunden.

## Offene Abnahme

Die automatisierten Vertrage bestehen. Morning-Briefing-Receipts sind accountgebunden und enthalten nur Day Key, Recommendation-/Briefing-Version sowie Zeitpunkte; keine Healthwerte oder Recommendation-Texte. Today und Recovery teilen Recommendation, Evidence, Readiness und Confidence aus demselben Snapshot.

Vor externer Multi-Account-Beta fehlen weiterhin ein physischer Zwei-Account-Test, Notification-Cleanup, Offline-Retry und Account-Delete mit dedizierten QA-Konten. Vor einer breiteren Produktabnahme fehlen ausserdem persistierende Live-Replan-E2E, vollstaendige Locale-Runtime-Abnahme und der physische Day-Key-Wechsel.

## Coach Trust Contract 2026-07-22

Coach ist keine zweite Quelle fuer Product Truth. Web und Android bauen den
Coach aus demselben `BootstrapPayloadV8.truth` und
`DailyIntelligenceViewModel`, die Today und Recovery verwenden.

- Recommendation ID, Version, Titel und Grund bleiben zusammen.
- Readiness wird nicht im Coach neu berechnet.
- Eine Range wird nicht zu einem Score gemittelt.
- Sichtbare Confidence stammt ausschliesslich aus canonical Evidence und bleibt
  `low`, `medium` oder `high`.
- Provider-Confidence bleibt Teil des unveraenderten Transportvertrags, wird
  aber nicht als konkurrierender UI-Status gerendert.
- Missing und stale Signale bleiben in Evidence sichtbar.
- Eine bestaetigbare Action wird nur gezeigt, wenn ihre Route zur aktuellen
  canonical Recommendation-Kategorie passt.
- Kein Fehler-, Offline- oder Timeoutpfad veraendert Nutzerdaten.

## Devices Health Trust Presentation 2026-07-22

Die Devices-Praesentation trennt jetzt verbindlich:

1. erteilte Berechtigungen,
2. vorhandene Signalwerte,
3. aktuelle Signalwerte,
4. in der aktuellen canonical Recommendation verwendete Evidence,
5. letzten Sync,
6. Freshness je Signal.

Permission Coverage wird nicht als Data Coverage bezeichnet. Ein null-Wert bleibt null und wird nicht zu `0`. Stale und Missing bleiben pro Signal sichtbar; ein globaler Sync-Erfolg kann diese Zustaende nicht ueberschreiben. `used by Kryvio` wird nicht aus Availability abgeleitet, sondern ausschliesslich aus `ProductTruthSnapshot.recommendation.evidence`. Unbekannte technische Source IDs werden nicht angezeigt. Repair Actions verwenden vorhandene `HealthSignalState.repairAction`-Werte; es wurde keine neue Health- oder Permission-Logik eingefuehrt.

## Decision-scoped Confidence Contract 2026-07-23

Sichtbare Confidence beschreibt ausschliesslich die Sicherheit der konkreten
canonical Recommendation. Sie ist keine globale Aussage ueber Health,
Recovery, Signalabdeckung oder den gesamten Accountzustand.

- Recommendation-Titel, ID, Version und Confidence stammen aus demselben
  `ProductTruthSnapshot.recommendation`.
- `Fuer diese Empfehlung verwendet` bildet ausschliesslich
  `recommendation.evidence` ab.
- `Fehlende Daten fuer diese Empfehlung` bildet ausschliesslich
  `recommendation.missingSignals` ab.
- Verfuegbare, aber nicht verwendete Daten duerfen nur aus den vorhandenen
  Product-Truth-Signalen stammen. Die Presentation begrenzt diese ruhige
  Zusatzgruppe auf aktuelle oder veraltete Signale, die weder verwendet noch
  als fehlend markiert sind.
- Eine fehlende HRV wird bei einer Proteinempfehlung nicht als relevante
  Recommendation-Luecke dargestellt, wenn sie nicht Teil der canonical
  Evidence oder Missing Signals ist.
- Die UI berechnet weder aus Signalanzahl noch aus Availability eine neue
  Confidence. Erlaubt bleiben ausschliesslich `low`, `medium` und `high`; ein
  Prozentwert ist ausgeschlossen.
- Ein Readiness-only-Recovery-Fallback ohne passende canonical Recommendation
  zeigt keine Recommendation-Confidence.

Today, Recovery und Coach verwenden dieselbe gemeinsame
`RecommendationEvidenceSummary`. Globale Permission-, Availability- und
Coverage-Diagnostik bleibt im Devices- beziehungsweise Data-Basis-Kontext und
wird nicht als Recommendation-Confidence umgedeutet.

## Golden-Path-Durability-Ergaenzung

### Workout

- Eine Session besitzt eine stabile Client-/Server-ID und eine
  Idempotency-/Request-ID.
- Jede Draft-, Pause- und Finish-Mutation traegt einen geordneten
  `mutationCreatedAt`-Zeitpunkt.
- Gleiche Mutationen werden als Replay gelesen; aeltere Mutationen duerfen
  neuere Daten nicht ueberschreiben.
- Completion ist terminal. Double Finish erzeugt weder eine zweite Session
  noch einen zweiten Live Replan.
- Eine queued Completion darf nicht durch einen spaeter eintreffenden alten
  Active-Draft ersetzt werden.
- Der partielle Unique Index in
  `20260727102000_workout_session_durability.sql` begrenzt aktive/pausierte
  Sessions auf eine pro User.

Die Migration ist auf dem isolierten Preview-Projekt angewendet. One-Live-
Session-Guard und A/B-Isolation sind remote bestanden. Start, Pause, Process
Death, Restore, weiterer Set-Write, terminales Finish und History sind
zusaetzlich physisch auf dem Samsung belegt.

### Coach Actions

- Proposal und Resolve referenzieren dieselbe canonical Recommendation-ID und
  -Version.
- Der Server prueft Account, Recommendation-Aktualitaet und Replay vor einer
  Aufloesung.
- Die UI zeigt den gespeicherten Before-/After-Diff vor der Bestaetigung.
- Eine stale Action wird nicht lokal ueberschrieben oder auf eine neue
  Recommendation umgedeutet.

Der aktuelle produktive Coach erzeugt keine mutierende Action. Navigation und
Check-in sind keine Persistenzmutation. Der Apply-/Reload-Golden-Path bleibt
deshalb offen.

### Onboarding

- Draft und Schritt werden in einem accountgebundenen Snapshot gespeichert.
- Ein Locale-Wechsel veraendert keine Nutzereingaben.
- Completion verwendet den bestehenden serverseitigen, idempotenten
  Starterplan-Vertrag.

### Privacy

- Export liest jede nutzerbezogene Tabelle mit expliziter User-ID.
- Secrets und Tokenfelder werden redigiert.
- Privacy Export und Account Delete bleiben unabhaengig vom Plan erreichbar.
- Delete bleibt Reauth- und Bestaetigungs-geschuetzt.

### Evidenzgrenze

Automatisierte Isolation wurde um physische QA-A/B-Evidenz ergaenzt. Die
ignorierte Secret-Quelle war vollstaendig, und der konfigurierte Ref stimmte
vor Remote-Phasen mit `KRYVIO_EXPECTED_PREVIEW_PROJECT_REF`, CLI, Web, Mobile
QA und Auth ueberein. Logout A -> Login B zeigte keinen alten Accountinhalt;
Privacy Export A/B blieb getrennt. Mutierendes Offline Queue Replay ueber
einen Accountwechsel ist weiterhin nur automatisiert belegt.

## Preview-Mutation-Gate - 2026-07-27

Eine Remote-Mutation benoetigt vor dem ersten Request vier identische
Zielsignale: erwarteter Preview-Ref aus lokaler ignorierter QA-Konfiguration,
App-Supabase-Ref, CLI-Link und Auth-Projekt. Fehlt der erwartete Wert oder
weicht ein Signal ab, bleibt die Mutation geschlossen blockiert. Ein
gleichlautender App-/CLI-Ref allein beweist keine Preview.

Der erwartete Preview-Ref war vorhanden und stimmte mit allen Zielsignalen
ueberein. Remote wurden ausschliesslich genehmigte Preview-Migrationen,
synthetische Golden-Path-Daten und Privacy-Exporte verwendet. Production,
private Konten, Account Delete, Billing und Store blieben unangetastet.

## Golden-Path Data Trust - 2026-07-27

- Nutrition und Barcode verwenden serverseitige IDs, Client Mutation IDs und
  Idempotency Keys. Gleiche Request-Wiederholungen erzeugten keinen zweiten
  Datensatz.
- Food Scan speicherte nach Provider-503 keine Mahlzeit und behauptete keinen
  lokalen Erfolg.
- Workout-Completion blieb terminal; stale Writes wurden abgewiesen und
  Process-Death-Restore erhielt den letzten bestaetigten Set-Wert.
- Offline Cached Today zeigte den letzten accountgebundenen Snapshot mit
  Freshness-/Offline-Zustand; die Session blieb bei Datenfehler gueltig.
- A/B-Sichtbarkeit, RLS und Export-Scope sind belegt. Mutierendes Offline
  Replay bleibt als separates Account-Isolations-Gate offen.
- Keine E-Mail, kein Passwort, Token, Service Key, voller Project Ref oder
  persoenliche Health-/Meal-Daten wurden protokolliert.

## Generated Coach Trust Boundary - 2026-08-13

- The client sends a freshness reference, not authoritative health or plan
  data.
- The server reloads Product Truth for the authenticated account and current
  environment using one request clock.
- Decision, readiness, missing-evidence and workout state must match the
  canonical snapshot before generation.
- A second canonical load prevents an answer from crossing a Product Truth
  version change.
- Provider output is strict, semantically verified and never authorizes a
  write.
- Unsupported claims are discarded; one bounded regeneration is followed by a
  deterministic canonical fallback.
- Raw questions, Product Truth and provider answers are absent from public
  evidence and production logging in this path.
- Synthetic Preview proposals created during the bounded verification were
  deleted by exact run-created ID; no account was deleted.

Automated and clean-chain gates pass. Public generated-answer approval remains
separate and is currently denied because the bounded live matrix did not pass
all five question-specific checks.
