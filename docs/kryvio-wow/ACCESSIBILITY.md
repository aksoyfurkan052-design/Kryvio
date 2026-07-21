# Kryvio - Accessibility Contract

Stand: 2026-07-21

## Verbindliche Grundlage

- Interaktive Ziele sind mindestens 48 dp gross.
- Fokus bleibt sichtbar und folgt der visuellen Reihenfolge.
- Farbe ist nie das einzige Statussignal.
- Dynamische Kennzahlen verwenden tabellarische Ziffern.
- Root- und Detail-Topbars besitzen benannte Aktionen.
- Sheets und Modals sperren den Hintergrund, halten den Fokus im Overlay und stellen ihn nach dem Schliessen wieder her.
- Android Back und Escape schliessen zuerst das oberste Overlay.
- `prefers-reduced-motion` entfernt nicht notwendige Bewegung und Zaehlanimationen.

## Implementierte Bausteine

- `RootScaffold`, `DetailScaffold`, `RootTopBar`, `DetailTopBar` und `BottomNavigation` liefern gemeinsame Landmarken und Aktionsnamen.
- `AppSheet`, `AppModal`, `FullscreenFlow`, `ConfirmationDialog`, `LoadingOverlay` und `ErrorDialog` teilen Fokus- und Schliessverhalten.
- `AccessibleChartSummary` ergaenzt Canvas-Diagramme um eine textuelle Zusammenfassung.
- Der Body Check-in behaelt neben der visuellen Koerperkarte eine vollstaendige textuelle Regionsauswahl.
- Skeletons und Statusansichten verwenden semantische Rollen statt rein visueller Animation.

## Schrift und kleine Displays

Das Token-System begrenzt keine Systemschrift. Titel duerfen umbrechen, Werte muessen in ihrem Container bleiben und fixe Navigation reserviert Safe-Area-Platz. Schriftgroessen verwenden keine Viewport-Skalierung. Today und die gemeinsame Root-Navigation wurden auf dem Samsung bei Schriftfaktor `1.3` und `1.5` abgenommen; 360, 390 und 412 px bleiben die verbindlichen Layout-Breiten fuer die folgenden Screen-Phasen.

## Teil-5-Vertrag

- Morning Briefing ist jederzeit ueberspringbar und sperrt den App-Zugang nicht.
- Decision Hero, Readiness und Signal-Reparaturaktionen besitzen zusammengesetzte, konkrete Screenreader-Namen.
- `PlanUpdatedNotice` behaelt seine Button-Semantik; eine getrennte `aria-live=polite`-Statusregion kuendigt nur echte Aktualisierungen einmalig an.
- Evidence Sheet verwendet die gemeinsame Overlay-Fokusverwaltung.
- Confidence und Signalstatus werden als Text, nie nur als Farbe, dargestellt.
- Reduced Motion entfernt Briefing-Sequenz und Lichtimpuls, ohne Information zu verlieren.

## Readiness Meter

- Der visuelle Bogen besitzt eine vollstaendige textuelle Screenreader-Zusammenfassung.
- Status, Score, Range, Confidence, Freshness und fehlende Signale sind nicht nur ueber Farbe erkennbar.
- Range-only wird sprachlich als moeglicher Bereich und nicht als einzelner Score ausgegeben.
- Stale und unavailable werden nicht animiert.
- Die neue Meter-Semantik ist automatisiert belegt; TalkBack und Schriftfaktor 1.3/1.5 auf dem neuen APK-Artefakt bleiben bis zur erneuten Geraeteverbindung offen.

## Offene Abnahme

- TalkBack-Lesereihenfolge auf allen fuenf Root-Screens.
- Morning Briefing und Today sind gegen Stable Production physisch erreichbar. Offen bleiben die finale Reparatur-APK, TalkBack, Recovery/Evidence, Fokuswiederherstellung sowie Schriftfaktor 1.3/1.5 und Reduced Motion fuer die neuen Teil-5-Komponenten.
- Vollstaendige Bedienung von Body Map, Scanner, Check-in und Quick Add ohne visuelle Orientierung.
- Grossschrift und Tastatur auf allen mutierenden Flows ausserhalb des bereits geprueften Today-/Foundation-Pfads.
- Kontrastmessung der finalen Screens nach dem visuellen Part-4-Pass.
