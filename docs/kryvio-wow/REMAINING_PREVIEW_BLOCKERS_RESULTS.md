# Remaining Preview Blockers Results

Stand: 2026-07-27

Dieser Bericht ist fuer Food Scan, mutierendes Offline Replay und den sicheren
Day-Rollover aktueller als fruehere Abschnitte mit `BLOCKED`-Status.

## Sicherheitsgrenze

- Ziel vor Remote- und Providerphasen erneut als isoliertes `Kryvio Preview`
  bestaetigt.
- Web, Mobile QA, Supabase CLI und Auth zeigen auf dasselbe Preview-Projekt.
- Production wurde weder migriert noch beschrieben oder deployt.
- Kein Account Delete, Store-Kauf, Commit, Push oder Deployment.
- Evidenz enthaelt keine E-Mail-Adresse, kein Passwort, keinen Token und keinen
  vollstaendigen Project Ref.

## Food Scan

### Root Cause

Der als HTTP 503 sichtbare Fehler hatte zwei Preview-QA-Konfigurationsursachen:

1. Der erste Providerfehler war eine abgelaufene lokale Vercel-OIDC-Credential.
   Der direkte Gateway-Status war 401. Klassifikation:
   `invalid_configuration`.
2. Nach dem Credential-Refresh antwortete der Provider erfolgreich. Die
   physische Analyse scheiterte danach in `food_reconciliation`, weil
   `vercel env pull` den sensiblen Wert
   `COACH_REVIEW_SIGNING_SECRET` lokal leer lieferte. Klassifikation:
   `missing_configuration`.

Es lag weder ein Modell-Outage noch ein erfundener Food-Result-Fallback vor.
Das aktive Modell blieb `google/gemini-2.5-flash`; Provider-Timeout blieb 30
Sekunden. Bildsignatur, Pixelgrenze und Server-Sanitizing blieben aktiv.

### Fix

- Der Preview-QA-Launcher zieht vor jedem Lauf eine frische Preview-Credential
  und verwirft abgelaufene oder bald ablaufende OIDC-Tokens.
- Sensible, beim lokalen Pull absichtlich leere Signing-Werte erhalten nur im
  lokalen Preview-QA-Prozess einen zufaelligen, fluechtigen Fallback.
- Der Launcher startet Vercel auf Windows direkt ueber die CLI-JavaScriptdatei
  und nicht mehr ueber unsicheres Shell-Argument-Concatenation.
- Sichere Diagnostik trennt Provider Generation, Output Localization,
  Food Reconciliation und Result Assembly. Geloggt werden nur
  Klassifikation, Fehlerklasse/-code, Phase, Status, Retry-After und Provider
  Request ID, soweit vorhanden.
- Der Mobile-Client verwendet pro aufgenommenem Bild eine stabile Request ID.
  Retries verbrauchen dadurch keine weitere Produktquote.

### Golden Path

Automatisiert mit einem synthetischen Food-Bild:

- Analyze: PASS
- Review: PASS
- Portion editiert: PASS
- Confirm: PASS
- Reload: PASS
- History: PASS
- Quota Delta: exakt 1
- Confirmation Replay: Duplicate erkannt, kein Duplikat
- Non-Food: sicher abgelehnt, kein Meal gespeichert

Physisch auf Samsung SM-S931B:

- echtes synthetisches Bild aus der Android-Galerie;
- Providerantwort HTTP 200 in 9.576 ms;
- vier sichtbare Komponenten;
- Portion Chicken Breast von 120 g auf 130 g geaendert;
- Confirm HTTP 200 in 3.747 ms;
- Bootstrap-Reload HTTP 200;
- Meal-Komponenten nach Force Stop und Relaunch weiterhin vorhanden;
- vorher versehentlich gewaehlte Nicht-Food-Screenshots wurden ohne Meal
  abgelehnt.

## Mutierendes Offline Replay

Offiziell verwendete Mutation: Body Check-in Save.

Physischer Ablauf wurde zuerst mit QA B und danach vollstaendig mit QA A
wiederholt:

