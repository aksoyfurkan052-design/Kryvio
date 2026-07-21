# Kryvio - Visual QA

Stand: 2026-07-21

## Methode

Die aktuelle installierte Android-App wurde auf einem Samsung SM-S931B geprueft. Zusaetzlich wurden Android-Grossschrift (`1.3` und `1.5`), deaktivierte Systemanimationen, aktives Keyboard, kontrollierter Offlinezustand und eine 320x568-WebView-Simulation verwendet. Systemwerte wurden nach dem Test zurueckgesetzt. Before/After und Root-Screens wurden bei identischem Viewport zusammen verglichen. Screenshots sind Evidenz, aber kein Ersatz fuer TalkBack-, Interaction- oder Persistenztests.

## Gesamturteil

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

### Account und Membership

- Plan und Module sind auffindbar, Logout ist vorhanden.
- Account nutzt zu grosse Hero-/Feature-Card-Flaechen fuer eine Systemseite.
- Detail-Screens verwenden nach Part 4 eine eindeutige Zuruecknavigation; die Root-Navigation bleibt dort verborgen.
- Membership zeigt Closed-Beta-Ultra ehrlich; Kauf bleibt gesperrt.

**Status:** Beta-quality, 5-5.5/10. Evidenz: `06`, `07`, `08`.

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
