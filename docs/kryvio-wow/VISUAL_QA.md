# Kryvio - Visual QA

Stand: 2026-07-27

## Methode

Die aktuelle installierte Android-App wurde auf einem Samsung SM-S931B geprueft. Zusaetzlich wurden Android-Grossschrift (`1.3` und `1.5`), deaktivierte Systemanimationen, aktives Keyboard, kontrollierter Offlinezustand und eine 320x568-WebView-Simulation verwendet. Systemwerte wurden nach dem Test zurueckgesetzt. Before/After und Root-Screens wurden bei identischem Viewport zusammen verglichen. Screenshots sind Evidenz, aber kein Ersatz fuer TalkBack-, Interaction- oder Persistenztests.

## Current Golden Path Non-Destructive QA - 2026-07-27

- APK: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.620.613 Bytes
- SHA-256:
  `24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C`
- Geraet: Samsung SM-S931B, Android 16, WebView 150.0.7871.181.
- Today, Nutrition, Training, Recovery und Coach wurden ueber reale Touches
  geoeffnet; jeder Zielscreen besass den passenden sichtbaren Titel.
- Account und Membership wurden geoeffnet. Free-, Pro- und Ultra-Vorschau
  waren selektierbar; der serverseitige Current-Plan blieb Ultra.
- Scrollen, Fair Use, Manage Subscription und Restore Purchases waren
  erreichbar. Keine Store-Aktion wurde ausgeloest.
- Ein realer Back-Befund wurde repariert: Nach
  `Training -> Account -> Android Back` bleibt Training der aktive Root-Tab.
- Background/Foreground blieb stabil.
- Gefilterter Runtime-Log: kein Crash, ANR, `TypeError`, `ReferenceError` oder
  ungefangener Fehler.
- Zehn Kaltstarts zeigten die accountgebundene Cached Decision nach median
  228,6 ms und im langsamsten Lauf nach 243,8 ms.

Evidenzgrenze:

- Es wurden keine privaten Screenshots, Videos oder UI-Dumps gespeichert.
- Font Scale 1.3/1.5 und Reduced Motion wurden in diesem Golden-Path-Pass nicht
  erneut umgestellt; die unmittelbar vorherige Membership-Evidenz bleibt
  dafuer historischer Nachweis.
- Fresh-, Nutrition-, Workout-, Coach-, Zwei-Account-, Offline- und
  Privacy-Mutationen wurden ohne QA-Konten nicht ausgefuehrt.
- Das instrumentierte 50-Transition-Harness war im normalen APK nicht
  aktiviert (`qa_runtime_not_enabled`) und wird nicht als Pass gezaehlt.

Details: [GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md).

## Historical Membership Owner QA - 2026-07-26

Der damalige Membership-Micro-Polish-Build ist fuer nicht-destruktive Owner-QA
mindestens `8/10`.

- APK: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.619.593 Bytes
- SHA-256:
  `48982F46748F651700544156863910C94264E2399AA8AE4D92011A159FF6BD9B`
- Geraet: Samsung SM-S931B, Android 16, ADB `RFCY30S2LDW`
- Browser-Evidenz:
  `output/playwright/membership-micro-polish-2026-07-26/`
- Physische Evidenz:
  `output/samsung/membership-micro-polish-2026-07-26/`

Aktuell belegt:

- Current Ultra zeigt `Current` und `Trial` nicht erneut im Hero; Summary und
  Selector bleiben die autoritativen Statusorte.
- Free- und Pro-Preview behalten `Previewing <plan>` und
  `Current plan: Ultra`.
- Die zentralen englischen Metriken lauten `30-Day Analytics` und
  `90-Day Intelligence`.
- Die abgetrennten, wiederholenden Supporting-Absaetze wurden entfernt.
- Die normale Hero-Hoehe sank von 355,83 auf 304 CSS px, also um 51,83 CSS px.
- Die Browsermatrix bestand 18/18 Zustaende bei 360, 390 und 412 CSS px,
  DE/EN/TR, Font Scale 1.3/1.5 und Reduced Motion ohne horizontalen Overflow
  oder blockierte Pointer-Hits.
- Normaler und schneller Free -> Pro -> Ultra-Trace enthielten jeweils
  0 Blank Frames, 0 Selector-/Hero-Mismatches und eine stabile Hero-Hoehe.
- Der 210-ms-Crossfade, Latest-Wins und Reduced-Motion-Sofortcommit blieben
  unveraendert.
- Der finale Samsung-Build wurde mit normaler Schrift, Font Scale 1.3/1.5 und
  deaktivierten Systemanimationen geprueft. `90-Day Intelligence` bleibt bei
  1.5 als vollstaendiger Begriff sichtbar.
- Fair Use, Manage Subscription, Restore Purchases und Android Back blieben
  im Micro-Polish-Pass erreichbar; der exakte finale CSS-Stand ist zusaetzlich
  im vollstaendigen Browser-Render belegt.
- Der gefilterte App-Log enthielt keinen Crash, ANR, `TypeError` oder
  ungefangenen Runtimefehler.
- 129/129 Testdateien und 631/631 Tests, Typecheck, ESLint quiet, Next Build,
  Mobile Build, Capacitor Sync und Android Debug Build sind gruen.
- Font Scale und alle drei Android-Animationsskalen wurden auf 1.0
  beziehungsweise 0.5 zurueckgesetzt.

Offen bleiben echter Google-Play-Kauf/Restore/Pending/Grace/Refund,
physisches TalkBack und externe Legal-Freigabe. Es erfolgte kein Commit, Push,
Deployment oder Store-Upload.

Der unmittelbar vorherige Final-Hierarchy-Build mit SHA-256
`43CF915B8408F62C51790E541409CB6820D41A8F51FFD5CC96EEE570A11AB98E`
bleibt historische Vorgaengerevidenz.

## Historisches App-weites Gesamturteil - Baseline 2026-07-19

Kryvio besitzt eine erkennbare, ruhige Titanium-/Cyan-Sprache. Die App wirkt nicht mehr wie ein grober Prototyp. Der aktuelle Premiumeindruck wird jedoch durch uebergrosse Hero-Typografie, zu viele gleichwertige Cards, lange Screens, doppelte Navigation, inkonsistente Datenstatus und einzelne abgeschnittene Labels begrenzt.

## Root Screens

### Today

**Staerken**

- Eine dominante Daily Decision ist erkennbar.
- Readiness 33-55 und Recommendation stimmen mit Recovery und Coach ueberein.
- Health, Nutrition und Training sind als naechste Schritte verbunden.

**Probleme**

- Hauptentscheidung und nachfolgende Bereiche beanspruchen viel vertikalen Raum.
- Wiederholte Activity-/Recommendation-Eintraege wirken wie ein technisches Eventlog.
- Confidence/Freshness brauchen weniger visuelle Prominenz und eine eindeutige Datenbasis.

**Status:** Beta-quality, 6.5/10. Evidenz: `01-today.png`.

### Nutrition

**Staerken**

- Protein-Rest, Kalorien/Makros und Mikronaehrstoffe sind sichtbar.
- Search, AI Scan, Barcode und Cookbook sind klar erreichbar.
- Food Search zeigt Quelle und Portion.

**Probleme**

- Der Screen ist lang und wirkt durch Metrik-, Mikro- und Actionbereiche teilweise doppelt strukturiert.
- Identische Banana-Visuals fuer unterschiedliche Ergebnisse erschweren Produktunterscheidung.
- Das `AI`-aehnliche Badge an USDA-Ergebnissen ist semantisch falsch.
- Offline wird ein leerer Suchtreffer statt ein Netzwerkzustand gezeigt.

**Status:** Beta-quality, 6.5/10. Evidenz: `02`, `18`, `19`, `31`.

### Training

**Staerken**

- Training startet nicht automatisch.
- Today/Plans/History sind verständlich; strukturierter Plan Builder existiert.
- Readiness-Kontext wird vor dem Start gezeigt.

**Probleme**

