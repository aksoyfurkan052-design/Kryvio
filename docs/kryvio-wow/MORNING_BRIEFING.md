# Kryvio - Morning Briefing Contract

Stand: 2026-07-22

## Zweck

Das Morning Briefing ist die einmalige, schnelle Tageseroeffnung. Es erklaert die bereits geladene Product Truth und fuehrt zu genau einer priorisierten Aktion. Es ist weder ein Chatbot noch ein kuenstlicher Analyseprozess.

## Datenquelle

- `BootstrapPayloadV8.truth` ist die einzige fachliche Quelle.
- Recommendation, Readiness, Evidence, Confidence und fehlende Signale kommen aus `buildDailyIntelligenceView`.
- Die UI berechnet weder Readiness noch Recommendation Ranking neu.
- Preparation Steps werden ausschliesslich aus nachweisbaren geladenen oder aktualisierten Zustaenden erzeugt.

## Trigger

Das Briefing darf erscheinen:

1. beim ersten sinnvollen Oeffnen des lokalen Tages;
2. nach einem Morning-Briefing-Deep-Link;
3. bei ausdruecklichem Oeffnen;
4. bei einer neuen, noch nicht gesehenen Recommendation-Version mit echter Prepared Activity.

Es erscheint nicht bei jedem Tabwechsel oder kurzen Foreground-Wechsel und nicht waehrend aktivem Workout, Kamera, Scanner oder blockierendem Overlay. Es ist immer ueberspringbar.

## Persistenz

Web und Android speichern accountgebunden:

- lokalen Day Key;
- Recommendation ID beziehungsweise Version;
- Briefing-Version;
- `viewedAt`;
- `skippedAt`;
- eine quittierte optionale Frage.

Der Day Key kommt aus dem zentralen `DayContext`. Ein Accountwechsel kann keinen Briefing-Status eines anderen Accounts uebernehmen.

## Inhalt

- zeitabhaengige Begruessung aus zentraler DE-/EN-/TR-Copy;
- nur reale Preparation Steps;
- maximal eine optionale subjektive Frage;
- genau eine Decision und eine visuell dominante Aktion;
- optional `Warum?`, wenn echte Evidence vorhanden ist;
- keine Fake-Prozentwerte und kein kuenstliches Delay.

Das Briefing verwendet dieselbe Readiness-Meter-View wie Today und Recovery. Ein kurzer Reveal ist nur fuer einen aktuellen verfuegbaren Zustand erlaubt; stale, unavailable und Reduced Motion bleiben statisch. Eine Range wird nie als Mittelpunkt-Score praesentiert.

## Planverhalten

- Free erhaelt eine ehrliche Basiseroeffnung ohne erfundene Ultra-Aktivitaet.
- Pro erhaelt Tracking-Status, Tagesplan und Recovery-Bedeutung entsprechend den vorhandenen Capabilities.
- Ultra erhaelt Cross-Domain-Decision, Why-Today-Evidence und echte vorbereitete Aktivitaet, sofern vorhanden.

Planchecks liegen in der zentralen Capability-Schicht und nicht in den Darstellungskomponenten.

## Zustaende und Bedienung

- Cached Product Truth bleibt bei Offline- oder Refresh-Fehler sichtbar und wird als nicht aktuell markiert.
- Skip blockiert den App-Zugang nie.
- Reduced Motion entfernt die Sequenzbewegung, nicht den Inhalt.
- Ein echter Abschluss kann einmalig semantisch angekuendigt werden; es gibt keine dauerhaft aktive Live Region.
- Analytics sendet nur Eventtyp, generische Kategorie, Capability-Gruppe, Build, Locale und Erfolg/Fehler, niemals Recommendation-Text oder Healthwerte.

## Implementierung

- `packages/product-ui/src/daily-intelligence.ts`
- `packages/product-ui/src/daily-experience.tsx`
- `packages/product-ui/src/daily-copy.ts`
- `lib/morningBriefing.ts`
- `mobile/src/briefingStorage.ts`
- `components/screens/DashboardScreen.tsx`
- `mobile/src/App.tsx`

