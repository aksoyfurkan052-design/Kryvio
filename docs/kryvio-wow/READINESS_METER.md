# Kryvio Readiness Meter Contract

Stand: 2026-07-21

## Zweck

Der Readiness Meter visualisiert die bestehende serverseitige Recovery-Einschaetzung. Er ist keine zweite Berechnungsschicht und erzeugt weder einen Score noch einen Trend aus einer Spanne.

Verbindliche Reihenfolge:

1. Bedeutung;
2. heutige Empfehlung;
3. Score nur bei realem `recovery_daily_states.readiness`;
4. moeglicher Bereich als Unsicherheit;
5. Datenbasis, Confidence und fehlende Signale hinter progressive Disclosure.

## Authoritative Data Contract

- `BootstrapPayloadV8.truth.readiness` bleibt die fachliche Quelle.
- `ReadinessView.scoreSource` ist ausschliesslich `recovery_state` oder `missing`.
- Eine Spanne `low-high` wird niemals zu einem Mittelpunkt-Score verdichtet.
- Analytics-Trends verwenden ausschliesslich reale gespeicherte Readiness-Werte. Ein Range-only-Tag erzeugt keinen Trendpunkt.
- Today, Recovery, Morning Briefing, Evidence, Coach Preview und Legacy-Fallbacks verwenden dasselbe `ReadinessMeterViewModel`.
- Confidence bleibt `low`, `medium` oder `high`; es gibt keine Prozent-Confidence.

## View Model

`packages/product-ui/src/readiness-meter.ts` liefert unter anderem:

- Status und Meaning;
- realen Score oder `null`;
- moeglichen Bereich;
- visuellen Statusbereich;
- Trend nur aus zwei realen Scores;
- Confidence und Freshness;
- fehlende Signale;
- stale, unavailable und insufficient-data;
- zugreifbare Textzusammenfassung;
- reine Darstellungsgeometrie fuer Bogen und Band.

Die UI-Komponenten enthalten keine Recovery- oder Recommendation-Businesslogik.

## Visuelle Varianten

- `ReadinessCompact`: Today und kompakte Supporting Groups.
- `ReadinessHero`: Recovery mit Bedeutung vor Zahl.
- `ReadinessMeter` `briefing`: kurzer Reveal im Morning Briefing, ohne kuenstliche Wartezeit.
- `ReadinessBand` und `ReadinessStatus`: Evidence und Datenbasis.

Der offene 260-Grad-Bogen besitzt:

- einen neutralen Graphit-Track;
- ein Bereichsband fuer die moegliche Spanne;
- einen Marker nur fuer einen realen Score;
- optional einen Previous-Marker nur bei realem vorherigem Score;
- semantische Statusfarben zusaetzlich zu Textlabels.

Es gibt keinen dauerhaft leuchtenden Ring und keinen Fake-Progress.

## Zustandsregeln

| Zustand | Darstellung |
| --- | --- |
| Score und Range vorhanden | Score-Marker plus Unsicherheitsband |
| Nur Range vorhanden | Band und Range-Text, kein Mittelpunkt und kein Score-Marker |
| Weder Score noch Range | `Mehr Daten erforderlich` beziehungsweise lokalisierter Empty State |
| Missing HRV oder anderes Signal | Signal wird benannt; keine erfundene Null |
| Stale | letzter bekannter Zustand bleibt sichtbar und wird als veraltet markiert |
| Offline mit Cache | letzter bekannter Zustand bleibt sichtbar; keine Aktualitaet wird vorgetaeuscht |
| Score ausserhalb der Range | Score bleibt sichtbar; View Model markiert den Widerspruch fuer Diagnose und Tests |

## Planverhalten

- Free erhaelt eine vollwertige, ehrliche kompakte Statusdarstellung.
- Pro behaelt Tracking, Range, Missing-Data- und Repair-Kontext.
- Ultra darf nur bei einem echten Recommendation-/Plan-Update einen einmaligen Update-Impuls erhalten.
- Der Meter selbst fuehrt keine Planchecks aus und erzeugt keine Ultra-Aktivitaet.

## Accessibility und Motion

- Der Meter besitzt eine vollstaendige textuelle Zusammenfassung fuer Screenreader.
- Score, Range, Confidence, Freshness und fehlende Signale sind textuell verfuegbar.
- Farbe ist nie das einzige Signal.
- `prefers-reduced-motion` entfernt Reveal und Update-Bewegung vollstaendig.
- Stale und unavailable werden nicht animiert.
- Motion verwendet ausschliesslich Opacity und Transform.

## Implementierung

- `packages/core/src/trust.ts`
- `packages/core/src/analytics.ts`
- `packages/product-ui/src/readiness-meter.ts`
- `packages/product-ui/src/readiness-meter-view.tsx`
- `packages/product-ui/src/daily-intelligence.ts`
- `packages/product-ui/src/daily-experience.tsx`
- `packages/product-ui/src/tokens.css`
- `components/screens/DashboardScreen.tsx`
- `components/screens/RecoveryScreen.tsx`
- `components/screens/AiScreen.tsx`
- `mobile/src/App.tsx`

## Test- und Build-Evidenz

Am 2026-07-21 bestanden:

- 84 Testdateien und 372 Tests;
- TypeScript;
- ESLint quiet;
- Next 15.5.19 Build mit 48 Seiten;
- Mobile Build mit 333 Modulen und 383,01-kB-Product-UI-Chunk;
- Capacitor Android Sync mit 107 Assets und sieben Plugins;
- Android Debug Build mit 309 Tasks.

Debug-APK:

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 55.424.660 Bytes
- SHA-256: `942D9F17C3616DE24BAD0C52064747B23BC1B91C8FC8AFA0A0A46C853F935B86`

## Ehrliche Abnahmegrenze

Die automatisierten Domain-, View-Model-, Component-Contract- und Build-Gates sind gruen. Die neue Readiness-Meter-APK wurde nicht installiert, weil das Samsung nach dem Build nicht mehr verbunden war. Deshalb werden fuer den neuen Meter keine physischen After-Screenshots, keine TalkBack-Abnahme und keine neue Reduced-Motion-/Schriftfaktor-Abnahme behauptet.

Naechster physischer Ablauf nach erneuter USB-Verbindung:

1. APK-Hash erneut pruefen und `adb install -r` ausfuehren;
2. Today Range-only und Score-plus-Range erfassen;
3. Recovery normal, Missing HRV, stale und low confidence erfassen;
4. Morning Briefing, Evidence, Free/Pro/Ultra, Reduced Motion und Schriftfaktor 1.3/1.5 pruefen;
5. Android Back und Screenreader-Zusammenfassung pruefen;
6. Screenshots und Messwerte in `VISUAL_QA.md` und `TEST_EVIDENCE.md` nachtragen.