- Hero und Start-CTA schieben Detailnutzen nach unten.
- Historie mit 0-Minuten-Sessions wirkt kaputt, solange unvollstaendige Sessions nicht erklaert werden.
- Live Session wurde nicht visuell bis Restore/Finish abgenommen.

**Status:** Beta-quality fuer Home/Builder, Incomplete fuer Live Session. Evidenz: `03`, `25`.

### Recovery

**Staerken**

- Meaning-first Range statt Fake-Einzelwert.
- Fehlende HRV wird offen genannt.
- Why Today, Treiber, Check-in und Analytics sind verbunden.

**Probleme**

- `Health is current` kollidiert mit einem 13 Tage alten Active-Energy-Signal.
- Confidence, Coverage und Freshness werden nicht ueberall identisch definiert.
- Globale Statuschips wirken sicherer als die zugrunde liegenden Signale.

**Status:** Beta-quality, 6.5/10. Evidenz: `04`, `22`.

### Coach

**Staerken**

- Kein leerer generischer Chat: Tagesstatus, Quick Questions, Photo Review und Actions sind sichtbar.
- Reale Antwort nennt Datenbasis und konkrete App-Aktionen.
- Non-food-Foto faellt sicher zurueck.

**Probleme**

- `CONFIDENCE: HIGH` widerspricht `data confidence medium`.
- Rund 19-20 Sekunden ohne feinere echte Fortschrittsstufen fuehlen sich lang an.
- Quick Question fuellt zuerst nur die Texteingabe; der zusaetzliche Sendeschritt ist nicht sofort ersichtlich.

**Status:** Beta-quality fuer Text, Incomplete fuer Action/Meal Happy Path. Evidenz: `05`, `26`, `27`.

## Sekundaerscreens

### Account und Membership - Historical baseline 2026-07-19

- Plan und Module sind auffindbar, Logout ist vorhanden.
- Account nutzt zu grosse Hero-/Feature-Card-Flaechen fuer eine Systemseite.
- Detail-Screens verwenden nach Part 4 eine eindeutige Zuruecknavigation; die Root-Navigation bleibt dort verborgen.
- Membership zeigt Closed-Beta-Ultra ehrlich; Kauf bleibt gesperrt.

**Historischer Status:** Beta-quality, 5-5.5/10. Evidenz: `06`, `07`, `08`.
Diese Bewertung beschreibt nicht den aktuellen Membership-Micro-Polish-Stand.

### Devices

- Die Liste pro Signal ist wertvoller als eine generische Connected-Card.
- `10/10 Shared Signals` bedeutet Berechtigungsumfang, liest sich aber wie Datenvollstaendigkeit.
- Sync von rund 21 Sekunden braucht echten Fortschritt oder zumindest Phase + Cancel/Retry.
- Fehlende HRV/Active Energy/Training sind korrekt leer, aber die globale Gruenmeldung ist zu optimistisch.

**Status:** Beta-quality, 5.5/10. Evidenz: `22-devices.png`.

### Supplements

- Timeline und Add-Form sind funktional nachvollziehbar.
- Das Eingabefeld ist numerisch und besitzt mg/g/mcg-Auswahl.
- `28.001 g` ist zu praezise und fuer deutsche Locale falsch formatiert.
- Cards und grosse Abstaende erzeugen mehr visuelles Gewicht als der Routinewert rechtfertigt.

**Status:** Beta-quality, 6/10. Evidenz: `23`, `24`.

### Check-in und Body Map

- Front/Back, Auswahlzustand und Liste funktionieren.
- Koerperabbildungen sind gross genug und wirken hochwertiger als ein Formularstack.
- Der Draft zeigt 8 h, waehrend Health 4.8 h meldet; ohne Quelle/Datum ist der Unterschied nicht erklaert.
- TalkBack und textuelle Vollbedienung wurden nicht runtime-verifiziert.

**Status:** Beta-quality visuell, 6/10. Evidenz: `20`, `21`.

## Scanner

### AI Food Scan

- Capture-Entry ist ruhig und kameraorientiert.
- Ein Nicht-Food-Bild wird nicht in eine erfundene Mahlzeit umgedeutet.
- Nach Picker-Rueckkehr erschien spaeter ein generischer `data could not be loaded`-Fallback; Kontext und Reparaturaktion fehlen.
- Ein echter Food-Happy-Path wurde nicht abgenommen, daher keine Premiumbewertung ueber 4.

### Barcode

- Kamera, Torch, Cancel und manuelle EAN sind erreichbar.
- Product Review skaliert alle sichtbaren Makros korrekt bei 200 g.
- Persistenz und Mikronaehrstoffvollstaendigkeit nach echtem Kamera-Scan bleiben offen.

## Responsive und Accessibility

### Grossschrift 1.3 und 1.5

- Die gemeinsame Root-Navigation behaelt lesbare Beschriftungen und stabile Touch-Ziele.
- Titel und Kennzahlen umbrechen kontrolliert; Schriftgroessen werden nicht mehr an die Viewportbreite gekoppelt.
- Today wurde physisch bei 1.3 und 1.5 geprueft. Eine app-weite Grossschriftabnahme aller mutierenden Flows bleibt offen.

Evidenz: `artifacts/kryvio-wow-part-04/samsung/font-scale-comparison.png`, `14-font-130.png`, `15-font-150.png`.

### 320x568 Simulation

- Topbar-Aktionen fehlen beziehungsweise laufen aus dem sichtbaren Bereich.
- Fixed Bottom Navigation verdichtet den nutzbaren Inhalt stark.
- Dieser Nachweis ist eine WebView-Simulation und ersetzt keinen physischen kleinen Android-Test.

Evidenz: `29-webview-320x568.png`.

### Tastatur

- Nutrition Search bleibt sichtbar und bedienbar.
- Bottom Navigation bleibt waehrend der Tastatur offen; das ist nicht zwingend falsch, sollte aber pro Overlay/Root konsistent entschieden werden.

Evidenz: `30-keyboard-search.png`.

### Offline

- Die App bleibt bedienbar.
- Die Suchfehlermeldung unterscheidet Offline nicht von einem echten No-Match.

Evidenz: `31-offline-food-search.png`.

## Problemklassen aus dem Auftrag

| Klasse | Verifiziertes Urteil |
| --- | --- |
| Information Overload | vorhanden auf Account, Nutrition und Teilen von Today/Recovery; Bedeutung ist da, aber Folgeinformationen konkurrieren |
| Card Inflation | reduziert gegenueber frueher, aber Account/Supplements/Settings bleiben card-lastig |
| Recommendation-Kohaerenz | Today/Recovery/Coach teilen Action/Range; Evidence/Confidence ist nicht voll kohaerent |
| Confidence | widerspruechlich im Coach; keine unbelegte 100-%-Anzeige beobachtet |
| Readiness | 33-55 konsistent; Status/Freshness einzelner Health-Signale inkonsistent |
| Training | strukturierter Builder existiert; Live Workout bleibt unbelegt |
| Coach | kein leerer Chat, reale Evidence/Actions; Action Apply und Meal Happy Path offen |
| Ultra | Decision/Recovery/Coach zeigen Intelligence, Membership bleibt teils Feature-/Limitliste |
| Localization | Englisch-Fallback funktioniert, einzelne System-/Startertexte und Formate bleiben gemischt |
| Legal | Seiten erreichbar, aber Production-Impressum enthaelt Betreiber-Platzhalter |

## Visuelle Prioritaeten fuer Folgephasen

1. Erst Account-Isolation und authoritative State reparieren; sonst kaschiert Redesign ein Datenrisiko.
2. Danach Root/Sekundaer-Navigation, Grossschrift und Header-Safe-Area konsolidieren.
3. Today/Recovery/Coach auf denselben Recommendation-/Evidence-Vertrag bringen.
4. Nutrition auf eine Makrohierarchie und eine Timeline reduzieren; Scanner denselben Review verwenden lassen.
5. Account/Supplements als kompakte Listen statt Marketing-Hero/Card-Raster gestalten.

