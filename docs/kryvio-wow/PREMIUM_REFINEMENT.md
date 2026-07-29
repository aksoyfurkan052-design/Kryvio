# Kryvio - Premium UI/UX Refinement

Stand: 2026-07-21

## Ziel und Grenze

Dieser Pass verdichtet die vorhandene Kryvio-Oberflaeche, ohne Product Truth, Readiness, Recommendations, Confidence, Entitlements, Billing oder Serververtraege zu veraendern. Es wurden keine produktiven Mock-Daten, keine neuen Health-Aussagen und keine neue Abo-Logik eingefuehrt.

## Umgesetzt

- Today und Recovery verwenden eine typografische, ungeframte Hauptaussage statt einer alles umfassenden Mega-Card.
- Readiness bleibt auf Today sekundaer zur Tagesentscheidung; technische Details bleiben hinter Disclosure.
- Nutrition beginnt mit verbleibenden Kalorien und Protein sowie kompakten Makrobalken; der leere Kalorienring wurde aus dem Header entfernt.
- Mahlzeiten, Health-Quellen, Supplemente, Account-Funktionen und Settings verwenden kompakte Rows beziehungsweise Gruppen statt gleichwertiger Card-Waende.
- Training zeigt konkrete Einheitsdaten; Sessions unter einer Minute werden als unvollstaendig statt als abgeschlossen dargestellt.
- Coach startet mit lokalisierten, direkt ausfuehrbaren Fragen und fokussiert Native-Prompts eindeutig in der Eingabe.
- Analytics zeigt eine belegbare Hauptmetrik und legt weitere Metriken progressiv offen.
- Loading-, Empty- und Error-Zustaende wurden fuer Supplements und weitere migrierte Bereiche erhalten oder ergaenzt.
- DE, EN und TR verwenden konkrete Produkttexte. Auch der oeffentliche Demo-Flow lokalisiert Fokus, Status, Lebensmittel, Quellen, Bildbeschreibung und Einheiten.
- Reduced Motion bleibt wirksam; der gerenderte 390-px-Demo-Lauf zeigte null laufende Animationen und keinen horizontalen Overflow.

## Geaenderte Schichten

- gemeinsame Product-UI: `packages/product-ui/src/screens.tsx`, `data-viz.tsx`, `copy.ts`, `daily-copy.ts` und `tokens.css`;
- Web-Fachseiten: Coach, Nutrition, Training, Devices, Supplements und Settings;
- Native: `mobile/src/App.tsx`, `secondary.tsx` und `styles.css`;
- Web-Systemstil: `app/globals.css`;
- oeffentliche QA-Demo: `components/demo/DemoExperience.tsx`;
- Regression: `packages/product-ui/src/premium-refinement.test.ts`.

## Automatisierte Evidenz

| Gate | Ergebnis |
| --- | --- |
| `npm.cmd test` | Exit 0; 93/93 Testdateien, 405/405 Tests |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next 15.5.19; 48 Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; 338 Module; groesster JS-Chunk 416,88 kB |
| `npm.cmd run sync --workspace mobile` | Exit 0; 107 Assets; Android, iOS und Web synchronisiert |
| `mobile/android/gradlew.bat :app:assembleDebug --console=plain` | Exit 0; 210 Tasks; 22 ausgefuehrt |

## Visuelle Evidenz

Die folgenden Bilder stammen aus dem frisch gebauten lokalen Production-Server auf `/demo`. Die Demo ist absichtlich synthetisch und nicht persistent; sie belegt Layout, Lokalisierung und Interaktion, aber keine authentifizierten Product-Truth-Daten.

- `output/playwright/premium-refinement/demo-390x844-de.png`
- `output/playwright/premium-refinement/demo-1440x900-de.png`
- `output/playwright/premium-refinement/demo-360x800-tr.png`
- `output/playwright/premium-refinement/demo-food-390x844-de.png`
- `output/playwright/premium-refinement/demo-workout-390x844-de.png`
- `output/playwright/premium-refinement/demo-workout-390x844-de-reduced-motion.png`

Ergebnis: kein horizontaler Overflow, keine Console-Warnungen oder -Fehler, klare Hauptaktion und kontrollierte Umbrueche. Die Full-Page-Hoehen dokumentieren den echten Inhalt und sind nicht als 844-px-Screenshothoehe zu interpretieren.

## Android-Artefakt

- Pfad: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.447.795 Bytes
- SHA-256: `A6DB89CAA958D14DAF7AF17C183EBEB4B0A5AF6EA39C1085BDD8100AC9E14C4C`
- Build-Zeitpunkt: 2026-07-21 18:07:19 +02:00

Das Samsung ist nicht verbunden. Installation, Start, authentifizierte Screens, TalkBack, Schriftfaktor 1.3/1.5 und physische Offline-/Stale-Zustaende werden deshalb nicht als bestanden markiert.

## Ehrliche Bewertung

