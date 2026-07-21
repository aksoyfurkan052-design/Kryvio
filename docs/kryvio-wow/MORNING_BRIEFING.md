# Kryvio - Morning Briefing Contract

Stand: 2026-07-21

## Zweck

Das Morning Briefing ist die einmalige, schnelle Tageseroeffnung. Es erklaert die bereits geladene Product Truth und fuehrt zu genau einer priorisierten Aktion. Es ist weder ein Chatbot noch ein kuenstlicher Analyseprozess.

## Datenquelle

- `BootstrapPayloadV8.truth` ist die einzige fachliche Quelle.
- Recommendation, Readiness, Evidence, Confidence und fehlende Signale kommen aus `buildDailyIntelligenceView`.
- Die UI berechnet weder Readiness noch Recommendation Ranking neu.
- Preparation Steps werden ausschliesslich aus nachweisbaren geladenen oder aktualisierten Zustaenden erzeugt.

## Trigger

Das Briefing darf erscheinen:

1. beim ersten sinnvollen Oeffnen des lokalen Tages;
2. nach einem Morning-Briefing-Deep-Link;
3. bei ausdruecklichem Oeffnen;
4. bei einer neuen, noch nicht gesehenen Recommendation-Version mit echter Prepared Activity.

Es erscheint nicht bei jedem Tabwechsel oder kurzen Foreground-Wechsel und nicht waehrend aktivem Workout, Kamera, Scanner oder blockierendem Overlay. Es ist immer ueberspringbar.

## Persistenz

Web und Android speichern accountgebunden:

- lokalen Day Key;
- Recommendation ID beziehungsweise Version;
- Briefing-Version;
- `viewedAt`;
- `skippedAt`;
- eine quittierte optionale Frage.

Der Day Key kommt aus dem zentralen `DayContext`. Ein Accountwechsel kann keinen Briefing-Status eines anderen Accounts uebernehmen.

## Inhalt

- zeitabhaengige Begruessung aus zentraler DE-/EN-/TR-Copy;
- nur reale Preparation Steps;
- maximal eine optionale subjektive Frage;
- genau eine Decision und eine visuell dominante Aktion;
- optional `Warum?`, wenn echte Evidence vorhanden ist;
- keine Fake-Prozentwerte und kein kuenstliches Delay.

Das Briefing verwendet dieselbe Readiness-Meter-View wie Today und Recovery. Ein kurzer Reveal ist nur fuer einen aktuellen verfuegbaren Zustand erlaubt; stale, unavailable und Reduced Motion bleiben statisch. Eine Range wird nie als Mittelpunkt-Score praesentiert.

## Planverhalten

- Free erhaelt eine ehrliche Basiseroeffnung ohne erfundene Ultra-Aktivitaet.
- Pro erhaelt Tracking-Status, Tagesplan und Recovery-Bedeutung entsprechend den vorhandenen Capabilities.
- Ultra erhaelt Cross-Domain-Decision, Why-Today-Evidence und echte vorbereitete Aktivitaet, sofern vorhanden.

Planchecks liegen in der zentralen Capability-Schicht und nicht in den Darstellungskomponenten.

## Zustaende und Bedienung

- Cached Product Truth bleibt bei Offline- oder Refresh-Fehler sichtbar und wird als nicht aktuell markiert.
- Skip blockiert den App-Zugang nie.
- Reduced Motion entfernt die Sequenzbewegung, nicht den Inhalt.
- Ein echter Abschluss kann einmalig semantisch angekuendigt werden; es gibt keine dauerhaft aktive Live Region.
- Analytics sendet nur Eventtyp, generische Kategorie, Capability-Gruppe, Build, Locale und Erfolg/Fehler, niemals Recommendation-Text oder Healthwerte.

## Implementierung

- `packages/product-ui/src/daily-intelligence.ts`
- `packages/product-ui/src/daily-experience.tsx`
- `packages/product-ui/src/daily-copy.ts`
- `lib/morningBriefing.ts`
- `mobile/src/briefingStorage.ts`
- `components/screens/DashboardScreen.tsx`
- `mobile/src/App.tsx`

## Abnahme

Stable Production akzeptiert den nativen Timezone-Vertrag. Das Briefing wurde auf Samsung ohne Client-Wrapper mit korrekter Tageszeit, Nutzername, ausschliesslich echten Preparation Steps, maximal einer Frage, Skip, Decision und Primary Action belegt. Die Abnahme deckte einen falschen Reopen nach Skip auf: ein nur neu erzeugter `weekly_review`-Zeitstempel galt als signifikante neue Vorbereitung. `PreparedActivityViewModel.reopensBriefing` begrenzt den Trigger nun auf echte Recommendation-/Plan-Aenderungen. Die Reparatur-APK blieb nach echtem Skip und Cold Relaunch ueber 25 Sekunden auf Today; das explizite Briefing blieb weiterhin erreichbar. Notification-Einstieg, TalkBack, Schriftfaktor 1.5 und eine neue Reduced-Motion-Abnahme bleiben offen.
