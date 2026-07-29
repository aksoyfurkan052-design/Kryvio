# Kryvio Golden Path Execution Plan

Stand: 2026-07-27

## Ziel

Dieser Pass schliesst oder praezisiert die verbleibenden Release-Gates fuer
Fresh Account, Nutrition, Workout, bestaetigte Coach Actions,
Multi-Account-Isolation, Privacy, Store-Vorbereitung und Datenhaltbarkeit.
Membership-Presentation, Product Truth, Readiness, Recommendation Ranking,
Confidence, Entitlements, Preise und Usage Policies bleiben unveraendert.

## Gesicherter Ausgangsstand

- Branch: `main`
- HEAD: `cb9c3d5e99489476cc07a00260143fe62ddebb0a`
- Working Tree: umfangreich und bewusst uncommitted; nichts wurde
  zurueckgesetzt, gestaged, committed oder gepusht.
- Backup des getrackten Diffs:
  `C:\Users\aksoy\Downloads\kryvio-before-golden-paths-2026-07-27.patch`
- Backup SHA-256:
  `A6C859B3B08C6EF63C13A029561D27F65F7B735355E866B821FBEC735AD77DEA`
- Letzte bestaetigte Suite: 129/129 Testdateien, 631/631 Tests.
- Aktuelles APK:
  `mobile/android/app/build/outputs/apk/debug/app-debug.apk`
- APK SHA-256:
  `48982F46748F651700544156863910C94264E2399AA8AE4D92011A159FF6BD9B`
- Installiert: Kryvio 45.1, Version Code 46 auf Samsung SM-S931B,
  Android 16.
- Native Backend: `kryvio-v24-adaptive-i18n.vercel.app`.
- Supabase-Projekt: das in `mobile/.env.local` konfigurierte EU-Projekt;
  Schluesselwerte werden nicht dokumentiert.

## Vorhandene Implementierung

### Account und Bootstrap

- Auth, Legal Gate, resumierbares Onboarding und serverseitiger
  Onboarding-RPC sind vorhanden.
- `BootstrapPayloadV8.truth` ist die canonical Product Truth.
- Locale, IANA-Zeitzone und lokaler Day Key besitzen zentrale Vertraege.
- Starterplan-Metadaten und idempotente Erstellung sind implementiert.
- Accountgebundener Bootstrap-Cache und Single Flight sind automatisiert
  belegt.

### Nutrition

- Suche, Custom Food, fruehere Mahlzeit, Rezept, Barcode, Food Scan und
  Coach Meal Review besitzen bestehende Einstiege.
- Manuelle und Scanner-Reviews verwenden gemeinsame
  `FoodReviewDraft`-Presentation.
- `/api/meals/confirm` und Coach Meal Confirm persistieren serverseitig und
  loesen den zentralen Live-Replan-Vertrag aus.
- Mobile Offline Replay fuer unterstuetzte Meal-Mutationen ist vorhanden und
  account-/environmentgebunden.
- Physischer Save-, Reload-, Force-Stop- und Day-Rollover-Nachweis fehlt.

### Workout

- Templates, Session Start/Patch/Finish, Set-Drafts, Rest Timer,
  serialisierte Draft Writes, Offline Replay und History sind vorhanden.
- Session-, Set- und Idempotency-Metadaten werden im bestehenden Vertrag
  verwendet.
- Process-Death-Restore und Double-Finish sind noch nicht als kompletter
  physischer Golden Path belegt.

### Coach

- Coach verwendet dieselbe Recommendation, Readiness, Evidence und
  Confidence wie Today und Recovery.
- Bestehende Action Proposals werden ueber einen authentifizierten
  Resolve-Endpunkt bestaetigt oder verworfen.
- Presentation besitzt Direct Send, Double-Tap-Schutz, Diff und
  Fehlerzustaende.
- Apply, Persistenz, Reload und optionales Undo sind physisch nicht belegt.

### Isolation und Privacy

