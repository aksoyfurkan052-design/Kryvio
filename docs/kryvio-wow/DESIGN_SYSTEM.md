# Kryvio - Design System Contract

Stand: 2026-07-20

## Richtung

Kryvio verwendet dunkle Graphit-Surfaces, neutrale Typografie und kontrolliertes Cyan. Gold bleibt Ultra vorbehalten. Statusfarben kommunizieren ausschliesslich Status. Glows, dekorative Verlaeufe, Emoji-Icons und unnoetige Kartenverschachtelung sind ausgeschlossen.

## Semantische Rollen

- Background: base, subtle
- Surface: primary, secondary, elevated, interactive, selected
- Border: subtle, standard, focus
- Text: primary, secondary, tertiary, disabled
- Accent: primary, primary-muted, ultra, ultra-muted
- Status: success, warning, error, info
- Data: sleep, recovery, nutrition, training, weight, activity

Spacing, Typografie, Radien und Motion werden ueber zentrale Tokens bezogen. Dynamische Werte verwenden tabellarische Ziffern. Touch-Ziele sind mindestens 48 dp. Reduced Motion deaktiviert nicht notwendige Bewegung.

## Komponentenregeln

- Pro Screen hoechstens eine dominante Hauptaktion.
- Zahlen dominieren ihre Container.
- Abstand und Typografie strukturieren zuerst; Borders erst bei funktionaler Abgrenzung.
- Nicht jede Section und nicht jede Metrik bekommt eine eigene Card.
- Loading, Empty, Error, Offline, Disabled und Focus sind Teil jedes Kernbausteins.

## Part-4-Implementierung

`packages/product-ui/src/tokens.css` ist die gemeinsame semantische Quelle fuer Web und Android. Die Part-4-Schicht ergaenzt Background-, Surface-, Text-, Accent-, Status-, Daten-, Fokus-, Disabled-, Spacing-, Radius-, Elevation-, Typografie-, Safe-Area- und Motion-Rollen. Alte Aliase bleiben nur dort bestehen, wo noch nicht migrierte Fachscreens sie benoetigen.

Gemeinsame Bausteine:

- `RootScaffold`, `DetailScaffold`, `RootTopBar`, `DetailTopBar` und `BottomNavigation`;
- `HeroSurface`, `MetricRow`, `IntelligenceMarker`, Plan- und Status-Badges;
- Primary-, Secondary-, Tertiary- und Compact-Actions;
- Skeleton, Loading, Empty, Error und Offline;
- `AppSheet`, `AppModal`, `FullscreenFlow`, `ConfirmationDialog`, `LoadingOverlay` und `ErrorDialog`;
- `AccessibleChartSummary` fuer Canvas-basierte Trends.

Web- und Native-Shell verwenden diese Bausteine. Alle migrierten Controls besitzen mindestens 48 dp, Root- und Detail-Navigation sind visuell getrennt und `prefers-reduced-motion` deaktiviert nicht notwendige Bewegung. Typografische Rollen verwenden feste mobile Groessen mit kontrollierten Desktop-Stufen; Schriftgroessen skalieren nicht mit der Viewportbreite.

## Status

Die gemeinsame Foundation ist implementiert, automatisiert geprueft und auf dem Samsung fuer Root-Navigation, Overlays, Android Back, Schriftfaktor 1.3/1.5 und Reduced Motion abgenommen. Fachscreens verwenden fuer ihre noch nicht migrierten Detailbereiche weiterhin kompatible Alt-Tokens. Der komplette Border-, Icon- und Screen-Hardcode-Audit sowie eine app-weite TalkBack- und Grossschriftabnahme bleiben fuer die jeweiligen Produktphasen offen.

## Premium Refinement 2026-07-21

Der aktuelle Pass setzt die Foundation als sichtbare Produktregel durch:

- eine ungeframte Hauptaussage statt einer Mega-Card auf Today und Recovery;
- Zahlen und Restwerte vor dekorativen Containern;
- kompakte Rows fuer Tagesplan, Health-Quellen, Mahlzeiten, Supplements, Account und Settings;
- maximal eine sichtbare Hauptmetrik im Analytics-Einstieg, weitere Daten hinter Disclosure;
- ein gemeinsames Metric-first-Header-Muster fuer Nutrition, Training, Coach und Devices;
- Skeleton, Empty, Error und Retry ohne uebergrosse Fehler-Heroes;
- feste responsive Typografie und keine viewportabhaengige Font-Skalierung;
- zentrale Reduced-Motion-Regeln ohne laufende Animation im getesteten Demo-Zustand.

Bestehende Alt-Tokens bleiben nur als Kompatibilitaet fuer nicht migrierte Details. Neue Screen-Regeln nutzen die semantischen Product-UI-Tokens. Hartcodierte Tailwind-Farben in der oeffentlichen Demo sind als eigener Marketing-/QA-Scope dokumentiert und nicht die Quelle fuer App-Surfaces.

## Membership plan identities 2026-07-26

Die gemeinsame Product-UI-Foundation besitzt jetzt semantische Membership-
Rollen fuer Free, Pro, Ultra, Selected und Current. Konkrete Werte liegen nur
in `packages/product-ui/src/tokens.css`.

- Free: neutrales Graphit, Off-White und graublauer Marker; keine Glow-Motion.
- Pro: kontrolliertes Violett (`#8b5cf6`) mit hellerem Sekundaerakzent
  (`#a78bfa`), getoenter Titan-Surface und duennem Lichtsaum.
- Ultra: Kryvio-Cyan (`#22d3ee`) mit eisigem Sekundaerakzent (`#67e8f9`),
  praeziser Kante und kleiner verbundener Intelligence-Signatur.
- Farbe ist nie das einzige Signal: Planname, Untertitel, Iconform, Current-Text
  und `aria-selected` bleiben erhalten.
- Auf Mobile sind nicht drei grosse Cards gleichzeitig sichtbar. Ein
  Drei-Segment-Selector steuert atomar genau einen Plan-Hero.
- Der Aufgabenvergleich verwendet Disclosure fuer Tracking, Analytics, Coach,
  Anpassung und Vorbereitung statt einer permanenten Textwand.
- Kontextuelle Pro- und Ultra-Gates verwenden dieselben Plan-Tokens und keine
  separate Paywall-Designsprache.
