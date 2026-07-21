# Kryvio - Quality Baseline

Stand: 2026-07-19

Die detaillierte 42-Punkte-Bewertung ist [INITIAL_SCORECARD.md](./INITIAL_SCORECARD.md). Aktueller ungewichteter Wert: **5.04/10**.

## Technische Gates

| Gate | Ergebnis | Beleg |
| --- | --- | --- |
| Unit-/Domain-Tests | Gruen | 60/60 Dateien, 247/247 Tests |
| TypeScript | Gruen | `npm.cmd run typecheck` |
| ESLint | Gruen mit Schulden | 0 Fehler, 19 Warnungen |
| Next Production Build | Gruen | 48 Seiten |
| Mobile Build | Gruen | 304 Module |
| Android Debug | Gruen | APK gebaut und installierte App startet |
| Android Release | Gelb | AAB gebaut, kein Release-Keystore |
| Production Dependencies | Gruen | 0 bekannte npm-Schwachstellen |
| Component-/E2E-Gate | Rot | keine gerenderte Component- oder automatisierte E2E-Suite |
| Multi-Account-Isolation | Rot | globale Offline-/Health-Queues |
| Public Legal | Rot | Betreiber-Platzhalter und Fachpruefung offen |
| Billing | Rot | echte Storekataloge/Kauf/Restore nicht belegt |

## Produktqualitaet

| Dimension | Urteil | Wichtigster Befund |
| --- | --- | --- |
| Produktkern | Mittel bis stark | Decision, Recovery, Nutrition, Training und Coach sind verbunden |
| Datenvertrauen | Mittel | keine Fake-HRV; Confidence/Freshness-Semantik widerspruechlich |
| Nutrition | Mittel bis stark | Search, Barcode und Scaling funktionieren; Scan/Save-E2E offen |
| Recovery | Mittel bis stark | Range und Evidence; Health-Status zu global |
| Training | Mittel | strukturierter Builder; Live Session/Restore unbewiesen |
| Coach | Mittel | reale Antwort/Actions; Confidence-Widerspruch und Action-E2E offen |
| Offline/Privacy | Schwach | account-ungebundene, teils unverschluesselte Queues |
| Accessibility | Mittel bis schwach | Grossschrift bricht Tablabels; TalkBack offen |
| Web/Native-Paritaet | Mittel | gemeinsame Contracts, parallele Screencontroller |
| Ultra | Mittel | echte Intelligence vorhanden, aber uebernommene Arbeit zu wenig sichtbar |

## Release-Wahrheit

- **Owner-Single-Account:** bedingt testbar.
- **Fuenf externe Closed-Beta-Tester:** No-Go bis Account-Isolation und Kern-E2E.
- **Public Beta:** No-Go.
- **Paid Launch:** No-Go.

Die fruehere Formulierung `solide Closed-Beta-Qualitaet` war fuer einen Multi-Account-Test zu optimistisch und ist durch dieses strengere Urteil ersetzt.
