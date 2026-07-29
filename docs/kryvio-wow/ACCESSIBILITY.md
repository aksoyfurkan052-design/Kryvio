# Kryvio - Accessibility Contract

Stand: 2026-07-26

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

## Devices Health Trust 2026-07-22

- Der Screen besitzt eine zusammengefasste Screenreader-Beschreibung fuer Provider, Connection, Permissions, Availability, Current Data, Decision Evidence, Needs Attention und Last Sync.
- Jede Signalzeile nennt Signal, Wert oder Missing-State, Freshness, Permission, Decision-Verwendung und lokalisierte Quelle als Text; Farbe ist nie alleiniger Status.
- Sync-Aenderungen verwenden genau eine `polite` Live-Region. Busy-Aktionen sind gesperrt und mit `aria-busy` markiert.
- Repair Actions enthalten den Signalnamen und besitzen ueber das zentrale Control-Token mindestens 48 dp Hoehe.
- Responsive Reflow fuer kleine Breiten und lange DE-/EN-/TR-Texte ist automatisiert belegt. TalkBack, Font Scale 1.3/1.5 und Android Back bleiben ohne verbundenes Samsung physisch offen.

## Offline- und Fehlerzustaende 2026-07-22

- Cold States verwenden einen benannten Heading-Bezug und eine beschreibende `aria-describedby`-Verknuepfung.
- Retry wird bei laufender Anfrage deaktiviert, setzt `aria-busy` und kuendigt den Busy-State einmalig in einer `polite` Live-Region an.
- Die dominante Aktion besitzt im Cold State 56 px, auf geringer Hoehe mindestens 48 px; Accountwechsel bleibt tertiaer, aber mindestens 48 px bedienbar.
- Der erste Cold-State-Fokus liegt auf Retry. Gecachte Inline-Hinweise uebernehmen den Fokus nicht und ersetzen den sichtbaren Inhalt nicht.
- Offline, Timeout, Datenfehler, Auth-Fehler und Reconnect werden durch Text und Icon unterschieden; Farbe ist nie das einzige Signal.
- 360, 390 und 412 CSS px, 360 x 568, Schriftfaktor 1.5 und Reduced Motion sind gerendert ohne horizontalen Overflow belegt.
- TalkBack, physische Fokusreihenfolge, Rotation und echter Reconnect bleiben offen, bis das Samsung wieder verbunden ist.

## Membership accessibility 2026-07-26

- Der Plan Selector verwendet `tablist`, `tab`, `aria-selected`, eindeutige
  Current-Texte und genau einen zugeordneten `tabpanel`. Roving `tabIndex`,
  Pfeiltasten sowie Home/Ende steuern Auswahl und Fokus gemeinsam.
- Planunterschiede werden durch Planname, Nutzenversprechen, Iconform,
  Statuscopy und Capability-Text vermittelt; Farbe ist zusaetzlich.
- Der gesamte Selector ist bei normaler Schrift rund 74 CSS px hoch; die
  einzelnen Tabs sind rund 66 CSS px hoch und damit deutlich groesser als das
  verbindliche 48-dp-Touchziel. Alle Account-, Fair-Use-, Legal- und
  Gate-Aktionen behalten ebenfalls mindestens 48 dp.
- Zentrale Vorteile verwenden `overflow-wrap` und keine Ellipsis. Font Scale
  1.3 und 1.5 blieben bei 360, 390 und 412 CSS px ohne horizontalen Overflow.
- Providerpreis, Subscription-Status, Selected und Current sind als Text
  vorhanden. Restore-Status verwendet eine polite Live-Region.
- CDP-`elementsFromPoint` bestaetigte echte Controls ueber allen sichtbaren
  dekorativen Membership-Layern.
- Auf dem Samsung SM-S931B blieben Planwahl, Fair Use, Manage Subscription,
  Restore Purchases und Android Back bedienbar. Font Scale 1.3/1.5 sowie
  deaktivierte Systemanimationen wurden physisch geprueft; danach wurden
  Schriftfaktor und Animationsskalen auf 1.0 beziehungsweise 0.5
  zurueckgesetzt.
- Reduced Motion zeigte bereits in der 80-ms-Aufnahme nur den neuen Hero, ohne
  leeren Zwischenzustand. Farbe, Glow und Gradient waren keine
  Eingabevoraussetzung und blockierten keinen physischen Hit-Test.
- Die physische TalkBack-Lesereihenfolge bleibt fuer Membership offen.