## Nicht behauptet

- keine vollstaendige WCAG-/TalkBack-Abnahme;
- keine Pixel-Perfect-Web/Android-Paritaet;
- kein funktionierender Store-Kauf;
- kein komplett fertiger Food-Scan oder Workout-Flow;
- keine juristische Freigabe.

## Part-4-Abnahme 2026-07-20

Code-seitig wurden die frueheren Problemklassen Root-/Detail-Navigation, doppelte Floating-Back-Controls, uneinheitliche Sheets, abgeschnittene Root-Tab-Beschriftungen, fehlende Chart-Zusammenfassungen und nicht beruecksichtigte Reduced Motion ueber eine gemeinsame Foundation adressiert.

Interne Brand-Konzepte und Contact Sheet liegen unter `artifacts/kryvio-wow-part-04/brand-concepts/`. Keines davon ersetzt das Production-Icon.

Physisch bestanden:

- identischer Before/After-Today-Vergleich auf dem Samsung;
- alle fuenf Root-Tabs, Account-Detail und Quick Add bei normaler Systemschrift;
- Schriftfaktor 1.3 und 1.5 auf Today;
- Reduced Motion ueber deaktivierte Android-Systemanimationen;
- Overlay-Scroller im Check-in;
- Android Back bei Quick Add, Check-in, Account-Detail, Plan-Editor und Coach-Foto-Picker.

Weiterhin offen:

- TalkBack-End-to-End-Abnahme;
- physisches 320-px-Geraet statt WebView-Simulation;
- Grossschrift fuer jeden mutierenden Flow;
- Food-Review-Overlay im finalen Part-4-Build;
- Stable-Production-Abnahme ohne temporaeren CORS-QA-Wrapper.

## Teil-5-Visual-Gate 2026-07-20

### Strukturell umgesetzt

- Today besitzt eine Hero-Surface fuer genau eine Decision statt einer Mega-Card um den gesamten Screen.
- Readiness ist eine kompakte Supporting Group und nicht gleichwertig zur Hauptentscheidung.
- Tagesplan verwendet Rows statt vier gleichwertiger Cards.
- Weitere Signale, Datenbasis und Evidence liegen hinter progressive Disclosure.
- Recovery zeigt Bedeutung und Handlung vor Score/Confidence und maximal vier zentral gerankte Treiber.
- Confidence wurde aus dem Recovery-Hero entfernt und bleibt in Datenbasis/Evidence.
- Root-K-Branding ist kein grosses interaktives Feld und kann nicht mit Zurueck verwechselt werden.

### Messbare Codeziele

| Bereich | Teil-5-Ziel im Code | Status |
| --- | --- | --- |
| Today Hero-Surfaces above the fold | maximal 1 | umgesetzt |
| Today dominante Primary Actions | genau 1 | umgesetzt |
| Today direkt sichtbare technische Confidence | 0 | umgesetzt |
| Recovery Hero-Surfaces above the fold | maximal 1 | umgesetzt |
| Recovery direkt sichtbare Treiber | maximal 4 | zentral erzwungen |
| Recovery direkt sichtbare Confidence | 0 | umgesetzt |
| Prepared Activity ohne reales Event | 0 | automatisiert erzwungen |

### Authentifizierte Same-Viewport-Evidenz

Der kombinierte Vergleich `artifacts/kryvio-wow-part-05/samsung/today-before-after-stable.png` verwendet denselben physischen Samsung-Viewport und denselben Recommendation-Typ. Er zeigt:

- weiterhin genau eine Hero-Surface;
- weiterhin genau eine dominante Primary Action;
- Primary und Why kompakt in einer Zeile statt zwei vollbreiten Aktionsflaechen;
- Readiness als kompakte Zeile statt eigener grosser Metrikflaeche;
- erste Tagesplan-Rows bereits im 360x780-CSS-Viewport;
- keine technische Confidence above the fold.

Exakte Pixelhoehen und Scrollhoehen wurden vor der USB-Trennung nicht instrumentiert und werden nicht geschaetzt.

### Physisch belegt

- Stable Morning Briefing mit korrekter Tageszeit, Nutzername, echten Steps, einer Frage, Skip und Decision;
- Stable Today mit einer Decision, einer Primary Action, Why, kompakter Readiness und Plan-Rows;
- gueltige-Session-Datenfehler mit klarer Aktionshierarchie;
- authentifizierter Same-Viewport-Today-Vorher-/Nachher-Vergleich;
- 360x780-CSS-Viewport auf dem physischen 1080x2340-Samsung.

### Offene physische Matrix

- Morning Briefing: Notification und kontrollierter Missing-Data-Einstieg; Skip/Relaunch und explizites Oeffnen sind bestanden;
- Today: getrennte Free-/Pro-/Ultra-Zustaende, kontrolliertes Offline und no Health Connect; Missing HRV, reale stale-Signale und 1.3 sind sichtbar;
- Recovery: kontrolliertes stale/no Health Connect; Current-Day-Fix, Missing HRV und Evidence sind bestanden;
- Prepared by Kryvio und Plan Updated Notice mit kontrolliertem echten Ereignis;
- 390- und 412-px-Layout, kleine Hoehe, Schriftfaktor 1.5, TalkBack und neue Reduced-Motion-Abnahme;
- Android Gesture Navigation, Display Cutout und Back-Verhalten.

Stable Production wurde kontrolliert promoviert. Die Geraeteabnahme fand zwei echte Fehler: falscher historischer Health-Tag in Recovery und Briefing-Reopen nach Skip. Beide sind repariert, automatisiert getestet und auf der finalen Reparatur-APK physisch nachgeprueft. Evidence und Android Back sind bestanden; technische Quellenkennungen wurden nach dem physischen Befund zentral lokalisiert.

### Finale physische Evidenz 2026-07-21

- `34-final-skip-relaunch-25s.png`: Today bleibt nach echtem Skip und Cold Relaunch sichtbar; kein Briefing-Reopen.
- `36-final-recovery-top.png`: Meaning-first Recovery mit einer Decision, einer Primary Action und maximal vier Treibern.
- `41-final-evidence-localized-source.png`: Evidence Sheet mit lokalisiertem `Meal log`, textueller Confidence und getrennten Datenzaehlern.
- `42-final-today-font-scale-1-3.png`: Today bei Systemschrift 1.3 ohne horizontalen Overflow; lange Decision und Readiness umbrechen kontrolliert.

Der Screenshot `37-final-evidence.png` dokumentiert bewusst den gefundenen Vorzustand mit technischer Rohquelle; `41-final-evidence-localized-source.png` ist der Nachzustand.

### Physisch sichtbarer Fehlerzustand

- klare kompakte Ueberschrift statt leerem Vollbild-Hero;
- Session bleibt laut Copy gueltig;
- `Try again` ist die primaere Aktion;
- `Use another account` ist sichtbar sekundaer;
- keine erneute MFA-Aufforderung;
- kein abgeschnittener Text im erfassten 945x2048-Screenshot.

Teil 5 besitzt belastbare Briefing-, Today-, Recovery-, Evidence- und Back-Evidenz. Eine vollstaendige Accessibility- und kontrollierte Offline-/no-Health-Zustandsmatrix wird weiterhin nicht behauptet.

## Readiness Meter Visual Gate 2026-07-21

### Im Code umgesetzt

- ein gemeinsamer offener 260-Grad-Bogen mit neutralem Track;
- ein Unsicherheitsband fuer `low-high` statt eines erfundenen Mittelpunktes;
- ein Score-Marker nur bei realem Readiness-Score;
- ein Previous-Marker und Trend nur bei realem vorherigem Score;
- kompakte Today-, grosse Recovery-, Briefing- und Evidence-Varianten;
- textuelle Status-, Confidence-, Freshness- und Missing-Signal-Angaben;
- Reduced-Motion-Regeln und keine Animation fuer stale/unavailable;
- keine neue dekorative zweite Designsprache.

### Nicht als visuell bestanden behauptet