1. Preview online und Session gueltig.
2. Netzwerk getrennt.
3. Check-in gespeichert.
4. Persistenter Queue-Eintrag `check_in_upsert`.
5. Owner-, Environment- und Project-Binding vorhanden.
6. Request ID, Idempotency Key, Day Key und Retry Count vorhanden.
7. Force Stop und Relaunch offline: Queue blieb erhalten.
8. Reconnect: genau ein Check-in-POST.
9. Queue danach leer.
10. Read-only DB-Verifikation: fuer A und B je genau ein Tagesdatensatz.

Ein Logout mit pending Queue wurde bewusst nicht ausgefuehrt: Der bestehende
Logout-Vertrag entfernt accountgebundene lokale Daten. Cross-Account-Senden
wird durch Owner-, Environment- und Project-Binding sowie automatisierte
Mismatch-Tests verhindert. Separate physische A- und B-Laeufe bestaetigten,
dass kein Datensatz zwischen den Konten geteilt wurde.

## Sicherer Day Rollover

Der Test Clock ist ausschliesslich in Development/QA verfuegbar:

- kein Aendern der Systemuhr oder des echten Geraetedatums;
- kein globaler `Date`-Monkeypatch;
- account- und environmentgebundene Persistenz;
- sichtbarer `PREVIEW - TEST CLOCK`-Marker;
- Request-Header nur nach Preview-Target-Validierung;
- Production-Build exportiert keine aktivierbare Test-Clock-Funktion.

Golden Path:

1. Meal an Tag N gespeichert.
2. History an Tag N bestaetigt.
3. Test Clock auf N+1 gesetzt.
4. Force Stop und Relaunch.
5. Today/Nutrition zeigen N+1.
6. N+1 hat keine verschobenen Meals.
7. History von N bleibt erhalten.
8. Offline Queue behaelt den urspruenglichen Day Key.
9. Keine doppelten Starterdaten.
10. Test Clock danach deaktiviert.

DST, Mitternacht und Zeitzonenwechsel sind automatisiert getestet.

## Technische Gates

| Kommando | Ergebnis |
| --- | --- |
| Fokussierte Tests | 10/10 Dateien; 54/54 Tests |
| `npm.cmd test` | 143/143 Dateien; 699/699 Tests; Exit 0 |
| `npm.cmd run typecheck` | Exit 0 |
| `npm.cmd run lint -- --quiet` | Exit 0 |
| `npm.cmd run build` | Exit 0; Next.js 15.5.19; 48/48 Seiten |
| `npm.cmd run build --workspace mobile` | Exit 0; 371 Module |
| `npm.cmd run sync:qa --workspace mobile` | Exit 0; Android/iOS/Web Sync |
| `gradlew.bat assembleDebug` | Exit 0; 309 Tasks |
| `adb install -r app-debug.apk` | Exit 0; `Success` |

Bekannte nicht-blockierende Warnungen:

- Product-UI-Chunk 512,99 kB;
- MLKit besitzt keine iOS-`Package.swift`;
- Gradle `flatDir` und Gradle-9-Deprecations.

## Finales Android-Artefakt

- Package: `com.kryvio.app`
- Version: 45.2 (47)
- APK: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- Groesse: 54.485.512 Bytes
- SHA-256:
  `6E38D5364A55A33402A2182BC5DC25AFF0DE9BD3ABF06AE60B99799B3FB0CB68`
- Installation und Online-Start auf Samsung SM-S931B: PASS
- physische Root-Tabs: 5/5 PASS
- Runtime-Log: 0 Crash, 0 ANR, 0 ungefangener TypeError

## Evidenz

Ordner:
`docs/kryvio-wow/evidence/preview-remaining-blockers-2026-07-27/`

- `synthetic-food-scan-input.png`
- `device-food-scan-review.png`
- `device-food-scan-persisted.png`
- `device-offline-checkin-queued.png`
- `device-offline-relaunch-cache.png`
- `device-test-clock-active.png`
- `device-day-rollover-nutrition.png`
- `results.json`

## Verbleibende Gates

Die drei in diesem Auftrag bearbeiteten technischen Blocker sind geschlossen.
Fuer eine Closed-Beta-Gesamtfreigabe bleiben jedoch ausserhalb dieses Scopes:

1. produktive reversible Coach-Action fehlt;
2. QA Account Delete war nicht autorisiert;
3. Google Play Internal Testing ist offen;
4. externe Legal-/Betreiberfreigaben sind offen.

## Urteil

**NOT READY - BLOCKERS REMAIN**