- Offline Queues, Health-/Weight-Retry, Drafts, Bootstrap-Cache und Briefing
  Receipts sind accountgebunden.
- Logout invalidiert zuerst die Memory-Session und fuehrt anschliessend
  best-effort Cleanup aus.
- Privacy Export Schema V2 und reauth-geschuetzte Account-Loeschung sind im
  Code vorhanden.
- Destruktive Zwei-Account-, Export- und Delete-E2E fehlen.

## Offene Golden Paths

1. Fresh Account von Registrierung bis erstem persistenten Today.
2. Search/Custom/History/Recipe/Barcode/Food Scan/Coach Review bis genau
   einem gespeicherten Meal und Live Replan.
3. Workout Start, Set, Background, Process Death, Restore, Finish und
   History.
4. Coach Proposal, Confirm, serverseitiges Apply, Reload und optional Undo.
5. Zwei Accounts mit getrennten Caches, Drafts, Queues und Retries.
6. Logout Cleanup inklusive absichtlich fehlschlagendem Einzelschritt.
7. Privacy Export und Account Delete mit dediziertem Wegwerfkonto.
8. Google Play Internal Testing mit echten Providerzustaenden.

## Benoetigte QA-Konten

- `QA Account A`: nicht destruktiv, synthetische Meals, Workout Drafts,
  Offline Replay.
- `QA Account B`: Isolation und Gegenprobe.
- `QA Delete Account`: ausschliesslich Privacy Export und Account Delete.

Im lokalen Environment sind keine redigierbaren QA-Credential-Variablen
konfiguriert. Bis sichere, vom privaten Hauptkonto getrennte Zugangsdaten
vorliegen, bleiben mutierende und destruktive physische Konto-E2E
`BLOCKED`. Nicht mutierende Geraetepruefungen und automatisierte
Account-Isolation laufen weiter.

## Synthetische Testdaten

- Meal: `QA Meal Alpha`
- Custom Food: `QA Test Food`
- Plan: `QA Full Body Plan`
- Workout: `QA Session Alpha`
- Coach Action: kleinste bereits implementierte reversible,
  nicht-medizinische Action
- Check-in: neutraler synthetischer Zustand
- Food-Foto: lokales QA-Bild ohne Personen, Standort- oder private
  Metadaten

Keine E-Mail, vollstaendige User-ID, Tokens, Health-Werte, Coach-Freitexte,
Fotos oder private Koerperdaten werden in Evidenz geschrieben.

## Migrationsstatus

- Lokal vorhanden: 35 SQL-Migrationen.
- `supabase migration list` verbindet sich erfolgreich mit dem verlinkten
  Remote-Projekt.
- Lokale und Remote-Historie besitzen zahlreiche abweichende Zeitstempel.
  Nur zwei Versionen sind unter identischem Zeitstempel beidseitig sichtbar.
- Die additiven Migrationen
  `20260721120000_legal_privacy_protection.sql` und
  `20260721210000_subscription_usage_policy.sql` sind remote nicht als
  angewendet gelistet.
- Es wird keine Migration repariert, angewendet oder als gleichwertig
  markiert, bevor der Owner die Preview-Zielumgebung und die
  Historien-Reconciliation freigibt.

## Hauptrisiken

1. Remote-Migrationsdrift kann lokale Contract-Tests von realer
   Preview-/Production-Faehigkeit trennen.
2. Fehlende dedizierte QA-Konten verhindern sichere physische
   Accountwechsel-, Export- und Delete-Tests.
3. Das aktuell installierte Geraet enthaelt eine bestehende Session; sie darf
   nicht fuer mutierende Golden Paths verwendet werden.
4. Google Play Service Account, RTDN und Testmodus sind lokal nicht
   konfiguriert; Store-E2E darf nicht simuliert werden.
5. Der grosse uncommitted Working Tree erfordert eng begrenzte Aenderungen
   und wiederholte Diff-/Secret-Pruefung.
6. Lokale Unit- und Contract-Tests koennen echte Kamera-, Prozess-, Netzwerk-
   und Store-Lebenszyklen nicht ersetzen.