Nach dem Readiness-Build war das Samsung getrennt. Es existieren deshalb noch keine physischen After-Screenshots des neuen Meters und kein ehrlicher identischer Vorher-/Nachher-Vergleich. Automatisierte Render-/Contract-Tests und responsive CSS ersetzen diese visuelle Abnahme nicht.

### Naechste physische Matrix

- Today: Range-only, Score-plus-Range, unavailable und stale;
- Recovery: normal, Missing HRV, low confidence und Score ausserhalb Range;
- Morning Briefing und Evidence Sheet;
- Free, Pro und Ultra ohne Fake-Aktivitaet;
- 360, 390 und 412 px sowie kleine Hoehe;
- Schriftfaktor 1.3 und 1.5;
- Reduced Motion und TalkBack;
- Android Back aus Evidence und Briefing.

Bis diese Matrix vorliegt, bleibt die visuelle Readiness-Bewertung bei maximal 7/10, obwohl Code-, Test- und Build-Gates gruen sind.

## Premium Refinement Pass 2026-07-21

### Production-Demo-Evidenz

Der lokale Next-Production-Build wurde auf `http://localhost:3100/demo` mit Playwright geprueft. Die Seite ist eine klar gekennzeichnete, nicht persistierende Demo. Sie ist kein Ersatz fuer authentifizierte App-Evidenz.

- `output/playwright/premium-refinement/demo-390x844-de.png`
- `output/playwright/premium-refinement/demo-1440x900-de.png`
- `output/playwright/premium-refinement/demo-360x800-tr.png`
- `output/playwright/premium-refinement/demo-food-390x844-de.png`
- `output/playwright/premium-refinement/demo-workout-390x844-de.png`
- `output/playwright/premium-refinement/demo-workout-390x844-de-reduced-motion.png`

Geprueft und bestanden:

- kontrollierte Umbrueche auf 360 und 390 px;
- keine horizontale Ueberbreite;
- genau eine dominante Aktion je Szene;
- lokalisierter Fokus, Status, Lebensmittel, Quellen, Bildbeschreibung und Einheiten in DE/TR;
- null Console-Fehler und null Console-Warnungen;
- Reduced Motion aktiv, null laufende Animationen;
- Desktop-Komposition bei 1440x900 ohne Ueberlappung.

### Evidenzgrenze

Die aktuellen authentifizierten Today-, Recovery-, Nutrition-, Training-, Coach-, Analytics-, Account-, Devices- und Supplements-Screens konnten nach diesem Pass nicht erneut aufgenommen werden: das Samsung ist nicht verbunden und private Judge-Zugangsdaten werden nicht aus dem Repository rekonstruiert. Deshalb bleibt jeder aktuelle Hauptscreen ohne frischen authentifizierten Render bei maximal 7/10. Ein exakter identischer Before-Render fehlt fuer diesen Pass; eine prozentuale Card-/Border-Reduktion wird nicht erfunden.

## Subscription Architecture Samsung QA 2026-07-21

Das Samsung SM-S931B wurde erneut verbunden. Der finale kombinierte Build wurde mit den vorhandenen Development-Public-Variablen gebaut, per `adb install -r` installiert und mit bestehender authentifizierter Session geprueft.

Frische Evidenz:

- `artifacts/kryvio-subscription-2026-07-21/samsung/13-current-launch.png`: aktuelles Today mit Fokus, genau einer Primary Action, Readiness-Meter und Tagesplan-Beginn.
- `artifacts/kryvio-subscription-2026-07-21/samsung/13-account-final2.png`: kompakter Account-Bereich mit serverseitigem Ultra-Beta-Status und Membership-Zugang.
- `artifacts/kryvio-subscription-2026-07-21/samsung/14-membership-final.png`: Membership mit direkter Policy-Wahrheit fuer Food Scans, Analytics und Coach.
- `artifacts/kryvio-subscription-2026-07-21/samsung/15-fair-use-title-fixed.png`: offline verfuegbare Fair-Use-Ansicht mit korrektem Detailtitel und klarer No-Hidden-Quota-Copy.
- `artifacts/kryvio-subscription-2026-07-21/samsung/16-membership-return.png`: Android Back kehrt nach Fair Use zur Membership-Seite zurueck.
- `artifacts/kryvio-subscription-2026-07-21/samsung/12-recovery-ranges.png`: Ultra Recovery Analytics mit 7-/30-/90-Tage-Steuerung.

Gefundener und geschlossener Runtime-Befund:

- Stable Bootstrap lieferte zeitweise noch einen Legacy-V7-Capability-/Quota-Snapshot. Die neue Membership-Praesentation erwartete bereits verschachtelte Policies und blieb leer.
- Capabilities und Quota werden nun am Mobile-API-Rand gegen den aktuellen Planvertrag normalisiert; Limits werden nicht aus Legacy-Clientwerten erfunden.
- Nach Reparatur, Rebuild und Installation rendert Membership vollstaendig. Der anschliessende Kryvio-Prozesslog enthaelt keine erkannten Runtime-Ausnahmen.

Weiter offen bleiben echte Store-Kaufzustaende, Zwei-Account-Quota/RLS, TalkBack, Font Scale 1.5, kontrolliertes Offline und die komplette authentifizierte Matrix fuer Nutrition, Training, Devices und Supplements.

## Today Secondary Cleanup Visual QA 2026-07-21

### Kontrollierter Web-Komponentenvergleich

Die lokale QA-Route verwendete ausschliesslich die echten gemeinsamen Today-Komponenten und wurde nach der Aufnahme wieder entfernt. Ihre Fixture war nur fuer Layoutmessung bestimmt und ist kein Nachweis produktiver Health- oder Recommendation-Daten.

- `artifacts/kryvio-today-secondary-cleanup-2026-07-21/today-before-viewport-390x844.jpg`
- `artifacts/kryvio-today-secondary-cleanup-2026-07-21/today-after-390x844.png`
- `artifacts/kryvio-today-secondary-cleanup-2026-07-21/today-before-after-comparison-390x844.jpg`
- `artifacts/kryvio-today-secondary-cleanup-2026-07-21/today-after-full-390.png`

Ergebnis:

- 360x800, 390x844 und 412x915 ohne horizontale Ueberbreite;
- Font Scale 1.3 und 1.5 ohne abgeschnittene Kerntexte oder umbrechende Range;
- Signale und Decision Evidence geschlossen, aber mit einem Tap erreichbar;
- Empty Prepared Activity vollstaendig ausgeblendet;
- kontrollierte Full-Content-Hoehe 1.446 -> 1.035 Pixel.

### Authentifizierte Samsung-Evidenz

- `artifacts/kryvio-today-secondary-cleanup-2026-07-21/android/today-device-main.png`: gefundener unavailable-Readiness-Overflow vor der Reparatur;
- `artifacts/kryvio-today-secondary-cleanup-2026-07-21/android/today-device-readiness-fixed.png`: reparierter Today-Start;
- `artifacts/kryvio-today-secondary-cleanup-2026-07-21/android/today-device-secondary.png`: Tagesplan, echte Prepared Activity und geschlossenes Signals-Disclosure;
- `artifacts/kryvio-today-secondary-cleanup-2026-07-21/android/today-device-signals-open.png`: reale current/missing/stale Signalzustaende im geoeffneten Disclosure;
- `artifacts/kryvio-today-secondary-cleanup-2026-07-21/android/today-device-evidence-link.png`: `How Kryvio decided` am Ende der progressiven Ebene;
- `artifacts/kryvio-today-secondary-cleanup-2026-07-21/android/today-device-evidence-sheet.png`: Evidence Sheet mit textueller Confidence und getrennten Datenzaehlern.

Android Back schloss das Evidence Sheet und liess Today aktiv. Der finale Kryvio-Prozesslog enthielt keine erkannten Runtime-Fatalfehler. TalkBack, ein absichtlich hergestellter Offline-State und eine neue physische Reduced-Motion-Matrix wurden in diesem Pass nicht als bestanden markiert.

## Morning Briefing Reveal Visual QA 2026-07-22

