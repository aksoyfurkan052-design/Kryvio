# Kryvio - Information Architecture

Stand: 2026-07-20

## Root-Navigation

1. Heute
2. Ernaehrung
3. Training
4. Erholung
5. Coach

Account, Mitgliedschaft, Devices, Supplements, Briefing, Sprache, Datenschutz, Datenverwaltung und Logout gehoeren in den Account-Bereich. `Mehr` ist kein zusaetzliches Produktziel.

## Globale Aktionen

Quick Add priorisiert je nach Kontext:

- Heute: Check-in, Mahlzeit, Training, Gewicht, Supplement;
- Ernaehrung: Food Scan, Barcode, Suche, letzte Mahlzeit, Rezept;
- Training: Session starten/fortsetzen, Plan, Check-in;
- Erholung: Check-in, Health Sync, Mobility;
- Coach: Foto-Review, offene Vorschlaege, Frage.

## Navigationsvertrag

- Root-Screens zeigen Titel oder Tagesbegruessung und einen konsistenten Account-Zugang.
- Detail-Screens verwenden einen echten Zurueck-Button; das K-Asset ist kein Zurueck-Button.
- Android Back schliesst zuerst Kamera, Picker, Sheet oder Modal, danach den Detail-Screen.
- Deep Links verwenden eine feste Kryvio-Routen-Allowlist.

## Status

Der Shell-Vertrag ist in Part 4 implementiert: Web und Android beziehen die fuenf Root-Ziele aus derselben Quelle, Root-Navigation erscheint nur auf Root-Zielen, Sekundaerscreens verwenden eine gemeinsame Detail-Topbar und Quick Add verwendet dieselbe lokalisierte Aktionsstruktur. Fachscreen-Inhalte und deren View-Models werden weiterhin in den jeweiligen Produktphasen vereinheitlicht.

Der native Back-Dispatcher priorisiert Picker, Kamera, Sheet, Modal, Fullscreen und Detailroute. Alle migrierten Sheets verwenden dieselbe Overlay-Basis; alte doppelte Floating-Back-Controls wurden entfernt.

## Teil-5-Hierarchie

Today folgt `Begruessung -> Decision -> Readiness -> Tagesplan -> wichtige Signale -> Details`. Recovery folgt `Bedeutung -> Recommendation -> Readiness -> Haupttreiber -> Datenbasis -> Trends`. Confidence, Freshness, Quellen und vollstaendige Signaldiagnostik liegen hinter `Warum?`, `Datenbasis` oder `Alle Signale`, ausser fehlende Daten sind selbst die priorisierte Handlung.

Der Root-Header wurde weiter verdichtet: Das K ist auf Root-Screens kein grosses interaktives Feld und kann nicht mit Zurueck-Navigation verwechselt werden. Der Part-4-Navigationsvertrag und die Fuenf-Tab-Struktur bleiben unveraendert.

## Account- und Profile-Hierarchie

Der Account-Bereich folgt einer Systemseitenlogik statt einer Feature- oder Marketingwand:

1. Account Header mit Name und ruhigem Current-Plan-Kontext;
2. Profile mit Gewicht, Ziel sowie Einheiten und Sprache;
3. Membership mit aktuellem Plan und Verwaltung;
4. Health und Daten mit Devices, Berechtigungen und Sync;
5. Privacy und Support mit Export, Account-Loeschung, Support und Legal;
6. klar getrennter Logout.

Weight und Goal Summary sind lesende Zusammenfassungen. Editieren bleibt eine sekundaere Aktion. Export und Account-Loeschung sind immer sichtbar und nicht an Plan-Capabilities gebunden. Nutzergenerierte Werte werden nicht uebersetzt; nur bekannte Systemwerte verwenden die zentrale DE-/EN-/TR-Terminologie.
