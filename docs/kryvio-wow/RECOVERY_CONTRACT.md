# Kryvio - Recovery Contract

Stand: 2026-07-21

## Produktziel

Recovery beantwortet zuerst Bedeutung und Handlung, danach Score, Evidence und Expertendaten. Es ist kein Analytics-Dashboard.

## Hero

`RecoveryHero` zeigt:

- meaning-first Zustandsaussage;
- Readiness-Wert oder -Bereich, falls vorhanden;
- eine konkrete Recommendation;
- genau eine priorisierte Primary Action;
- optional `Warum?`.

Confidence wird nicht als Hero-Metrik gezeigt. Es liegt im Data-Basis- beziehungsweise Evidence-Layer.

`RecoveryHero` verwendet die grosse Variante des gemeinsamen Readiness Meters. Score und moeglicher Bereich koennen gemeinsam sichtbar sein; ohne echten Score wird kein Mittelpunkt erzeugt. Evidence verwendet dieselbe Meter-Wahrheit und Confidence wie der Hero.

## Haupttreiber

`buildDailyIntelligenceView` liefert maximal vier zentral gerankte `recoveryDrivers`:

1. fehlendes Signal mit Repair Action;
2. anderes fehlendes Signal;
3. begrenzender Treiber;
4. unterstuetzender oder neutraler Treiber.

Die UI sortiert oder berechnet diese Treiber nicht erneut. Doppelte Signaltypen werden entfernt.

## Why Today und Confidence

Das gemeinsame Evidence Sheet zeigt Recommendation, verwendete und fehlende Signale, Freshness, Baseline, Confidence Band und Berechnungszeit. Recommendation ID und Version sind intern Teil des Konsistenzvertrags, werden aber nicht als technische IDs angezeigt.

Confidence verwendet eine einzige zentrale Mapping-Funktion mit `low`, `medium` oder `high`. Ein 100-Prozent-Zustand existiert nicht.

## Datenbasis

Die UI trennt explizit:

- freigegebene Berechtigungen;
- verfuegbare aktuelle Daten;
- fuer die aktuelle Einschaetzung verwendete Signale;
- fehlende und veraltete Signale;
- Sync-Status.

Ein fehlendes Signal wird nicht als Null dargestellt. Die verbleibende Recommendation nennt, auf welchen anderen Signalen sie weiterhin basiert, soweit Product Truth dies liefert.

## Aktionsprioritaet

- zentrale Health-Signale fehlen und keine Quelle ist verbunden: Verbindung reparieren;
- Health ist verbunden, subjektiver Check-in fehlt: Check-in;
- Daten sind ausreichend: Recommendation beziehungsweise Training;
- Safety Stop: keine normale Trainingsoptimierung als Primary Action.

## Trends

Root Recovery zeigt nur eine kompakte Trendzusammenfassung. Die bestehende Analytics-Anfrage bleibt fachlich getrennt; ihr Fehler darf Product Truth, Hero oder Treiber nicht ersetzen.

## Implementierung

- `packages/product-ui/src/daily-intelligence.ts`
- `packages/product-ui/src/daily-experience.tsx`
- `components/screens/RecoveryScreen.tsx`
- `mobile/src/App.tsx`

## Abnahme

Automatisiert belegt sind dieselbe Recommendation/Readiness/Confidence wie Today, maximal vier Treiber, fehlende Signale mit Prioritaet, progressive Evidence und getrennte Availability-/Permission-Begriffe. Der erste Stable-Smoke deckte eine widerspruechliche historische Tagesauswahl auf. `/api/health/summaries` berechnet nun immer den aktuellen lokalen Tag; eine leere Refresh-Recommendation wird verworfen und faellt sicher auf den Bootstrap zurueck. Die finale Reparatur-APK zeigte Recovery mit aktueller Decision, Readiness 72-94 und einem verwendeten Signal. Evidence oeffnete mit `Meal log` statt `meal_log`; Android Back schloss das Sheet und stellte Recovery wieder her. Missing HRV ist physisch sichtbar. Kontrollierte Offline-, no-Health-, stale-, TalkBack- und Schriftfaktor-1.5-Zustaende bleiben offen.