Die temporaere QA-Route nutzte die echten gemeinsamen Briefing-Komponenten mit ausschliesslich lokaler, nicht persistierter Layout-Fixture. Sie wurde nach der Aufnahme geloescht und ist weder produktive Route noch Nachweis realer Health-Daten.

Evidenz:

- `artifacts/kryvio-morning-briefing-reveal-2026-07-22/before-390x844.png`
- `artifacts/kryvio-morning-briefing-reveal-2026-07-22/after-final-390x844.png`
- `artifacts/kryvio-morning-briefing-reveal-2026-07-22/before-after-390x844.png`
- `artifacts/kryvio-morning-briefing-reveal-2026-07-22/compact-390x844.png`
- `artifacts/kryvio-morning-briefing-reveal-2026-07-22/update-390x844.png`
- `artifacts/kryvio-morning-briefing-reveal-2026-07-22/full-360-scale150.png`
- `artifacts/kryvio-morning-briefing-reveal-2026-07-22/full-390-scale130.png`
- `artifacts/kryvio-morning-briefing-reveal-2026-07-22/full-412.png`
- `artifacts/kryvio-morning-briefing-reveal-2026-07-22/compact-360-scale150.png`

Sichtbares Ergebnis:

- Vorher erschienen vier Schritte in einem gleichgewichteten Zwei-Spalten-Raster zusammen mit Meter und Decision.
- Nachher fuehrt eine einzige vertikale Timeline durch ausschliesslich reale Schritte; der partielle Health-Zustand ist als Attention statt als Erfolg sichtbar.
- Decision und Primary Action besitzen die hoechste Kontrastprioritaet; Skip bleibt fest und erreichbar.
- 360x740 bei 150 Prozent und 390x844 bei 130 Prozent besitzen keine horizontale Ueberbreite. Der volle Flow scrollt bei grosser Schrift vertikal, ohne Inhalte abzuschneiden; der kompakte Reopen haelt die Primary Action im Viewport.
- Bei 412x900 liegt die Primary Action im ersten Viewport.

Evidenzgrenze:

Die In-App-Browserumgebung meldete `prefers-reduced-motion: reduce`. Die Screenshots belegen daher den korrekten unmittelbaren Endzustand und die responsive Hierarchie, nicht eine aufgezeichnete Normal-Motion-Sequenz. Das Samsung ist fuer diesen Pass nicht angeschlossen. Physische Sequenz, Haptik, TalkBack, Hardware-Back, Notification-Einstieg und kontrolliertes Offline bleiben offen; die visuelle Motion-Bewertung bleibt bis dahin bei maximal 7/10.

## Coach Trust Pass 2026-07-22

Implementiert sind die neue Coach-Home-Hierarchie, meaning-first Readiness,
Direct-Send-Quick-Questions, strukturierte Antworten, Evidence Disclosure sowie
kompakte Processing-, Offline- und Fehlerzustaende. Web und Android verwenden
dabei dieselben Presentation-Komponenten und dieselbe canonical Product Truth.

In dieser Sitzung wurde keine neue visuelle 8/10-Bewertung vergeben:

- Das Samsung ist laut Nutzer nicht angeschlossen; `adb devices` zeigte kein Geraet.
- Die ChatGPT-Chrome-Erweiterung war nach einem erlaubten Retry nicht erreichbar.
- Deshalb existieren noch kein Samsung-Screenshot des Coach Home und keine
  authentifizierte neue Antwortaufnahme dieses Builds.
- Vorhandene historische Coach-Screenshots gelten nicht als After-Evidenz fuer
  diesen Pass.

Naechste identische Abnahme:

- Coach Home bei 360, 390 und 412 px;
- Range-only und Score-plus-Range;
- Missing HRV und stale Daten;
- echte strukturierte Antwort mit geoeffneter Evidence;
- Direct Send und Doppeltipp;
- Offline, Timeout und Retry;
- Font Scale 1.3/1.5, Reduced Motion, TalkBack und Android Back.

## Membership Hierarchy Visual QA 2026-07-22

Die Presentation wurde auf eine ruhige Reihenfolge aus Current Plan, Status,
echter Prepared Activity, Current Capabilities, taskbasiertem Vergleich,
Storeangeboten, Account Actions und Legal Links umgebaut. Die fruehere grosse
Gold-Hero-/Feature-Card-Struktur wurde entfernt; Ultra-Gold bleibt auf kleine
semantische Akzente begrenzt.

Automatisiert belegt sind:

- einspaltige Reflow-Struktur unter 700 px;
- Providerpreis statt statischer Preis;
- Langtext-Wrapping ohne Membership-Ellipsis;
- sichtbare Manage-/Restore-Aktionen;
- ausgeblendeter Prepared-Activity-Bereich bei leerem Eventset;
- DE-/EN-/TR-Presentation und gemeinsame Statusdarstellung.

In dieser Sitzung wurde keine neue visuelle 8/10-Bewertung vergeben:

- `adb devices` zeigte kein verbundenes Samsung.
- Chrome konnte nach dem erlaubten Retry nicht mit der ChatGPT Chrome Extension
  kommunizieren; es wurde keine andere Browser-Automation verwendet.
- Eine temporaere lokale Membership-QA-Route wurde deshalb ohne Aufnahme wieder
  entfernt und ist nicht Bestandteil des finalen Builds.
- Free, Pro, Ultra ohne Activity und Ultra mit echter Activity bleiben fuer
  identische 360-/390-/412-px-Aufnahmen offen.
- Der Activity-Screenshot benoetigt ein reales serverseitiges Event; Kryvio
  erzeugt dafuer weder Fixture-Aktivitaet noch produktive Mock-Daten.

## Account und Profile System Visual QA 2026-07-22

Der Account-Bereich wurde auf eine ruhige Systemhierarchie aus Account Header,
Profilzusammenfassung, Membership, Health und Daten, Privacy und Support sowie
einen klar getrennten Logout umgestellt. Einzelne Werte liegen nicht mehr in
grossen gleichgewichteten Cards. Edit-Aktionen sind sekundaer, waehrend Export
und Account-Loeschung sichtbar bleiben.

Code- und Layoutvertraege belegen:

- gemeinsame Web-/Android-Komponenten fuer Header, Profilzusammenfassung,
  Sections und Rows;
- lokalisierte Gewichtsformatierung ohne erfundenen Wochenvergleich;
- responsive einspaltige Profilzusammenfassung unter 520 px;
- mindestens 60 px hohe Account Rows und umbrechende deutsche Langtexte;
- keine aggressive `ULTRA active`-Badge-Hauptaussage;
- keine automatische Uebersetzung nutzergenerierter Zieltexte.

Eine neue visuelle 8/10-Bewertung und neue Screenshots werden nicht behauptet:

- `adb devices` zeigte kein verbundenes Samsung;
- Chrome war geschlossen und die Native-Host-Registrierung der installierten
  ChatGPT-Chrome-Erweiterung war ungueltig;
- es wurde weder auf eine andere Browser-Automation ausgewichen noch ein
  authentifizierter Zustand mit Mock-Daten erzeugt;
- Account/Profile bei 360, 390 und 412 px, Font Scale 1.3/1.5, Offline und
  Android Back bleiben als identische physische Aufnahme offen.

## Devices Health Trust Pass 2026-07-22

Die Devices-Hierarchie wurde von einem optimistischen globalen Sync-Header zu einer kompakten Trust-Summary und einer Signal-Row-Liste umgebaut. Direkt getrennt sichtbar sind:

- Verbindung;
- Berechtigungen;
- verfuegbare Daten;
- aktuelle Daten;
- fuer die aktuelle Decision verwendete Evidence;
- Needs Attention;
- letzter Sync.

Jede Signalzeile zeigt Wert oder ehrlichen Missing-State, Freshness, Permission, Decision-Verwendung, lokalisierte Quelle und nur bei vorhandenem Vertrag eine Repair Action. Farbe ist nicht das einzige Statussignal. Die Darstellung verwendet eine Summary-Surface und ungerahmte, getrennte Rows statt einer Card pro Signal.

