# Kryvio Body / Training Preview E2E

## Commit closure update (2026-08-12)

The source exercised by the Preview and Samsung evidence is now represented on
`origin/main` by commits `5778436` and `62844b8`. Read-only migration
verification kept the Preview-applied Body/Training versions unchanged, and
Production remained unchanged. No migration was applied during commit closure.
The E2E evidence below is retained without upgrading optional Health Connect or
optical barcode checks to PASS.

Stand: 2026-08-11

## Current physical closure

Samsung body-composition and training paths passed against Preview. Body
composition covered validation, save, reload, cancel and history. A same-day
latest-value ordering defect was reproduced, fixed deterministically by
`measuredAt`, `createdAt` and stable ID, then physically retested. Synthetic
body rows were removed.

Training covered set completion, force-stop, session restore, finish and
post-workout review. The controlled append-only synthetic audit/outcome was
retained because no destructive cleanup contract exists. Production was not
mutated. Current device verdict remains **LOCAL DEVICE FIXES REQUIRE OWNER
REVIEW**.

The earlier non-mutating section below is historical.

## Aktueller Lauf

| Gate | Ergebnis |
|---|---|
| erwarteter Preview Ref vorhanden | PASS |
| Supabase CLI Link = Preview | PASS |
| Web Preview = Preview | PASS |
| Mobile QA = Preview | PASS |
| Auth = Preview | PASS |
| Production eindeutig verschieden | PASS |
| Preview Migration History read-only | PASS |
| Remote Migration | NICHT AUSGEFUEHRT |
| neuer mutierender Preview-E2E | NICHT AUSGEFUEHRT |
| Production Mutation | NICHT AUSGEFUEHRT |

Es werden keine Project Refs, Credentials, E-Mail-Adressen oder Tokens in
diesem Dokument aufgefuehrt.

## Migration State

| Migration | lokaler kanonischer Zustand | Preview History | dokumentierte Apply-Evidenz |
|---|---|---|---|
| `20260731120000_body_composition_adaptive_training.sql` | 24.361 Bytes; SHA-256 `CBEC7BB7A31E223448B25811BBBDAAE6D15DE46AFD1958658674307EF9867974` | vorhanden | Owner-freigegebener Preview Apply PASS |
| `20260801234110_training_adaptation_event_runtime.sql` | LF-kanonisch 24.765 Bytes; SHA-256 `1555BFB838C2C4A7D01C39EB316A6775C80AFA5BD92E154FADB35340B5CAEDC5` | vorhanden | Owner-freigegebener Preview Apply PASS |

Der externe Windows-Checkout materialisiert Migration 2 mit CRLF und daher
25.259 Rohbytes. Nach LF-Normalisierung ist sie bytegenau der kanonischen
24.765-Byte-Datei gleich. Die Datei ist im externen Kandidaten unveraendert
gegen HEAD und nicht Teil des neuen Diffs.

Supabase Migration History speichert Versionsnummern, aber keinen
Datei-SHA. Die Hash-Zuordnung wird deshalb aus den vorhandenen, zum Apply-
Zeitpunkt erstellten Ergebnisdokumenten belegt und nicht aus der History
erfunden.

## Migration 1 - Body und Training Foundation

Statische und vorhandene Preview-Evidenz:

- fuenf private Tabellen;
- RLS auf allen fuenf Tabellen aktiviert;
- keine direkten Policies, absichtlich fail-closed und service-only;
- `anon` und `authenticated` ohne Tabellenrechte;
- vier `SECURITY DEFINER`-RPCs nur fuer `service_role`;
- jede Funktion mit leerem `search_path` und qualifizierten Relationen;
- neun Indizes, darunter genau ein aktives Profil und ein aktiver Plan pro
  Account/Environment;
- Foreign Keys binden Plan, Profil und Adaptation an denselben Account und
  dasselbe Environment;
- Advisory Locks fuer Body Replay, Training Draft, Skip und Completion;
- Payloadkonflikt bei wiederverwendetem Idempotency Key;
- Body-Wert 2-75 %, Quellen-, Confidence-, Payload- und Groessen-Constraints;
- Planversionen werden superseded statt geloescht;
- keine destruktive `DROP`-, `TRUNCATE`- oder Datenbereinigungsoperation.