## Abnahme

Stable Production akzeptiert den nativen Timezone-Vertrag. Das Briefing wurde auf Samsung ohne Client-Wrapper mit korrekter Tageszeit, Nutzername, ausschliesslich echten Preparation Steps, maximal einer Frage, Skip, Decision und Primary Action belegt. Die Abnahme deckte einen falschen Reopen nach Skip auf: ein nur neu erzeugter `weekly_review`-Zeitstempel galt als signifikante neue Vorbereitung. `PreparedActivityViewModel.reopensBriefing` begrenzt den Trigger nun auf echte Recommendation-/Plan-Aenderungen. Die Reparatur-APK blieb nach echtem Skip und Cold Relaunch ueber 25 Sekunden auf Today; das explizite Briefing blieb weiterhin erreichbar. Notification-Einstieg, TalkBack, Schriftfaktor 1.5 und eine neue Reduced-Motion-Abnahme bleiben offen.

## Satisfying Reveal Pass 2026-07-22

Der Reveal veraendert ausschliesslich die Darstellung. Trigger, Day-Key, Receipt-Persistenz, Product Truth, Recommendation, Readiness, Confidence und Prepared Activity bleiben unveraendert.

### Presentation Modes

- `full`: erstes sinnvolles Oeffnen des lokalen Tages beziehungsweise eine bisher ungesehene Briefing-Version;
- `compact`: bewusstes erneutes Oeffnen am selben Day Key ohne neue signifikante Vorbereitung;
- `update`: eine reale ungesehene Prepared Activity mit `reopensBriefing=true`.

`resolveBriefingPresentationMode` wird vor dem unveraenderten Receipt-Write auf Web und Mobile ausgewertet. Ein Tabwechsel erzeugt keinen neuen Modus und keinen neuen Trigger.

### Sequenz

1. kompakte zeitabhaengige Begruessung;
2. einmaliger Intelligence Marker;
3. ausschliesslich vorhandene `preparationSteps` in stabiler Reihenfolge;
4. Decision mit Eyebrow, Titel, konkretem Grund und Readiness;
5. genau eine dominante Primary Action sowie Skip beziehungsweise `Warum?` als untergeordnete Aktion.

Die Sequenz verwendet keine kuenstliche Mindestdauer, keine Prozentanzeige, keinen Zufall und keine simulierten Operationen. Entry dauert 260 ms, reale Schritte 220 ms mit 170 ms Abstand und der Decision-Uebergang folgt dem letzten tatsaechlichen Schritt. `compact` zeigt das Ergebnis direkt; `update` zeigt nur das echte ausloesende Prepared-Activity-Ereignis.

### Zustandswahrheit

- Ein Health-Schritt ist nur dann `complete`, wenn der bestehende Connection-State `current` ist.
- Partial, stale, missing, permission und error werden als `attention` mit vorhandener lokalisierter Detailcopy gezeigt.
- Recovery wird nur bei ausreichender aktueller Basis als abgeschlossen dargestellt.
- Fehlende Schritte werden ausgelassen; es gibt keine Placeholder-Checks.
- Offline bleibt die gecachte Product Truth sichtbar und wird mit bestehender Offline-Copy gekennzeichnet.

### Motion und Accessibility

- Die Seite verwendet nur Opacity und Transform.
- `document.startViewTransition` verbindet Briefing und Today, sofern der Browser die API unterstuetzt; der Fallback ist unmittelbar und blockiert nicht.
- Bei versteckter Seite pausieren Briefing-Animationen.
- Reduced Motion rendert sofort den vollstaendigen Inhalt ohne Sequenz, Meter- oder Counter-Bewegung.
- Es existiert genau eine finale `aria-live=polite`-Statusmeldung; einzelne Schritte werden nicht wiederholt angesagt.