Aktuelle visuelle Evidenzgrenze:

- `adb devices -l` zeigte keine Device-Zeile;
- deshalb existieren keine neuen Samsung-Screenshots fuer current, partial oder stale;
- die APK ist gebaut, aber nicht installiert;
- automatisierte responsive, Copy-, Screenreader- und Zustandsvertraege sind bestanden, ersetzen jedoch keine physische visuelle Abnahme;
- keine produktiven Mock-Health-Daten und keine temporaere Screenshot-Route wurden eingefuehrt.

## Today Root Geometry Visual QA 2026-07-22

Same-Viewport-Evidenz auf Samsung SM-S931B:

- `docs/kryvio-wow/evidence/today-geometry-2026-07-22/01-samsung-tr-before.png`: historischer TR-Fehler mit Greeting, Hero, CTA und Plan bei x=0;
- `docs/kryvio-wow/evidence/today-geometry-2026-07-22/10-samsung-tr-final.png`: finaler TR-Cold-Start mit gemeinsamer Root-Grundlinie;
- `docs/kryvio-wow/evidence/today-geometry-2026-07-22/04-samsung-tr-briefing-compact.png`: echter Compact Reopen;
- `docs/kryvio-wow/evidence/today-geometry-2026-07-22/05-samsung-tr-briefing-reduced-motion.png`: unmittelbarer Reduced-Motion-Endzustand;
- `docs/kryvio-wow/evidence/today-geometry-2026-07-22/06-samsung-tr-font-scale-1.3.png`;
- `docs/kryvio-wow/evidence/today-geometry-2026-07-22/07-samsung-tr-font-scale-1.5.png`;
- `docs/kryvio-wow/evidence/today-geometry-2026-07-22/08-samsung-en-after.png`;
- `docs/kryvio-wow/evidence/today-geometry-2026-07-22/09-samsung-de-after.png`.

Sichtbare Bewertung:

- Vorher war das tuerkische Initial `I` mit Punkt am linken Displayrand angeschnitten; Header und Content besassen unterschiedliche Grundlinien.
- Nachher beginnen Greeting, Eyebrow, Hero, Supporting Text, CTA, Readiness und Tagesplan optisch auf derselben Linie wie der Header.
- Die Primary CTA bleibt breit, besitzt aber beidseitig das Root-Padding und beruehrt keine Displaykante.
- Bei 1.3 und 1.5 vergroessert sich die vertikale Scrollhoehe erwartungsgemaess; Kerntexte brechen um, bleiben horizontal vollstaendig sichtbar und sind nicht ellipsiert.
- EN und DE wurden nach echtem Locale-Wechsel jeweils kalt gestartet. Gespeicherte Workout-Namen bleiben als Nutzerinhalt unveraendert.
- Der finale Prozesslog blieb frei von erkannten Runtime-Fatalfehlern.

Das Zwischenbild `02-samsung-tr-after.png` war eine fruehe Debug-Aufnahme und ist keine Abnahme-Evidenz. Die finalen Referenzen sind `10-samsung-tr-final.png` und die zugehoerige Datei `after-final-installed-tr.json`.

## System Starter Plan Localization Visual QA 2026-07-22

Samsung SM-S931B wurde mit derselben vorhandenen Systemvorlage in drei Locales geprueft:

- Deutsch: Today und Training zeigen `Kryvio Ganzkoerper-Einstieg`.
- Englisch: Today und Training zeigen `Kryvio Full Body Starter`.
- Tuerkisch: Today, Training und Plan-Detail zeigen `Kryvio Tuem Vucut Baslangic`.
- Nach Kaltstart blieb die zuvor gewaehlte tuerkische Darstellung erhalten.
- Der Plan-Editor wurde ausschliesslich read-only geoeffnet und per Android Back geschlossen; kein Save sowie keine Plan-, Workout- oder Historienmutation. Die fuer QA gewechselte Locale wurde auf TR zurueckgesetzt.

Akzeptanzbilder liegen unter `docs/kryvio-wow/evidence/starter-plan-localization-2026-07-22/`: `13-de-today-plan-row.png`, `14-de-training-root-fixed.png`, `16-en-today-plan-row.png`, `17-en-training-root.png`, `23-final-tr-today-plan-row.png`, `24-final-tr-training-root.png` und `25-final-tr-plan-detail-readonly.png`.

Die Workout-Session wurde auf dem persoenlichen Konto nicht gestartet. Der Session-Header verwendet denselben zentralen Resolver und ist automatisiert getestet; die physische Session-Evidenz bleibt bis zu einem dedizierten wegwerfbaren QA-Konto offen.

## Offline-, Timeout- und Cold-Error-Komposition 2026-07-22

Historische physische Ausgangsevidenz:

- `docs/kryvio-wow/evidence/state-consistency-2026-07-22/samsung-offline-cold.png`: Cold State mit grossem ungenutztem Leerraum und mittiger Gewichtung
- `docs/kryvio-wow/evidence/state-consistency-2026-07-22/samsung-offline-cache-notice.png`: zu grosser Cached-Hinweis
- `docs/kryvio-wow/evidence/state-consistency-2026-07-22/samsung-reconnected.png`: damalige Timeout-/Reconnect-Komposition

Gerenderte After-Evidenz unter `docs/kryvio-wow/evidence/state-composition-polish-2026-07-22/`:

- `06-after-cold-offline-tr-390x844-cdp.png`
- `07-after-timeout-de-390x844.png`
- `08-after-data-error-en-390x844.png`
- `09-after-auth-error-de-390x844.png`
- `05-after-cached-offline-tr-390x844-cdp.png`
- `10-after-retry-busy-en-390x844.png`
- `11-after-reconnected-tr-390x844.png`
- `12-after-cold-offline-en-font150-390x844.png`
- `13-after-timeout-de-360x568.png`
- `14-after-cold-offline-de-360x780.png`
- `15-after-cold-offline-tr-412x915.png`
- `16-after-timeout-en-reduced-motion-390x844.png`

Messwerte aus der echten CDP-Emulation:

- 390 x 844 Cold State: Oberkante 128 px, Primary Action 56 px hoch, kein horizontaler Overflow.
- 360 x 568 Timeout: Oberkante 40 px, Primary Action 48 px hoch, kein horizontaler Overflow.
- 360 x 780 und 412 x 915: kein horizontaler Overflow.
- Schriftfaktor 1.5: Kerncopy und beide Aktionen bleiben vollstaendig sichtbar.
- Reduced Motion: Media Query aktiv, gleiche Informationshierarchie, kein Overflow.

Die After-Bilder sind lokale gerenderte Komponenten-QA, keine physische Samsung-Abnahme. Das Telefon ist laut Nutzer derzeit nicht angeschlossen; Installation, TalkBack, Rotation und kontrollierter echter Reconnect bleiben deshalb offen. Es wurden keine Mock-Health-Werte, Recommendations oder Produktdaten erzeugt.

## Morning Briefing Physical Motion QA Attempt 2026-07-22

Vorhandene historische physische Standbilder unter `docs/kryvio-wow/evidence/today-geometry-2026-07-22/` belegen einen Compact Reopen, den statischen Reduced-Motion-Endzustand sowie stabile Today-Geometrie. Sie sind kein 60-FPS-Nachweis der aktuellen Full-, Compact- oder Update-Sequenz.

Die angeforderte aktuelle Video- und Frame-Matrix konnte nicht erzeugt werden, weil `adb devices -l` keine Device-Zeile lieferte. Damit bleiben offen:

- Full Entry, Greeting, Marker, echte Steps, Decision, CTA und Transition zu Today;
- Compact Reopen in der aktuellen APK;
- Update Reopen mit echtem `reopensBriefing=true`-Event;
- physisches Reduced Motion;
- Skip waehrend Step 1 und Decision;
- Android Back, Background/Foreground, Display aus/an und Rotation;
- TalkBack-Lesereihenfolge und finale einmalige Statusmeldung.