| Bereich | Score | Begrenzung |
| --- | ---: | --- |
| Gemeinsame UI-Foundation | 8/10 | Code, Tests und Demo-Evidenz gruen; vollstaendiger Screen-Hardcode-Audit bleibt offen |
| Today und Morning Briefing | 7/10 | Hierarchie und gemeinsame Tokens verbessert; aktueller authentifizierter After-Screenshot fehlt |
| Recovery und Readiness | 7/10 | kompakter Vertrag und bestehender Meter erhalten; neue physische Zustandsmatrix fehlt |
| Nutrition | 7/10 | Metric-first Header und kompakte Erfassung implementiert; realer Meal-/Scan-Golden-Path offen |
| Training | 7/10 | konkrete Copy und unvollstaendige Sessions korrigiert; Session-Restore-E2E offen |
| Coach | 7/10 | direkte Prompts und kompakte Startansicht; echter Provider-/Action-E2E offen |
| Analytics | 7/10 | Berichtshierarchie verbessert; authentifizierte 7/30/90-Tage-Evidenz offen |
| Account, Devices, Settings, Supplements | 7/10 | Card-Dichte reduziert; physische Detail- und Accessibility-Matrix offen |
| Oeffentliche Demo | 8/10 | DE/TR/EN, 360/390/1440 und Reduced Motion gerendert; keine echte App-Session |
| Accessibility | 7/10 | 48-dp-, Semantik- und Reduced-Motion-Vertraege vorhanden; TalkBack und Grossschrift physisch offen |

Eine app-weite 8/10-Bewertung wird ohne aktuelle authentifizierte Web- und Samsung-Screenshots nicht behauptet.

## Offene Blocker

1. Das Samsung wurde fuer den Subscription- und Today-Cleanup-Pass erneut verbunden, bebaut und physisch geprueft. Die vollstaendige app-weite Accessibility- und Offline-Matrix bleibt dennoch offen.
2. Ein dediziertes Judge-/QA-Konto ist nicht im Repository gespeichert; authentifizierte Web-Screens werden nicht mit privaten Zugangsdaten erzeugt.
3. Nutrition, Dashboard, Training, Coach und weitere schwere Web-Routen liegen mit 561 bis 581 kB First Load JS weiter ueber dem 500-kB-Ziel.
4. Ein identischer aktueller Pre-Pass-Render wurde vor den Aenderungen nicht aufgenommen. Es wird deshalb keine erfundene prozentuale Card-/Border-Reduktion behauptet.
5. Reale Food-Scan-, Barcode-, Health-, Workout-, Coach-Action- und Persistenz-Golden-Paths bleiben Release-Gates.
6. Es erfolgte kein Deployment und keine Production-Promotion.

## Today Secondary Information Cleanup 2026-07-21

Dieser fokussierte Pass veraendert weder Product Truth noch Recommendation-, Readiness-, Prepared-Activity-, Subscription- oder Morning-Briefing-Logik.

Umgesetzt:

- Today folgt jetzt strikt der Reihenfolge Begruessung, Fokus, eine Primary Action, kompakte Readiness, Tagesplan, echte vorbereitete Aktivitaet und sekundaere Details.
- `Why?` ist eine Tertiary Action; der Berechnungszeitpunkt wurde aus dem Hero in das Evidence Sheet verschoben.
- Signale und Datenbasis wurden in ein gemeinsames geschlossenes Disclosure `Today's signals` / `Heutige Signale` / `Bugunun sinyalleri` ueberfuehrt.
- `Prepared by Kryvio` rendert weiterhin nur bei echten gelieferten Events; ein leerer Zustand erzeugt keinen Placeholder.
- Evening Reflection erscheint nur noch im zentral bestimmten Evening-Period-State.
- Unavailable Readiness zeigt im Bogen einen neutralen Strich statt den langen Status in den Meter zu pressen. Der vollstaendige Status und die Screenreader-Zusammenfassung bleiben erhalten.
- DE, EN und TR verwenden zentrale Copy fuer Signals und `How Kryvio decided`.

Messbare kontrollierte QA-Fixture:

- 360, 390 und 412 CSS-Pixel: kein horizontaler Overflow;
- Font Scale 1.3 und 1.5: Primary Action sichtbar, Readiness-Range ohne Umbruch, kein horizontaler Overflow;
- leerer Prepared-State: kein Modul und kein Placeholder;
- identischer 390-px-Inhalt: Scrollhoehe von 1.446 auf 1.035 Pixel reduziert, also 411 Pixel beziehungsweise 28,4 Prozent weniger vertikale Last;
- maximal eine Hero-Surface und genau eine dominante Primary Action above the fold.

Physisch auf Samsung SM-S931B belegt:

- aktuelle APK per `adb install -r` installiert und mit bestehender authentifizierter Session gestartet;
- Today mit echter Product Truth, kompakter Readiness und Tagesplan;
- echte Prepared Activity, geschlossenes Signals-Disclosure, reale current/missing/stale Signalzustaende und Evidence Sheet;
- Android Back schliesst zuerst das Evidence Sheet;
- der beim ersten Geraetelauf gefundene unavailable-Readiness-Overflow wurde repariert, neu gebaut, installiert und erneut aufgenommen;
- kontrollierter Prozesslog ohne FATAL-, AndroidRuntime-, Uncaught-, TypeError-, ReferenceError- oder ANR-Treffer.

Es erfolgte kein Deployment und keine Production-Promotion. TalkBack sowie ein kontrollierter physischer Offline-State bleiben offen.