### Aktuelle Abnahmegrenze

Der kontrollierte lokale Vergleich bei 390x844 sowie responsive Render bei 360, 390 und 412 px sind dokumentiert. Die verwendete Desktop-Browserumgebung meldete Reduced Motion und belegt deshalb den unmittelbaren Endzustand, nicht die normale Bewegung als Video. Der Android-Debug-Build ist erfolgreich, wurde fuer diesen Pass jedoch nicht installiert, weil das Samsung laut Nutzer nicht angeschlossen ist. Physische Normal-Motion-, TalkBack-, Skip-, Back- und Notification-Abnahme bleiben offen.

## Root-Geometrie und Transition-Abnahme 2026-07-22

Der spaetere Today-Geometrie-Pass verwendet fuer Briefing-Header und Briefing-Content dieselben safe-area-faehigen Inline-Tokens wie der Today-Root. `kui-morning-briefing-inner` ist auf 100 Prozent der verfuegbaren Breite begrenzt und kann mit `min-width: 0` umbrechen.

Alle Entry-, Step-, Update-, Decision- und View-Transition-Keyframes besitzen einen expliziten stabilen Endzustand mit `transform: none`. `runBriefingExit` entfernt eine eventuell veraltete Transition-Klasse vor dem Start und raeumt sie sowohl bei erfolgreicher als auch bei abgelehnter `finished`-Promise auf. Ein synchroner Fehler ruft die Zielaktion hoechstens einmal auf.

Auf dem verbundenen Samsung wurde ein echter Compact Reopen bei normaler Motion geoeffnet und per Skip beendet. Danach lagen Today, CTA und Plan auf derselben Grundlinie; es blieb keine Transition-Klasse und kein Screen-Transform aktiv. Reduced Motion wurde in derselben aktiven WebView-CDP-Session emuliert: Entry, Decision, Readiness und Actions renderten direkt mit `transform: none`, ohne horizontalen Overflow. Full und Update wurden bewusst nicht durch Aendern des Receipts oder Erzeugen einer Prepared Activity erzwungen; ihre gemeinsame Geometrie ist durch automatisierte Tests und die bestehende lokale Reveal-Evidenz abgedeckt. TalkBack und Notification-Einstieg bleiben offen.

## Physical Motion QA Attempt 2026-07-22

Der aktuelle kombinierte Android-Stand wurde erfolgreich gebaut, konnte aber nicht installiert oder mit mindestens 60 FPS aufgenommen werden: `adb devices -l` lieferte keine Device-Zeile. Damit sind Device ID, installierte Version, System-Animatorwerte, Font Scale, Locale und Runtime-Log in diesem Durchlauf nicht abrufbar.

Automatisiert erneut bestanden:

- Auswahl von `full`, `compact` und `update` vor dem unveraenderten Receipt-Write;
- `update` ausschliesslich aus realem `reopensBriefing=true`;
- keine `setTimeout`-Sequenz und keine kuenstliche Mindestdauer;
- stabile Reihenfolge ausschliesslich vorhandener Preparation Steps;
- Pause bei `visibilitychange`;
- Reduced Motion ohne Step-Sequenz oder View Transition;
- genau eine finale `aria-live=polite`-Meldung;
- Exit Cleanup bei erfolgreicher, abgelehnter und synchron fehlschlagender View Transition.

Mangels physischer Videoevidenz wurden Entry 260 ms, Step 220 ms, Stagger 170 ms, Decision 220 ms, Compact 140 ms und Root Transition 180/200 ms nicht veraendert. Es existiert kein neuer QA-Receipt-Reset und kein Fake-Prepared-Activity-Ereignis. Full, Compact, Skip, Back, Background/Foreground, Display aus/an, Rotation und TalkBack bleiben fuer den aktuellen APK-Stand offen. Der Update-Nachweis benoetigt zusaetzlich ein echtes vorhandenes QA-Ereignis; andernfalls bleibt er extern blockiert.
