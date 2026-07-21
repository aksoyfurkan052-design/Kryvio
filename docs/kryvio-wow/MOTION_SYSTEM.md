# Kryvio - Motion und Haptics

Stand: 2026-07-20

## Motion-Tokens

- `interaction.fast`: 160 ms fuer Pressed- und Fokuswechsel.
- `transition.standard`: 200 ms fuer Root- und Detailwechsel.
- `transition.emphasized`: 220 ms fuer sichtbare Zustandsaenderungen.
- `sheet.spring`: 240 ms fuer Sheets und Modals.
- `counter.standard`: 200 ms fuer bestaetigte Kennzahlanpassungen.

Die gemeinsame CSS-Foundation verwendet nur Transform und Opacity fuer Bewegung. Dauerhafte Pulse, dekorative Glows und Layout-Animationen sind ausgeschlossen.

## Pressed State

Interaktive Controls skalieren kurz auf `0.97` und kehren mit einer gedaempften Kurve zurueck. Disabled Controls bewegen sich nicht.

## Reduced Motion

`prefers-reduced-motion: reduce` setzt Bewegungsdauer auf nahezu null, entfernt Transform-Animationen und ersetzt animierte Skeletons durch statische Flaechen. Inhalt und Bedienung bleiben identisch.

## Haptics

`mobile/src/haptics.ts` stellt ausschliesslich semantische Muster bereit:

- `selection`: Auswahl einer Body-Region;
- `success`: bestaetigter Scan oder erfolgreicher Abschluss;
- `warning`: sicherheitsrelevante oder fehlgeschlagene Aktion.

Tabs und Scrollen erzeugen keine Haptics. Im Web und bei fehlender nativer Unterstuetzung bleibt die Funktion ein sicherer No-op.

## Teil-5-Anwendung

- Morning Briefing verwendet keine kuenstliche Mindestdauer und keine Fake-Prozentwerte.
- Ein Plan- oder Recommendation-Update darf genau einen kurzen Opacity-/Transform-Impuls ausloesen.
- Prepared Activity bewegt sich nur beim erstmaligen Erscheinen eines echten Ereignisses.
- Cached, stale, offline und error veraendern keine fachlichen Werte durch Animation.
- Unter Reduced Motion erscheinen Briefing, Plan Update und Evidence direkt beziehungsweise mit nahezu null Dauer.

## Readiness Meter

- Der Briefing-Reveal startet nur fuer einen aktuellen, verfuegbaren Zustand und besitzt keine kuenstliche Mindestdauer.
- Stale und unavailable werden statisch dargestellt.
- Ein Update-Impuls ist nur ueber einen expliziten, echten Recommendation-/Plan-Update-Zustand erlaubt; der Meter setzt ihn nicht selbst.
- Range, Score und Previous-Marker animieren ausschliesslich ueber Transform/Opacity.
- `prefers-reduced-motion` entfernt Reveal und Update vollstaendig.
