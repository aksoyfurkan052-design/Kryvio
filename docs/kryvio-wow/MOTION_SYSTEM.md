# Kryvio - Motion und Haptics

Stand: 2026-07-22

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

## Morning Briefing Reveal 2026-07-22

| Ebene | Dauer | Verhalten |
| --- | ---: | --- |
| Entry | 260 ms | Opacity plus maximal 10 px vertikale Translation |
| Realer Preparation Step | 220 ms | stabiler 170-ms-Abstand aus dem realen Step-Index |
| Decision | 220 ms | beginnt nach dem letzten tatsaechlichen Step |
| Compact Reopen | 140 ms | direkte Ergebnisdarstellung ohne Step-Replay |
| Root View Transition | 180/200 ms | kurzer Old/New-Crossfade, nur wenn nativ unterstuetzt |

- Keine Sequenz verwendet `setTimeout`, zufaellige Reihenfolge, Fake-Prozentwerte oder eine Mindestwartezeit.
- `update` darf nur ein vorhandenes Prepared-Activity-Ereignis zeigen, das den Briefing-Reopen-Vertrag erfuellt.
- `visibilitychange` pausiert laufende CSS-Animationen, solange die Seite verborgen ist.
- Eine Health-Attention verwendet semantisches Amber; Cyan bleibt fuer bestaetigte vorhandene Schritte reserviert.
- Die Motion ist einmalig. Es existieren keine dauerhaften Briefing-Pulse, Glows oder Hintergrund-Loops.
- Reduced Motion setzt alle Sequenzteile direkt in den finalen Zustand und entfernt die Root-View-Transition.

## Physical Timing Gate 2026-07-22

- Die bestehende Timing-Tabelle bleibt unveraendert. Ohne physische 60-FPS-Aufnahme gibt es keine visuelle Grundlage fuer Easing-, Dauer-, Stagger-, Distanz- oder Focus-Timing-Aenderungen.
- `adb devices -l` lieferte keine Device-Zeile; normale Motion, System-Animatorwerte, physisches Reduced Motion und Frame-by-Frame-Vergleich sind fuer den aktuellen APK-Stand nicht belegt.
- Automatisiert sind Opacity-/Transform-only, stabile Endtransforms, Visibility Pause, Reduced Motion und View-Transition-Cleanup bestanden.
- Kein kuenstlicher Delay, keine neue Animationsbibliothek und keine neue Briefing-Architektur wurden eingefuehrt.

## Membership motion 2026-07-26

- Planwechsel verwenden ausschliesslich endliche CSS-Animationen mit Opacity
  und Transform. Es existiert keine Infinite Animation und kein
  `requestAnimationFrame`-Loop.
- Hero Entry: 260 ms; Border Sweep: 400 ms; Intelligence-Line: 360 ms;
  Capability-Reveal: 220 ms mit endlichem Stagger; CTA: 240 ms.
- Dekorative Ambient-, Border- und Intelligence-Layer besitzen
  `pointer-events: none` und sind `aria-hidden`.
- `visibilitychange` und `IntersectionObserver` setzen den Plan-Hero auf
  `data-motion="paused"`, wenn die App verborgen oder der Hero offscreen ist.
- Reduced Motion entfernt Border Sweep, Translate, Stagger und Ambient-Motion
  vollstaendig und zeigt den statischen Endzustand.
- Desktop-CDP-Aufnahmen liegen als validierte 60-fps-MP4-Artefakte fuer
  Free->Pro, Pro->Ultra, Ultra->Pro und Reduced Motion vor. Sie ersetzen keine
  physische Samsung-Frame- oder Akkuabnahme.
