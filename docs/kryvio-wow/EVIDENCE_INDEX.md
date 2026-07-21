# Kryvio - Evidence Index

Stand: 2026-07-19

Die vollstaendige aktuelle Befundmatrix steht in [TEST_EVIDENCE.md](./TEST_EVIDENCE.md). Die Ausgangsbewertung steht in [INITIAL_SCORECARD.md](./INITIAL_SCORECARD.md).

## Evidenzklassen

1. **Runtime:** physisches Samsung oder Production beobachtet.
2. **Automatisiert:** Test, Typecheck, Lint oder Build.
3. **Code:** Implementierung, Schema oder Konfiguration inspiziert.
4. **Extern offen:** Store, Legal, Mailprovider, iOS oder reale fremde Accounts nicht verifiziert.

## Aktuelle Android-Evidenz

Pfad: `artifacts/kryvio-wow-part-01/current-2026-07-19/`

| Dateien | Nachweis |
| --- | --- |
| `01-today.png` bis `05-coach.png` | alle Root Screens, gemeinsame Readiness 33-55 und Decision |
| `06-account.png`, `07-account-lower.png`, `08-membership.png` | Account-Hierarchie und Ultra-Beta-Status |
| `11-ai-food-scan-entry.png` | Kamera-/Galerie-Einstieg |
| `15-barcode.png` bis `17-barcode-200g.png` | EAN-Aufloesung und korrekte 100->200-g-Skalierung |
| `18-food-search.png`, `19-food-search-results.png` | internationale Suche, lokale und USDA-Resultate |
| `20-checkin-step1.png`, `21-body-map-front.png` | Check-in und Body Map |
| `22-devices.png` | reale Health-Signaldiagnose und missverstaendliche 10/10-Copy |
| `23-supplements.png`, `24-supplement-form.png` | Routinen und numerisches Eingabeformular |
| `25-training-plans.png` | strukturierter Plan Builder |
| `26-coach-response.png`, `27-coach-photo-fallback.png` | reale Coach-Antwort und sicherer Foto-Fallback |
| `28-large-font.png` | Grossschrift-Fehler in Bottom Navigation |
| `29-webview-320x568.png` | kleine WebView-Simulation und Headerdichte |
| `30-keyboard-search.png` | Tastatur-/Suchlayout |
| `31-offline-food-search.png` | falsche Offline-Fehlersemantik |

Nicht geteilt werden Profile-/Picker-Screenshots mit Email, Namen oder privaten Galerie-Thumbnails.

## Technische Baseline

| Gate | Ergebnis |
| --- | --- |
| Tests | 60/60 Dateien, 247/247 Tests |
| Product UI Subset | 8/8 Dateien, 17/17 Tests; keine gerenderte Widget-Suite |
| TypeScript | erfolgreich |
| ESLint | 0 Fehler, 19 Warnungen |
| Next Build | 48 Seiten, erfolgreich |
| Mobile Build | 304 Module, erfolgreich |
| Android Debug | APK 55,424,660 Bytes |
| Android Release | AAB 35,681,245 Bytes; ohne Release-Keystore nicht Play-signiert |
| Production Dependencies | 0 bekannte npm-Schwachstellen |

## Live verifiziert

- Owner-AAL2 und Android Bootstrap.
- alle fuenf Root Screens plus Account/Membership.
- Health Sync mit Sleep, RHR, Heart Rate und Steps; HRV/aktuelle Active Energy/Training ohne Daten.
- Food Search `banana`.
- Barcode `3017620422003` als Nutella.
- 100-g- auf 200-g-Naehrwertskalierung.
- AI/Coach Non-food Safe Reject.
- echte Coach-Textantwort mit Evidence/Actions.
- Plan-Builder, Check-in/Body Map und Supplement-Form als nicht gespeicherte Durchlaeufe.
- Grossschrift, Tastatur, 320x568-WebView und kontrollierter Offlinefall.

## Nicht als abgeschlossen belegt

- Fresh Signup/Legal/Onboarding bis Starterplan.
- echtes Food-Foto bis Meal Save/Reload/Live Replan.
- Barcode-Kamera bis persistierte Mahlzeit.
- Workout Start/Satz/Pause/Restart/Restore/Finish.
- Coach Action Apply/Reload.
- zwei Accounts mit pending Queue.
- Datenschutzexport und Account-Loeschung mit QA-Konto.
- Play Billing/Restore im Internal Track.
- vollstaendiger TalkBack-/Reduced-Motion-Durchlauf.
- iOS Runtime.

## Infrastruktur

- Vercel Production und Preview waren `Ready`.
- Stable Alias: `https://kryvio-v24-adaptive-i18n.vercel.app`.
- Supabase-Projekt in EU Central, 50/50 auditierten Public-Tabellen mit RLS.
- 79 Supabase Performance-Advisories und deaktivierte Leaked-Password-Protection bleiben offen.
- Checkout besitzt keine verwendbare Git-Metadatenbank; Diff-/Commit-Provenienz ist nicht belegbar.
