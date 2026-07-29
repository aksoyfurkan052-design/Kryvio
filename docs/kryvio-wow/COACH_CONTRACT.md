# Kryvio Coach Contract

Stand: 2026-07-22

## Zweck

Der Coach ist eine Erklaerungs- und Aktionsebene ueber derselben taeglichen
Produktwahrheit, die Today und Recovery verwenden. Er ist keine zweite
Recommendation Engine und berechnet weder Readiness noch Confidence im Client.

## Canonical Source

Web und Android bilden den Coach-Zustand in dieser Reihenfolge:

1. `BootstrapPayloadV8.truth`
2. `buildDailyIntelligenceView(...)`
3. `buildCoachExperienceView(...)`
4. gemeinsame Coach-Presentation-Komponenten

`CoachExperienceViewModel` uebernimmt die vorhandenen Objekte fuer:

- `decision`, einschliesslich Recommendation ID und Version;
- `readiness`, einschliesslich meaning-first Status, echtem Score oder Range;
- `evidence`, einschliesslich fehlender und veralteter Signale;
- die erste bereits vorhandene offene Tagesplan-Aufgabe.

Der Adapter veraendert diese Objekte nicht. Damit koennen Today, Recovery und
Coach keine voneinander abweichenden IDs, Readiness-Werte oder Confidence-Bands
darstellen, solange sie denselben Bootstrap-Snapshot verwenden.

## Darstellung

Coach Home folgt dieser Hierarchie:

1. aktuelle Tagesentscheidung;
2. kompakter Readiness-Status;
3. eine bereits vorhandene offene Aufgabe;
4. Quick Questions;
5. Conversation.

Readiness ist meaning-first. Eine Range ohne serverseitigen Score bleibt eine
Range; es wird kein Mittelpunkt als Score erzeugt. Confidence erscheint nur als
`low`, `medium` oder `high` aus canonical Evidence. Die numerische Confidence
des unveraenderten Provider-Vertrags wird nicht als zweite UI-Wahrheit gerendert.

Eine strukturierte Antwort zeigt zuerst:

- direkte Antwort;
- wichtigsten canonical Grund;
- Evidence und fehlende Daten hinter Disclosure;
- canonical Confidence;
- bestaetigbare, zur aktuellen Recommendation passende Aktionen.

## Quick Questions und Requests

- Ein Tap sendet eine Quick Question direkt.
- Ein synchroner Request-Ref sperrt Doppeltaps vor dem ersten React-Render.
- Es gibt keine kuenstliche Verzoegerung und keinen Fake-Fortschritt.
- Waehrend einer echten Anfrage bleibt der Tageskontext sichtbar.
- Timeout, Offline und Providerfehler besitzen einen Retry mit dem letzten
  unveraenderten Prompt.
- Fehler veraendern keine Nutzerdaten.

## Coach Actions

Der vorhandene Serververtrag bleibt unveraendert. Presentation zeigt nur
Action-Routen, deren Bereich zur aktuellen canonical Decision passt. Eine
Aenderung wird weiterhin erst nach ausdruecklicher Bestaetigung ueber den
vorhandenen Resolve-Endpunkt ausgefuehrt.

## Accessibility und Motion

- Quick Questions und Action Buttons besitzen native Button-Semantik und
  Disabled-Zustaende.
- Der echte Processing-State verwendet eine einmalige polite Live Region.
- Evidence verwendet ein fokussierbares natives Disclosure.
- Die vorhandene Reduced-Motion-Regel entfernt nicht notwendige Animationen.
- Web und Android verwenden dieselbe DE-/EN-/TR-Copy.
- Android Back schliesst weiterhin zuerst Coach-Foto-Picker oder Review-Sheet.

## Verifikation

Automatisiert bestanden:

- gleiche Decision-Objektidentitaet und Recommendation ID/Version;
- gleiche Readiness- und Evidence-Objekte;
- Range-only ohne erzeugten Score;
- Missing HRV und stale Signale bleiben sichtbar;
- genau eine canonical Confidence-Darstellung;
- Direct Send und synchroner Double-Tap-Schutz;
- Offline, Error und Retry;
- Android-Back-Vertrag;
- DE, EN und TR.

Der Pass veraendert Product Truth, Recommendation Ranking, Readiness,
Confidence, Entitlements und Provider-/API-Vertraege nicht.

## Offene reale Abnahme

- Das am 2026-07-22 erzeugte Android-Debug-Artefakt ist lokal gebaut, aber laut
  Nutzer ist kein Samsung angeschlossen. Installation, Coach Home, echte
  strukturierte Antwort, Hardware Back, Font Scale 1.3/1.5 und Reduced Motion
  bleiben deshalb physisch offen.
- Die lokale App antwortet auf Port 3105. Die ChatGPT-Chrome-Erweiterung war in
  dieser Sitzung nach einem Wiederholungsversuch nicht erreichbar. Authentifizierte
  Coach-Home- und Antwort-Screenshots wurden deshalb nicht vorgetaeuscht.
- Ein realer bestaetigter Coach-Action-E2E bis Persistenz, Reload und optionales
  Undo bleibt Teil des Teil-9-Golden-Paths.
