# Kryvio - External Blockers

Stand: 2026-07-19

Diese Punkte koennen nicht durch lokalen UI-Code glaubwuerdig als abgeschlossen markiert werden.

## Legal und Betrieb

| Blocker | Benoetigter Input / Owner | Warum extern | Freigabebeleg |
| --- | --- | --- | --- |
| finale Betreiberangaben | Anbietername, Rechtsform, ladungsfaehige Adresse, Land, optionale Register-/UID-Daten | im Repository absichtlich nicht hartcodiert | gesetzte Production-Konfiguration und sichtbarer Legal-Smoke |
| fachliche Pruefung von Impressum, Datenschutz, AGB, Widerruf | qualifizierte juristische Pruefung fuer Oesterreich/EU und tatsaechliches Geschaeftsmodell | Codereview ersetzt keine Rechtsberatung | versionierte Freigabe mit Datum/Owner |
| Supportprozess | Zielpostfach hinter `support@kryvio.app`, SLA und Datenzugriff | Mailrouting/Betrieb ausserhalb des Repos | Testmail, Antwortprozess, Zugriffskontrolle |
| Gesundheits-/Wellness-Produktgrenzen | Product Safety/Legal Owner | Texte sind technisch implementierbar, fachliche Release-Freigabe extern | freigegebene Safety Copy und Eskalationsregeln |
| Minderjaehrige | Produkt-/Legal-Entscheidung | aktuelle Annahme ist 18+; oeffentliche Unter-18-Unterstuetzung waere neue Rechts-/Safety-Entscheidung | dokumentiertes Age Gate und Policy |

## Google Play und Android

| Blocker | Benoetigt | Freigabebeleg |
| --- | --- | --- |
| Release Signing | sicher verwahrter Keystore, Alias und CI-Secrets | reproduzierbar signiertes AAB, Signatur geprueft |
| Play-Produkte | `kryvio_pro`, `kryvio_ultra`, Offers/Regionen/Preise im echten Katalog | Internal-Test-Account sieht lokalisierte Preise |
| Play Service Account | Least-Privilege API-Zugang fuer Serververification | verifizierter Purchase Token ohne Client-Tiervertrauen |
| RTDN | Pub/Sub Topic, Endpoint-Authentisierung und Wiederholungsregeln | Testnotification verarbeitet und idempotent gespeichert |
| Internal Testing | Play Console App/Track/Tester-Liste | installierbare Store-Version auf Samsung |
| Health Apps Declaration | Play Console Erklaerung fuer verwendete Datentypen | akzeptierter Store-Status |
| Store Listing | Texte, Screenshots, Data Safety, Support/Privacy URLs | Review-faehiges Listing ohne Platzhalter |

## Stripe und Web Billing

| Blocker | Benoetigt | Freigabebeleg |
| --- | --- | --- |
| finale Produkte/Preise | Stripe Test/Production Catalog und Preisstrategie | Catalog API liefert korrekte lokalisierte Darstellung |
| Production Freigabe | abgeschlossene Legal-/Support-/Refund-Prozesse | bewusster Feature-Flag-Wechsel nach Testmatrix |
| Webhooks | Production Secret, Replay/Idempotenz, Monitoring | Checkout, Renewal, Failed Payment, Cancel, Upgrade/Downgrade und Replay getestet |
| Customer Portal | konfigurierte Funktionen und Return URLs | Portal-E2E mit korrektem Entitlement Refresh |

## Plattformen und Geraete

| Blocker | Grund | Aktueller Stand |
| --- | --- | --- |
| iOS Runtime/HealthKit | Windows kann keinen finalen Xcode-/HealthKit-Build pruefen | iOS-Projekt bleibt kompatibel, ist aber nicht runtime-abgenommen |
| Apple Distribution | Apple Developer Membership, Zertifikate, Provisioning, TestFlight | nicht Teil des aktuellen Android-Gates |
| reale HRV/Active-Energy-Daten | Testgeraet/Quelle muss aktuelle Records liefern | Schlaf/RHR/HR/Steps vorhanden; HRV und aktuelle aktive Energie im Testfenster fehlten |
| Multi-Source Health | zwei reale Quellen und methodenspezifische HRV-Daten | Code/Dedupe vorhanden, reale Konfliktprobe offen |

## Inhalte und Rechte

| Blocker | Benoetigt | Produktentscheidung |
| --- | --- | --- |
| echte Trainingsclips | Rohmaterial fuer acht Uebungen, Einwilligung, Nutzungs- und Musikrechte | Feature bleibt verborgen, keine generierten Personen als Ersatz |
| finale Rezeptbilder | Asset-/Lizenzpruefung und konsistente Zuordnung | illustrative Kennzeichnung beibehalten |
| Testimonials | echte, freigegebene Aussagen und Nachweis | bis dahin keine Testimonials erfinden |

## Infrastruktur und Security

| Blocker | Benoetigt | Aktueller Stand |
| --- | --- | --- |
| Supabase leaked-password protection | Supabase Plan/Feature oder dokumentierte Risikofreigabe | derzeit deaktiviert |
| Migration-Provenienz | saubere Git-History und reproduzierbare Live-Migration-History | Checkout besitzt keine verwendbare `.git`-Metadatenbank; Live-History driftet |
| Domain/App Links | stabile finale Domain, `assetlinks.json`, Play-Signing-Fingerprint | Vercel Alias vorhanden, finale Domain-/Storebindung offen |
| Crash Reporting | Anbieter-/DPA-/Privacy-Entscheidung oder eigener privacy-safe Prozess | keine aktuelle Crash-Reporting-Plattform |

## Benutzer- oder Testeraktionen

- Zwei getrennte eingeladene QA-Konten fuer Account-Isolation und RLS-E2E.
- Ein frisches Konto fuer Signup, Email/Google, Legal Gate und Onboarding.
- Explizite Zustimmung vor realen Health-/Foto-/Koerperdaten-Tests.
- Ein dediziertes loeschbares QA-Konto fuer Account-Delete.
- Ein Play-Internal-Tester mit aktivem Google-Play-Konto fuer Kauf/Restore/Pending.
- Eine stabile USB-/ADB-Verbindung fuer laengere Geraete-E2E-Laeufe. Die neue APK wurde am 19.07.2026 erfolgreich installiert und kalt gestartet; danach verschwand das Samsung jedoch erneut aus ADB, bevor ein neuer Screenshot und die laengeren destruktiven Tests ausgefuehrt werden konnten.

## Keine falschen Abhaengigkeiten

- Ein fehlender Store-Katalog blockiert nicht die Reparatur von Offline-Account-Isolation.
- Eine fehlende juristische Freigabe blockiert nicht Tests oder Closed-Beta-UI, aber sie blockiert Public/Paid Launch.
- Fehlende reale HRV-Daten duerfen nicht mit Fake-Daten ersetzt werden; der No-Data-State ist der korrekte Zustand.
