# Kryvio - Experience System

Stand: 2026-07-20

## Taeglicher Loop

1. Echte Daten erfassen.
2. Aktualitaet und Qualitaet pruefen.
3. Deterministisch einordnen.
4. Eine Hauptentscheidung ranken.
5. Aktion direkt oeffnen.
6. Nach bestaetigter Mutation gezielt neu planen.
7. Am Abend Ergebnis erfassen.

## Vertrauensregeln

- Keine Health-Nullwerte als Ersatz fuer fehlende Daten.
- Keine automatische Speicherung von Scan- oder Coach-Ergebnissen.
- Keine dauerhafte Planaenderung ohne Vorschau und Bestaetigung.
- Keine medizinische Diagnose oder Sicherheit.
- Jede wichtige Empfehlung nennt Evidence, fehlende Signale, Datenalter und Confidence progressiv.

## Replan

Meal, Weight, Workout, Check-in, Health Sync und Supplement Log invalidieren nur betroffene Bereiche. UI-Zwischenwerte duerfen sofort aktualisieren; dauerhafte Ziel- oder Planaenderungen benoetigen eine bestaetigte Servermutation.

## Status

Die deterministische Recovery- und V47-Recommendation-Basis existiert. Today, Recovery und Morning Briefing konsumieren in Teil 5 dasselbe `DailyIntelligenceViewModel` aus Product Truth. Das sichtbare Informationsbudget lautet jetzt Bedeutung -> Decision -> Aktion -> kurze Erklaerung -> Evidence -> Expertendaten.

Das Briefing erscheint accountgebunden pro lokalem Day Key und Recommendation-Version, ist ueberspringbar und zeigt nur reale Preparation Steps. Today zeigt genau eine Decision; Recovery zeigt maximal vier zentral gerankte Treiber. Ein vollstaendiger persistierender Golden-Path-Nachweis fuer alle Live-Replan-Ereignisse bleibt offen.
