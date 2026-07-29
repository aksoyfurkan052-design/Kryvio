# Kryvio - Today Contract

Stand: 2026-07-22

## Produktziel

Today zeigt weniger, erklaert mehr und fuehrt zu genau einer naechsten Handlung. Der Screen ist kein Raster gleichwertiger Dashboard-Karten.

## Verbindliche Reihenfolge

1. kompakte, lokale Tagesbegruessung;
2. eine `DailyDecisionHero`-Decision;
3. eine dominante Primary Action und optional `Warum?`;
4. kompakte Readiness-Bedeutung;
5. Tagesplan als Zeilengruppe;
6. priorisierte wichtige Signale;
7. echte vorbereitete Kryvio-Aktivitaet, falls vorhanden;
8. Datenbasis und weitere Signale hinter progressive Disclosure.

## Konsistenzvertrag

- Today konsumiert `buildDailyIntelligenceView(truth, ...)`.
- Decision, Reason und Evidence muessen dieselbe Recommendation ID und Version besitzen.
- Today und Recovery verwenden denselben Readiness-Zustand und dasselbe Confidence Band.
- Die UI erzeugt keine Ersatz-Recommendation, keine Health-Nullwerte und keine neue Confidence.
- Eine fehlende Recommendation wird ehrlich als begrenzter Zustand dargestellt.

## Informationsbudget

- hoechstens eine Hero-Surface oberhalb des ersten Folds;
- genau eine dominante Aktion;
- Readiness ist untergeordnet zur Decision;
- Tagesplan besteht aus kompakten Rows statt vier Mega-Cards;
- direkt werden hoechstens die priorisierten Signale gezeigt; weitere bleiben erreichbar;
- technische Datenbasis erscheint nur direkt, wenn fehlende Daten selbst die Hauptentscheidung sind.

Today verwendet `ReadinessCompact` aus dem gemeinsamen Readiness-Meter-Vertrag. Ein realer Score darf als Marker erscheinen; eine Range-only-Darstellung bleibt ein Bereich ohne Mittelpunkt. Readiness bleibt visuell und semantisch unterhalb der Daily Decision.

## Root-Geometrie

- `RootContent` definiert die einzige horizontale Inhaltsgeometrie fuer den nativen Today-Root.
- Inline-Start und Inline-Ende verwenden jeweils das Maximum aus zentralem Screen-Padding und der zugehoerigen Safe Area.
- RootTopBar und RootContent teilen dieselbe optische linke Grundlinie.
- Greeting, Decision, Supporting Text, CTA, Readiness und Tagesplan sind nicht Full-Bleed.
- Alle Root-Kinder verwenden Border-Box-Geometrie; flexible Text- und Grid-Kinder duerfen auf `min-width: 0` schrumpfen.
- Kein Today-Kerntext verwendet `100vw`, negative Gegen-Margins oder globales Overflow-Hiding als Geometrie-Fix.
- Der Primary CTA bleibt innerhalb des Root-Paddings.
- Die Abnahme verlangt `documentElement.scrollWidth === documentElement.clientWidth` und vollstaendige Bounding Boxes innerhalb des Viewports.

## Signale und Datenbasis

Signalstatus trennt:

- Berechtigung;
- Datenverfuegbarkeit;
- Freshness;
- fuer die Recommendation verwendete Signale;
- Sync-Status.

Fehlende oder veraltete Signale behalten ihre Reparaturaktion. Eine globale Gruenmeldung darf keinen stale Einzelsignalstatus verdecken.

## Prepared Activity und Plan Update

`PreparedByKryvio` erscheint nur fuer echte Plan Adjustments, Recommendation-Versionswechsel, beruecksichtigte Check-ins oder bestaetigte Intelligence-Aktualisierungen. Jeder Eintrag besitzt intern Quelle, Zeitpunkt und verknuepfte ID. Ohne Ereignis wird keine Aktivitaet erfunden.

`PlanUpdatedNotice` erscheint genau einmal nach einer echten Versions- oder Wertveraenderung. Die sichtbare Interaktion bleibt ein Button; eine getrennte, unsichtbare Statusregion kuendigt die Aktualisierung zugaenglich an.

## Fehler und Offline

- Cached Product Truth bleibt sichtbar.
- Stale Daten erhalten einen Aktualitaetshinweis und Retry.
- Ein Bootstrap-Datenfehler mit gueltiger Session fordert keinen neuen Login oder TOTP-Code.
- Retry bleibt die Primary Action; `Anderes Konto` ist sekundaer.

## Implementierung

- `packages/product-ui/src/daily-intelligence.ts`
- `packages/product-ui/src/daily-experience.tsx`
- `packages/product-ui/src/daily-copy.ts`
- `components/screens/DashboardScreen.tsx`
- `mobile/src/App.tsx`

## Abnahme

Der gemeinsame View-Model-, Trigger-, State- und Component-Vertrag ist automatisiert belegt. Stable Production wurde kontrolliert promoviert; die finale Reparatur-APK lief danach authentifiziert und ohne Client-Wrapper auf Samsung. Der Same-Viewport-Vergleich `artifacts/kryvio-wow-part-05/samsung/today-before-after-stable.png` zeigt eine Decision, eine dominante Primary Action, kompakte Readiness und sichtbare Tagesplan-Rows im ersten 360x780-CSS-Viewport. `40-final-localized-sources-today.png` und der WebView-DOM-Nachweis belegen lokalisierte Quellen statt `health_connect`/`manual`; `42-final-today-font-scale-1-3.png` belegt 360 CSS px ohne horizontalen Overflow. Exakte Pixel-/Scrollmetriken, getrennte Free/Pro/Ultra-Zustaende, Offline, no Health, TalkBack und Schriftfaktor 1.5 bleiben offen.

Der Geometrie-Pass vom 2026-07-22 ergaenzt exakte Runtime-Metriken: Vorher lagen Greeting, Hero, CTA und Plan bei x=0, danach bei x=17,28 CSS px auf 360 CSS px. 390 und 412 CSS px, Font Scale 1.3 und 1.5 sowie EN/DE/TR bestehen ohne horizontalen Overflow. Die finale APK lief auf Samsung SM-S931B; TalkBack, Free/Pro-Trennung und kontrolliertes Offline bleiben weiterhin eigene QA-Punkte.