## Migration 2 - Training Adaptation Runtime

Statische und vorhandene Preview-Evidenz:

- additive Spalten und Constraints auf `training_adaptation_events`;
- eine `SECURITY DEFINER`-Writer-Funktion mit leerem `search_path`;
- Tabellenzugriff nur `SELECT, INSERT` fuer `service_role`;
- strikte Allowlist fuer Event Type, Trigger, Source, Status, Reason, Actor,
  Policy und Schema Version;
- Groessenlimits und Ablehnung unbekannter beziehungsweise ausfuehrbarer
  Payload-Inhalte;
- unique Request pro Account/Environment und unique Revert pro Parent;
- Advisory Locks fuer Request-Replay und Revert;
- Payload Hash Conflict, stale Plan, completed Workout und Session Binding;
- append-only Revert mit exakter Before-/After-Inversion;
- History-, Workout- und Recommendation-Indizes;
- kein Client-Grant und keine direkte Clientmutation.

## Vorhandene synthetische Preview-Evidenz

Diese Ergebnisse stammen aus den bereits dokumentierten Owner-freigegebenen
Preview-Laeufen. Sie wurden in diesem Workblock nicht erneut ausgefuehrt:

### Body Composition

- Save und Reload: PASS
- genau eine persistierte Messung: PASS
- identischer und concurrent Replay: PASS
- geaenderter Payloadkonflikt: PASS
- BMI, Fat Mass, Lean Mass und Resting Energy aus realen Inputs: PASS
- keine automatische Kalorienzielaenderung: PASS
- Account- und Environment-Isolation: PASS
- direkter Tabellenzugriff blockiert: PASS

### Training Setup und Plan

- Onboarding-Prefill: PASS
- Draft, Resume, Replay und Payloadkonflikt: PASS
- Preview persistiert keinen Plan und startet kein Workout: PASS
- explizite Confirmation und Planversionierung: PASS
- genau ein aktiver Plan bei erhaltener History: PASS
- Account- und Environment-Isolation: PASS

### Session, Post Workout und Adaptation

- recovery-adjustierter Session-Start und Replay: PASS
- Process-Death-Restore und terminale Completion: PASS in bestehender Evidenz
- Record, Reject, Apply und History: PASS
- genau-einmaliger Revert und exakte Wiederherstellung: PASS
- keine Kalorien-/Proteinmutation und keine erfundene 1RM: PASS

## Warum kein neuer mutierender Lauf ausgefuehrt wurde

Der vorhandene kombinierte Preview-Runner fuehrt Community und Onboarding als
Pflichtschritte aus. Dieser Workblock verbietet ausdruecklich, Community oder
Onboarding zu starten. Ein neuer temporarer Remote-Mutationsrunner nur fuer
Body/Training wurde nicht erfunden. Damit bleiben Scope und vorhandene
Preview-Daten unangetastet.

## Production Read-only

Der aktuelle direkte Production-History-Leseversuch konnte wegen des lokalen
IPv4/IPv6-Transportes nicht abgeschlossen werden. Es erfolgten keine Link-,
SQL-, Migration-, User- oder Konfigurationsaenderungen an Production. Die
letzte dokumentierte Read-only-Evidenz weist die Preview-only Migrationen in
Production nicht aus. Der aktuelle Preview- und Production-Ref-Vergleich
bleibt eindeutig verschieden.

## Offenes E2E-Gate

Ein finaler aktueller Lauf benoetigt:

1. autorisiertes Samsung ueber ADB;
2. ausschliesslich synthetisches Preview-QA-Konto;
3. lokaler QA-Connector oder freigegebener Preview-Origin;
4. Body Add/Reload;
5. Plan Preview/Confirm;
6. Session Start/Log/Finish;
7. Post-Workout Record/Reject/Apply/Reload/Revert;
8. Offline, Force Stop, Reconnect und Exactly Once;
9. Account-A/B-Isolation;
10. vollstaendige Fixture-Bereinigung ohne Account Delete.
