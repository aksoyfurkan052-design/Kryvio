# Kryvio - Navigation Contract

Stand: 2026-07-20

## Root-Ziele

Die einzigen Root-Ziele sind `Heute`, `Ernaehrung`, `Training`, `Erholung` und `Coach`. Web und Android beziehen Reihenfolge, Labels und Ziel-IDs aus `packages/product-ui/src/navigation.ts`.

Die Root-Navigation erscheint nur auf exakten Root-Routen. Account, Membership, Devices, Supplements, Settings, Legal und Feedback sind Detailziele und zeigen keine zweite Root-Navigation.

## Topbars

- Root: `RootTopBar` mit Produktkontext, Quick Add und Account-Zugang.
- Detail: `DetailTopBar` mit echtem Zurueck-Button und Seitentitel.
- Das Kryvio-K ist Branding und kein Zurueck-Button.

## Back-Prioritaet

Android Back und Escape schliessen in dieser Reihenfolge:

1. System-Picker;
2. Kamera oder Scanner;
3. Sheet;
4. Modal oder Dialog;
5. Fullscreen-Flow;
6. Detail-Screen;
7. Betriebssystem-Navigation.

Pro Ebene wird nur der zuletzt geoeffnete Eintrag geschlossen. `mobile/src/back-navigation.ts` deckt die Prioritaet und Double-Dispatch-Vermeidung automatisiert ab.

## Overlays

Alle neuen und migrierten Overlays verwenden `AppSheet`, `AppModal`, `FullscreenFlow`, `ConfirmationDialog`, `LoadingOverlay` oder `ErrorDialog`. Header und Aktionen bleiben fixiert; der Inhalt besitzt den einzigen vertikalen Scroller. Safe Areas und visuelle Tastaturhoehe werden beruecksichtigt.

## Quick Add

Quick Add ist ein gemeinsames Sheet. Die Reihenfolge bleibt kontextabhaengig, waehrend Titel und Aktionen aus derselben DE/EN/TR-Copy stammen. Ein offenes Quick Add wird vor jeder Route geschlossen.

