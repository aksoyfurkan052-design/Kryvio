# Kryvio - Data Trust Contract

Stand: 2026-07-21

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