Es wurde keine sichtbare Dauer gemessen und keine 8/10- oder Frame-Perfect-Abnahme behauptet. Ohne Videoevidenz blieben alle Motion-Timings unveraendert. Der Update-Modus wurde nicht mit Mock-Activity oder manipulierten Produktdaten erzwungen.

## Atomic Locale Physical QA Attempt 2026-07-22

Der automatisierte Render-Trace prueft vier sichtbare React-Snapshots in der Reihenfolge EN -> DE -> TR -> EN. Jeder Snapshot enthaelt ausschliesslich Systemmarker seiner aktiven Locale; ein alter serverseitiger Product-Truth-Locale-Wert kann Greeting, Decision, CTA, Readiness und Evidence nicht mehr zurueckhalten.

Die angeforderte physische 120-FPS-Aufnahme konnte nicht erstellt werden. Nach `adb kill-server`, `adb start-server`, PnP-Pruefung und ADB-mDNS-Suche war weder ein USB- noch ein Wireless-Android-Geraet sichtbar. Daher bleiben Frame-fuer-Frame-Pruefung, Scrollposition, schwarzer/weisser Zwischenframe, physischer Tabwechsel und Netzwerk-Trace offen. Es wurden keine Screenshots oder Videoergebnisse vorgetaeuscht.

## Final Runtime Regression Visual QA 2026-07-23

Aktuell gerenderte Same-Screen-Evidenz bei 390 x 844 CSS px:

- `output/playwright/final-runtime-regression-2026-07-23/demo-food-en-390x844.png`
- `output/playwright/final-runtime-regression-2026-07-23/demo-food-de-390x844.png`
- `output/playwright/final-runtime-regression-2026-07-23/demo-food-tr-390x844.png`

Sichtbare Ergebnisse:

- Englisch zeigt `Grilled chicken`, `Basmati rice` und `Tomato salad`.
- Deutsch zeigt `Gegrilltes Haehnchen`, `Basmatireis` und `Tomatensalat`.
- Tuerkisch zeigt `Izgara tavuk`, `Basmati pirinci` und
  `Domates salatasi`.
- Header, Food-Namen, Source-Copy, Makro-Labels, Disclaimer und Aktionen sind
  innerhalb jedes stabilen Screens in genau einer Systemlocale sichtbar.
- Lange deutsche und tuerkische Texte umbrechen ohne horizontalen Overflow.
- Es gab keine Browser-Console-Errors.
- Die Bilder verwenden den explizit synthetischen, nicht persistierenden
  Public-Demo-Datensatz. `Mahlzeit bestaetigen` wurde nicht ausgefuehrt.

Diese Bilder belegen ausschliesslich den locale-sicheren Demo-Food-Pfad. Sie
belegen weder einen authentifizierten Meal-Timeline-Eintrag noch eine
Uebersetzung von Nutzerinhalt. Der unveraenderte User-/Provider-Name-Vertrag
ist automatisiert getestet; es wurden keine gespeicherten Mahlzeiten mutiert.

Aktuelle physische Installationsevidenz:

- Samsung SM-S931B (`RFCY30S2LDW`) wurde nach dem ersten blockierten Versuch
  von ADB erkannt.
- `adb install -r` bestand mit `Success`; App-Daten und authentifizierte
  Session blieben erhalten.
- Version 45.1 / Code 46 wurde aus dem installierten Package gelesen.
- `com.kryvio.app/.MainActivity` startete kalt in 411 ms Android-Activity-Zeit.
- Der sichtbare Screen zeigte das deutsche Full-Briefing mit realem
  bestehenden Accountzustand.
- Screenshot:
  `output/android/final-install-2026-07-23/kryvio-final-install.png`
- Der kurze Installationslog enthielt keinen FATAL-, AndroidRuntime-, ANR- oder
  Prozessabsturz-Treffer.

Weiterhin offene physische Evidenz:

- 120-FPS-Locale-/Tabaufnahmen sowie 60-FPS-Briefing-/Cold-Startaufnahmen
  wurden nicht erzeugt.
- Cold Start, Cached Start, Root Tabs, Evidence Sheet, Full/Compact/Update,
  Reduced Motion, Font Scale 1.3/1.5, Android Back und Offline/Reconnect wurden
  auf dem aktuellen APK nicht physisch abgenommen.
- Der Update-Briefing-Modus wurde nicht mit Mock Activity, manipuliertem
  Receipt oder Product-Truth-Aenderung erzwungen.

Damit ist die visuelle Abnahme **teilweise bestanden**: die aktuelle
DE-/EN-/TR-Meal-Demo sowie Installation, deutscher Full-Briefing-Start und
kurzer Crash-Audit sind belegt. Die verlangte vollstaendige Samsung-Runtime-
und Video-Matrix bleibt offen und darf noch nicht als finale 8/10- oder
Release-Abnahme gewertet werden.

## P0 Touch Runtime QA 2026-07-23

Physisch auf Samsung SM-S931B verifiziert: Bottom Navigation fuer Today,
Nutrition, Training, Recovery und Coach; Account-Back; Android-Back aus
Recovery; Quick-Add-Open/Close; kein aktiver Sheet-, Briefing-, Scanner- oder
Loading-Layer nach dem Close. Die QA verwendete echte Android-Touches nur bei
verifiziertem `com.kryvio.app`-Eingabefokus.

Noch offen: 120-FPS-Video, Full/Compact/Update-Briefing, Offline/Reconnect,
Reduced Motion, Font Scale 1.3/1.5, Screenshots der kompletten Write- und
Scanner-Flows. Diese Zustande werden nicht mit dem persoenlichen Konto
erzwungen.

Aktuelle P0-Screenshots nach der Root-Navigation-Reparatur:

- `output/android/p0-touch-fix-2026-07-23/today-touch-fixed.png`
- `output/android/p0-touch-fix-2026-07-23/nutrition-touch-fixed.png`
- `output/android/p0-touch-fix-2026-07-23/recovery-touch-fixed.png`

Today, Nutrition und Recovery zeigen jeweils einen konsistenten Root-Header,
aktiven Bottom-Tab und passenden Content. Die Recovery-Aufnahme entstand nach
einem kalibrierten echten Android-Tap; dabei wurden keine Daten geschrieben.

## P0 Reliability Structural Device QA 2026-07-25

Die aktuelle Abnahme verwendet reale Android-Touches und DOM-/UI-Tree-
Geometrie, nicht Screenshot-Koordinaten. Der QA-Build protokolliert nur
strukturelle Action-, Screen-, Overlay- und Hit-Test-Metadaten.

- 50/50 Root-Tab-Uebergaenge bestanden.
- Bei jedem Frame-Snapshot waren Route, aktiver Tab, Screen und Content Key
  kohaerent.
- Morning Briefing oeffnete als `fullscreen`; Android Back entfernte den
  Layer.
- Quick Add oeffnete als `sheet`; Android Back entfernte den Layer und stellte
  die Root-Hitboxen wieder her.
- Account oeffnete als Detailroute; Android Back kehrte zu Today zurueck.
- Ein Offline-Kaltstart zeigte Cached Today und die Decision mit sichtbarem
  Offline-State. Nach wiederhergestellter Verbindung fuehrte der primaere Retry
  zu einem kohaerenten Root-Screen mit Status `reconnected`.
- Kein geschlossenes Sheet, Modal oder Fullscreen-Flow blieb als unsichtbarer
  Touch-Faenger gemountet.

Nicht-sensitive strukturelle Evidenz:

- `artifacts/p0-reliability/final-root-tabs-50.json`
- `artifacts/p0-reliability/final-briefing-open-second.json`
- `artifacts/p0-reliability/final-briefing-after-back-second.json`
- `artifacts/p0-reliability/final-quick-add-open.json`
- `artifacts/p0-reliability/final-quick-add-after-back.json`
- `artifacts/p0-reliability/final-account-open.json`
- `artifacts/p0-reliability/final-account-after-back.json`
- `artifacts/p0-reliability/final-offline-cached-start-v2.json`
- `artifacts/p0-reliability/final-reconnect-retry-tap.json`
- `artifacts/p0-reliability/final-reconnect-recovered.json`
- `artifacts/p0-reliability/final-ui.xml`

