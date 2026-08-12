# Kryvio Body / Training Accessibility

## Commit closure update (2026-08-12)

The physically accepted accessibility implementation is included in local
commit `5778436`; the bounded Samsung presentation fixes are in `62844b8`.
The clean-chain tests and builds pass without changing the accessibility
contract. No new physical accessibility claim is made in this commit closure;
the Samsung/TalkBack evidence below remains the authoritative device evidence.

Stand: 2026-08-11

## Current physical closure

**PASS for the reachable Samsung body/training matrix.** TalkBack was enabled
through Samsung Settings, actual TTS was observed, and the final spoken/focus
checks used the real QA build. Font scale 1.3/1.5, Reduced Motion, keyboard,
landscape, Android Back and focus restoration passed for reachable states.
TalkBack and all temporary display/motion changes were restored after QA.

The spoken and focus evidence is summarized in this document. The pre-device
statement below is historical.

## Urteil

Automatisierte Body-/Training-Accessibility: **PASS**

Aktuelle physische Samsung-/TalkBack-Matrix: **NICHT AUSGEFUEHRT - GERAET
NICHT UEBER ADB VERFUEGBAR**

Der fehlende physische Lauf ist der Grund fuer das partielle Gesamturteil. Es
wurde TalkBack nicht ueber einen Bypass aktiviert.

## Behobener Befund

Die Web-Aktionen Favorisieren, Bearbeiten, Duplizieren und Loeschen in der
Trainingsplanliste hatten eine sichtbare Hitbox von 36 x 36 px. Ebenso war der
Loeschen-Button im Exercise-Draft 44 x 44 px. Beide verwenden jetzt 48 x 48 px
beziehungsweise `--control-min-size`. Ein fokussierter Regressionstest stellt
sicher, dass die 36-px-Variante nicht zurueckkehrt.

## Matrix

| Vertrag | Automatisierte Evidenz | Physische Evidenz aktuell | Ergebnis |
|---|---|---|---|
| Title first | Dialogtitel ueber `aria-labelledby`; Body Section mit eigenem Titel | nicht neu geprueft | PASS automatisiert |
| Label relationships | native `label`, `fieldset`/`legend`, beschriftete Icon-Aktionen | nicht neu geprueft | PASS automatisiert |
| Dialog role | Shared `AppModal` und `FullscreenFlow` verwenden `role="dialog"` | nicht neu geprueft | PASS automatisiert |
| `aria-modal` | fuer Modal und Fullscreen Flow gesetzt | nicht neu geprueft | PASS automatisiert |
| Focus trap | Shared Overlay faengt Tab/Shift+Tab am ersten/letzten Control ab | nicht neu geprueft | PASS automatisiert |
| Focus restore | vorher aktives Element wird beim Unmount fokussiert | nicht neu geprueft | PASS automatisiert |
| Escape web | Shared Overlay schliesst; Busy Body Save deaktiviert Escape bewusst | nicht neu geprueft | PASS automatisiert |
| Android Back | vorhandener Top-Layer-Vertrag; Post-Workout/Modal als Overlay markiert | offen | PARTIAL |
| Topmost layer only | Shared Overlay-Marker und bestehende Back-Prioritaet | offen | PARTIAL |
| Inert background | `aria-modal` plus Keyboard-Fokusfalle; explizites DOM-`inert` wird nicht neu physisch bestaetigt | offen | PARTIAL |
| Hidden tab stops | geschlossene React-Overlays rendern `null`; offene Dialoge halten Tab im Dialog | offen | PASS automatisiert |
| 48-dp touch targets | Body Inputs/Actions, Training Choices, Workout Sets, Plan-Icon-Aktionen und Post-Workout Controls >= 48 | nicht neu gemessen | PASS automatisiert |
| Large text 1.0 | responsive Grid/Wrap und keine Core-Ellipsis | offen | PASS statisch |
| Large text 1.3 | Copy-/CSS-Vertragstests | offen | PARTIAL |
| Large text 1.5 | Copy-/CSS-Vertragstests | offen | PARTIAL |
| Portrait | 360/390/412 responsive CSS und Tests | offen | PASS statisch |
| Landscape | scrollende Fullscreen-/Modal-Inhalte und Safe-Area-CSS | offen | PARTIAL |
| Keyboard | Inputs im scrollenden Overlay, keine feste Bottom-CTA-Abdeckung | offen | PARTIAL |
| Safe area | Shared Fullscreen Header/Content sowie Mobile Root verwenden Safe-Area-Tokens | offen | PASS statisch |
| Reduced Motion | Body, Training und Post-Workout deaktivieren Animation/Transition | offen | PASS automatisiert |
| Close vs Cancel | Body Modal besitzt getrennte lokalisierte Copy; Close-Icon und Form-Cancel | nicht neu geprueft | PASS automatisiert |
| Destructive actions | Body-History-Remove bestaetigt; Revert zeigt Diff und Confirmation | nicht neu geprueft | PASS automatisiert |
| Status/live region | Body Schema-Status, Fehler-Alert und Workout-Completion-Status | nicht neu geprueft | PASS statisch |
| No color-only meaning | Textlabels, Statuscopy, Werte und Icons begleiten Farben | nicht neu geprueft | PASS statisch |
| TalkBack order | historische Evidenz vorhanden, finaler Kandidat aktuell nicht gesprochen | offen | NOT RUN |

## Semantische Reihenfolge

Body Composition:

1. Bereichstitel und optionaler Kontext
2. aktuelle Messwerte mit Labels
3. Messkontext, Quelle, Datum und Confidence
4. Energy Summary
5. Add/Update-Dialog
6. Erklaerung und Historie als Disclosure

Training Setup:

1. Titel und Phase
2. Step-Indikator mit `aria-current="step"`
3. gruppierte Fragen mit `fieldset`/`legend`
4. Safety-/Validation-Hinweis
5. Back, Preview oder Confirmation

Post Workout:

1. bestaetigte Session Summary
2. subjektives Feedback
3. verwendete und fehlende Evidence
4. optionaler Before-/After-Diff
5. genau eine entscheidende Aktion
6. History und bestaetigter Revert

## Lokalisierung

- Body Composition besitzt zentrale DE-/EN-/TR-Copy fuer Titel, Quelle,
  Confidence, Form, Validation, History und Empty State.
- Training Setup und Post Workout besitzen zentrale DE-/EN-/TR-Copy.
- Gespeicherte Workout-Namen und Notizen werden nicht uebersetzt.
- Zahlen und Einheiten verwenden die zentralen Formatter.

## Noch physisch zu pruefen

Sobald ein Samsung autorisiert verbunden ist:

1. Body Add, Cancel, Close und Update bei Font Scale 1.0/1.3/1.5.
2. Training Setup, Plan Preview und Confirmation in Portrait/Landscape.
3. Session Logging mit Keyboard, RPE, Set Completion und Android Back.
4. Post-Workout Record/Reject/Apply/Revert inklusive Fokus-Restore.
5. Reduced Motion.
6. TalkBack-Reihenfolge und Hintergrundisolation jedes offenen Layers.
7. Keine verdeckte Aktion bei Gesture Navigation und Display Cutout.