## Ausfuehrungsreihenfolge

1. Baseline der aktuellen 631 Tests und Buildvertraege bestaetigen.
2. Golden-Path-Domain-, API- und Persistence-Vertraege inventarisieren.
3. Fresh Account und Onboarding-Durability automatisiert haerten.
4. Gemeinsamen Nutrition Review/Confirm/Reload/Live-Replan-Vertrag haerten.
5. Workout Active-Session-, Write-Ordering-, Restore- und Finish-Vertrag
   haerten.
6. Coach Confirm/Apply/Reload/Stale/Idempotency-Vertrag haerten.
7. Multi-Account-, Logout-, Queue-, Retry- und Notification-Cleanup testen.
8. Privacy Export/Delete und Store lokal als Contract-Gates pruefen.
9. Vollstaendige Tests, Typecheck, Lint, Web-, Mobile-, Capacitor- und
   Android-Build ausfuehren.
10. Finales APK installieren und alle nicht destruktiven sicheren
    Samsung-Pruefungen ausfuehren.
11. Mutierende physische Flows nur nach Verfuegbarkeit der drei QA-Konten
    ausfuehren.
12. Ergebnisse, Evidenzgrenzen und Release-Urteil konsolidieren.

## Externe Blocker

- Drei sichere QA-Konten einschliesslich eines loeschbaren Kontos.
- Freigabe einer kontrollierten Supabase-Preview fuer Migration und
  Zwei-Account-RLS.
- Google Play Internal Testing, Testproduktkatalog, Service Account und RTDN.
- Release-Signatur fuer einen echten Store-Build.
- Finale Betreiberangaben und externe Legal-/Datenschutzpruefung.
- Play Console Data Safety und Health Apps Declaration.

Keiner dieser Punkte wird durch Mock-Zustaende, private Hauptkonten oder
lokale Clientmanipulation als bestanden dargestellt.

## Ausfuehrungsstand

Stand nach Implementierung und finaler lokaler Regression:

- Workout Start, Draft, Finish und Offline Replay besitzen geordnete,
  idempotente Mutationsvertraege und eine additive One-Live-Session-Migration.
- Coach Proposals sind an die canonical Recommendation gebunden, zeigen einen
  Diff und lehnen stale beziehungsweise doppelte Resolves ab.
- Onboarding-Draft und Schritt werden accountgebunden gemeinsam persistiert.
- Privacy Export und Delete besitzen erweiterte Vollstaendigkeits-,
  Redaction-, Reauth- und Zwei-Account-Vertragstests.
- Ein physisch gefundener Account-Back-Fehler wurde behoben und auf dem
  Samsung erneut bestanden.
- Vollstaendig gruen: 134/134 Testdateien, 662/662 Tests, Typecheck, ESLint,
  Next.js, Mobile Vite, Capacitor Sync und Android Debug.
- Aktuelles APK: 54.620.613 Bytes, SHA-256
  `24A89E007A9F8246828332EB2636D3A4B4B469E9E18EEE48BA37E90E6114A47C`.

Die detaillierten Ergebnisse, Messungen und Blocker stehen in
[GOLDEN_PATH_RESULTS.md](./GOLDEN_PATH_RESULTS.md).

## Ausstehende Ausfuehrung

Die folgenden Schritte wurden bewusst nicht mit dem privaten Hauptkonto
ausgefuehrt:

- Fresh Signup und kompletter Onboarding-Golden-Path.
- Nutrition Search, Barcode und Food Scan bis Save, Reload und Day Rollover.
- Workout Start bis Process Death, Restore, Finish und History.
- Mutierende Coach Action bis Apply und Reload.
- Zwei-Account-, Offline-, Logout- und Retry-Isolation.
- Privacy Export und Account Delete.

Diese Punkte bleiben bis zu QA Account A, QA Account B, einem loeschbaren
QA-Konto und einer freigegebenen Preview-Migration `BLOCKED`.