Es wurde kein neuer Screenshot mit privaten Health-, Account- oder
Trackingwerten in die teilbare Dokumentation aufgenommen. 120-FPS-Video,
TalkBack, Grossschrift und die mutierenden Golden Paths bleiben als
separate QA-Matrix offen.

## Historical Premium Membership Browser QA 2026-07-26

QA-only-Harness:

- `mobile/membership-visual-qa.html`
- `mobile/src/membership-visual-qa.tsx`
- keine Produktnavigation, keine Nutzerdaten, keine persistierten Daten
- synthetischer Providerpreis ist sichtbar als QA-Label markiert und wird nur
  zur Layoutpruefung verwendet
- Prepared Activity ist immer leer; es wird kein Ereignis simuliert

Zentrale Screenshots unter
`output/playwright/membership-premium-2026-07-26/`:

- `free-ready-en-ultra-final-360x800.png`
- `pro-ready-en-ultra-final-390x844.png`
- `ultra-ready-en-ultra-final-412x915.png`
- `pro-ready-de-pro-final-390x844.png`
- `ultra-ready-tr-ultra-final-390x844.png`
- `ultra-ready-de-ultra-font15-final-360x800.png`
- `pro-ready-en-ultra-reduced-final-390x844.png`
- `ultra-locked-de-free-commerce-390x844.png`
- `ultra-error-en-free-commerce-390x844.png`
- `ultra-loading-en-free-commerce-390x844.png`
- `ultra-pending-en-free-commerce-final-390x844.png`
- `ultra-grace-en-ultra-final-390x844.png`
- `ultra-expired-en-ultra-final-390x844.png`
- `ultra-ready-en-ultra-account-390x844.png`
- `pro-ready-en-ultra-paywalls-390x844.png`
- `ultra-ready-en-ultra-paywalls-390x844.png`

Planwechsel-Aufnahmen:

- `free-pro-motion-60fps.mp4`
- `pro-ultra-motion-60fps.mp4`
- `ultra-pro-motion-60fps.mp4`
- `pro-ultra-reduced-60fps.mp4`

Die JSON-Nachweise neben jedem Artefakt enthalten Viewport, Overflow,
selektierten Plan, Pointer-Hit-Tests, Motion und finalen Interaktionszustand.
Alle geprueften Faelle bestanden. Eine Aufnahme mit echter Prepared Activity
und die physische Samsung-Matrix waren in diesem ersten Browserlauf offen;
beides wurde nicht nachgestellt. Die nachfolgende Final-Hierarchy-Matrix
supersedes diese offenen Membership-Punkte.

## Historical predecessor: Membership Final Hierarchy Visual QA 2026-07-26

Dieser Abschnitt dokumentiert den unmittelbar vorherigen Build mit SHA-256
`43CF915B8408F62C51790E541409CB6820D41A8F51FFD5CC96EEE570A11AB98E`.
Die aktuelle Membership-Wahrheit steht am Anfang dieses Dokuments.

### Browser

Vorgaengerevidenz:

- `output/playwright/membership-final-polish-2026-07-26/`
- `free-preview-en-360x780.png`
- `pro-preview-en-390x844.png`
- `ultra-current-en-412x915.png`
- `ultra-current-de-font-13-360x780.png`
- `ultra-current-tr-font-15-360x780.png`

Messwerte:

- kein horizontaler Overflow bei 360, 390 oder 412 CSS px;
- alle Pointer-Checks bestanden;
- Selector-Gesamthoehe rund 74 CSS px, einzelne Tabs 66 CSS px;
- Hero-Hoehe innerhalb jeder Transition stabil;
- Normal, Rapid, Font Scale 1.3/1.5 und Reduced Motion: 0 Blank Frames,
  0 Selector-/Hero-Mismatches, 0 px Settle-Delta;
- Free verwendet keinen Glow.

Transition-Artefakte:

- `free-pro-ultra-pro-free-motion-60fps.mp4`
- `free-pro-ultra-motion-60fps.mp4`
- `free-pro-ultra-pro-free-reduced-60fps.mp4`
- `free-pro-ultra-pro-free-motion-font-13-60fps.mp4`
- `free-pro-ultra-pro-free-motion-font-15-60fps.mp4`

### Samsung SM-S931B

Vorgaengerevidenz:

- `output/android/membership-final-polish-physical-2026-07-26/`
- APK SHA-256:
  `43CF915B8408F62C51790E541409CB6820D41A8F51FFD5CC96EEE570A11AB98E`
- Android 16, Display 1080 x 2340, physischer Membership-Viewport entspricht
  360 CSS px Breite.

Physisch bestanden:

- Free, Pro und Ultra;
- Free -> Pro -> Ultra -> Pro -> Free;
- Scrollen und 30 Sekunden Inaktivitaet;
- Background/Foreground;
- Fair Use und Android Back;
- Manage Subscription;
- Restore Purchases mit ehrlichem No-Purchase-Ergebnis;
- Font Scale 1.3 und 1.5 ohne horizontales Clipping;
- Reduced Motion mit finalem Hero bereits in der 80-ms-Aufnahme;
- Touch-Hits ueber Selector-, Gradient-, Glow- und Signature-Layern.

Aufnahmen:

- `membership-plan-switches-60fps.mp4` ist die physische VFR-Quellaufnahme
  aus scrcpy. Statische Frames werden vom Android-Encoder nicht kontinuierlich
  ausgegeben.
- `membership-plan-switches-60fps-cfr.mp4` ist die verifizierte 60-fps-
  Ableitung fuer die Frame-Inspektion.
- `membership-plan-switches-transition-15fps-contact.png` zeigt den
  tatsaechlichen Wechselabschnitt; kein leerer Hero ist sichtbar.
- `font13-membership.png`, `font15-membership.png` und
  `reduced-pro-80ms.png` belegen die Accessibility-Zustaende.

Runtime:

- kein Crash, ANR oder TypeError von `com.kryvio.app`;
- ein `FATAL EXCEPTION: UiAutomation` gehoert zum externen ADB-Hilfsprozess;
- kontrollierter Native-Frame-Sample: 0 Missed VSync, 0 High Input Latency,
  0 Slow UI Thread; die fuenf erfassten Activity-Frames waren als Slow Draw
  Commands markiert. Dieser kleine WebView-unvollstaendige Sample ist kein
  FPS-Benchmark.

Nach der QA wurden Font Scale und alle drei Animationsskalen auf die
Ausgangswerte 1.0 beziehungsweise 0.5 zurueckgesetzt.

### Historische Baseline

Das zuvor physisch gepruefte APK mit SHA-256
`9284C213C199F587E4ED4001BC6EF038AF847437E45774458114A4D6B24C6FC4`
bleibt unter `output/android/membership-premium-physical-2026-07-26/`
erhalten. Es ist nicht das aktuelle Final-Hierarchy-Artefakt.

## Controlled Preview QA Device Boundary - 2026-07-27

- Samsung SM-S931B, Android SDK 36, per ADB verbunden.
- Aktuelles APK erfolgreich mit `adb install -r` installiert.
- Lokaler und installierter SHA-256:
  `24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C`.
- Keine App-Navigation oder Account-Interaktion in eine unbekannte,
  moeglicherweise private bestehende Session.
- Keine Screenshots, Videos oder UI-Dumps mit Accountdaten erzeugt.
- Membership-, Reduced-Motion- und Runtime-Evidenz aus dem vorherigen
  nicht-destruktiven Pass bleibt gueltig; sie wurde in diesem blockierten
  Preview-Pass nicht als neue Evidenz ausgegeben.
- Mutierende visuelle Golden Paths bleiben blockiert, bis QA-Secrets und
  erwarteter Preview-Ref lokal sicher vorliegen.
