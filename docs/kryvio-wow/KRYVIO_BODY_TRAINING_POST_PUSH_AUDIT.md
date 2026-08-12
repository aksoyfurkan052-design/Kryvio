# Kryvio Body / Training Post-Push Audit

## Current closure (2026-08-12)

**BODY/TRAINING AND DEVICE COMMIT CHAIN PUSH PASS.**

The compile-closed implementation is reachable from `origin/main` as `5778436`,
followed by the independently reviewed Samsung regression commit `62844b8`. A
fresh external reconstruction from the committed chain passes 200/200 test
files and 1085/1085 tests, Root and Mobile TypeScript, ESLint, dependency
audits, both Next build graphs, both Mobile builds, both Capacitor syncs, and
Android Release and Debug builds. The older partial verdict below is historical.

The reviewed chain was pushed by normal fast-forward through `27cc6dd`. No
deployment, remote migration or Production mutation was performed, and no
automatic GitHub Actions or Vercel deployment started.

Stand: 2026-08-11

## Urteil

**BODY/TRAINING PARTIAL PASS - DEVICE OR ACCESSIBILITY MATRIX REMAINS**

Der isolierte Body-/Training-Kandidat ist fachlich geschlossen, kompiliert in
allen geprueften Zielgraphen und besteht die vollstaendige Regression. Die
aktuellen Preview-Migrationsversionen sind vorhanden. Der aktuelle Samsung war
bei der Abschlusspruefung jedoch nicht ueber ADB verfuegbar. Deshalb werden die
physische Geraetematrix und die aktuelle TalkBack-Reihenfolge nicht als neu
bestanden ausgegeben.

Es erfolgten kein Staging, Commit, Push, Deployment, keine Remote-Migration,
keine Production-Mutation und keine Account-Loeschung.

## Behobene Abschlussfehler

1. Der Training-Onboarding-Adapter importierte eine breite, noch nicht
   freigegebene Onboarding-Laufzeitstruktur. Er verwendet jetzt einen kleinen
   `TrainingOnboardingSnapshot` und akzeptiert sowohl den kanonischen als auch
   den bereits gepushten Legacy-Snapshot fail-closed.
2. Die Training-Setup-Route liest den Snapshot ueber den Core-Adapter und ist
   nicht mehr von `onboardingServer` abhaengig.
3. Eine bereits dauerhaft gespeicherte Body-Composition-Messung konnte durch
   einen nachgelagerten Intelligence-Materialisierungsfehler als HTTP-Fehler
   erscheinen. Die Route bestaetigt jetzt den dauerhaften Write und markiert
   nur die Materialisierung als ausstehend. Ein Retry kann keinen doppelten
   Messwert erzeugen.
4. Die Resting-Energy-Schaetzung fuer `other` bleibt eine dokumentierte
   Approximation, wird aber nicht mehr als mittlere Sicherheit dargestellt.
5. Ein unbenutzter Training-Adaptation-Type-Import wurde entfernt.
6. Vier Plan-Icon-Aktionen mit 36 x 36 px und der Exercise-Draft-Loeschen-
   Button mit 44 x 44 px wurden auf den zentralen 48-dp-Mindestwert gebracht.
   Ein fokussierter Regressionstest verhindert die Rueckkehr der kleineren
   Hitboxen.

## 75-Punkte-Abschlussbericht

| # | Gate | Ergebnis |
|---:|---|---|
| 1 | Branch | `main` |
| 2 | HEAD | `7a8baa5d949f4dcac33c574f95ad9335f14f13c6` |
| 3 | `origin/main` | identisch mit HEAD |
| 4 | Ahead/Behind | `0 / 0` beim eingefrorenen Ausgangspunkt |
| 5 | Index | leer; keine Staging-Aktion |
| 6 | Tracked Dirty | eingefroren: 131, davon eine Loeschung |
| 7 | Untracked | eingefroren: 262; Abschlussdokumente werden separat ausgewiesen |
| 8 | Protected Package State | Root `package.json` und `package-lock.json` bytegleich zur Eingangssicherung und ausgeschlossen |
| 9 | Body Files Found | 9 direkte Body-Composition-Pfade |
| 10 | Training Files Found | 27 direkte Training-/Adaptation-/Post-Workout-Pfade |
| 11 | Body Whole Files | 7 direkte Body-Pfade; zwei Integrationsdateien sind hunkwise |
| 12 | Training Whole Files | 22 direkte Training-Pfade; fuenf Integrationsdateien sind hunkwise |
| 13 | Mixed Files | 13, ausschliesslich hunkwise erlaubt |
| 14 | Exclusions | 324 Pfade aus dem eingefrorenen Worktree |
| 15 | Dependency Graph Modules | 231 lokale transitive Module |
| 16 | SCCs | ein bestehender Zweierzyklus: `core/contracts` und `core/entitlements`; keine weiteren nichttrivialen SCCs |
| 17 | Body Domain Contract | PASS: reale Eingaben, 2-75 %, Quellenpflicht, Future-Date-Guard, keine Diagnose |
| 18 | Training Profile Contract | PASS: versioniert, deterministisch, Legacy-kompatibel, ohne Onboarding-Runtime-Kopplung |
| 19 | Training Setup | PASS: Draft/Resume, Preview ohne Persistenz, explizite Confirmation, Skip-Guard |
| 20 | Adaptive Training | PASS: Equipment, Zeit, Erfahrung, Exclusions, Recovery und konservative Progression |
| 21 | Training Adaptation Event | PASS: serverautoritativ, append-only, payloadgebunden, account-/environmentgebunden |
| 22 | Session Completion | PASS: terminal, idempotent, kanonischer Save vor Review |
| 23 | Post-Workout Review | PASS: Record, Proposal, Reject, Apply und Missing Evidence strukturiert |
| 24 | Revert | PASS in Domain-, SQL- und bestehender Preview-Evidenz; genau ein append-only Revert-Kind |
| 25 | Product Truth | PASS: `bodyComposition` und `adaptiveTraining` im kanonischen Snapshot |
| 26 | Bootstrap | PASS: paralleles, optional-schema-sicheres Laden ohne UI-Neuberechnung |
| 27 | Body UI | Entscheidung A: WHOLE_FILE_SAFE FOR BODY/TRAINING COMMIT |
| 28 | Training UI | PASS automatisiert; aktuelle physische Abnahme offen |
| 29 | Accessibility | automatisierte Semantik/48 dp/Reduced Motion PASS; aktuelle physische Matrix offen |
| 30 | DE/EN/TR | PASS in fokussierten Copy- und UI-Tests |
| 31 | Mobile | Production- und QA-Build PASS |
| 32 | Android | Release- und Debug-Build PASS; Installation aktuell nicht ausgefuehrt |
| 33 | Offline | PASS: accountgebundene Queue, originaler Day Key, optimistische Completion und genau-einmaliger Ersatz getestet |
| 34 | Account Isolation | PASS in Unit-, Migration- und vorhandener synthetischer Preview-Evidenz |
| 35 | Environment Isolation | PASS: Server leitet Environment ab; Preview-Zielwache 6/6 |
| 36 | Security | PASS: strikte Schemas, serverseitige Identitaet, Idempotenz, Konflikt- und Replay-Guards |
| 37 | Privacy | PASS: keine Body-/Workout-Werte in neuen Logs oder Analytics; keine Fotos |
| 38 | Performance | kein klarer Code-Regressionsbefund; echte End-to-End-Latenzen wurden mangels Geraet nicht neu gemessen |
| 39 | Migration 1 Body/Training Hash | `CBEC7BB7A31E223448B25811BBBDAAE6D15DE46AFD1958658674307EF9867974`, 24.361 Bytes |
| 40 | Migration 2 Training Event Hash | kanonisch LF: `1555BFB838C2C4A7D01C39EB316A6775C80AFA5BD92E154FADB35340B5CAEDC5`, 24.765 Bytes |
| 41 | Preview Migration State | PASS: beide Versionen lokal und remote vorhanden |
| 42 | Production Migration State | aktuelle Direktabfrage durch IPv4/IPv6-Transport blockiert; keine Production-Aktion; letzter dokumentierter Read-only-Stand unveraendert |
| 43 | Focused Tests | 25/25 Dateien, 172/172 Tests PASS |
| 44 | Candidate Full Tests | 200/200 Dateien, 1082/1082 Tests PASS |
| 45 | Root TypeScript | PASS |
| 46 | Mobile TypeScript | PASS |
| 47 | ESLint | PASS mit `--quiet` |
| 48 | Dependency Audit | PASS, 0 bekannte Vulnerabilities |
| 49 | Next Production | PASS, 61 statische Seiten, 13 verifizierte Manifeste |
| 50 | Next Preview | PASS, 61 statische Seiten, 13 verifizierte Manifeste |
| 51 | Production Graph | PASS: keine `/debug`- oder `/api/env-check`-Route |
| 52 | Preview Graph | PASS: QA-Routen nur im Preview-Overlay |
| 53 | Mobile Production | PASS, 409 transformierte Module |
| 54 | Mobile QA | PASS, 413 transformierte Module |
| 55 | Capacitor Production | PASS, sieben Plugins |
| 56 | Capacitor QA | PASS, sieben Plugins; bekannte iOS-SPM-Warnung |
| 57 | Android Release | PASS, unsigned und ohne Signing-Fallback |
| 58 | Android Debug | PASS, Version 45.2 (47) |
| 59 | Physical Samsung | NICHT AUSGEFUEHRT: ADB meldete kein Geraet |
| 60 | TalkBack | NICHT AUSGEFUEHRT: kein aktuelles Geraet; kein Bypass verwendet |
| 61 | Secret Scan | PASS: keine Keys, Tokens, JWTs, Project-URLs oder private Keys |
| 62 | Privacy Scan | PASS; eine freigegebene Rollenadresse liegt nur in unveraendertem Baseline-Code |
| 63 | Diff Check | PASS, Exit 0; nur Windows-Line-Ending-Hinweise |
| 64 | Clean External Reconstruction | PASS: `origin/main` plus exakt isolierter Body-/Training-Patch |
| 65 | Body UI Final Decision | A - WHOLE_FILE_SAFE FOR BODY/TRAINING COMMIT |
| 66 | Whole-file Allowlist Count | 63 inklusive sieben Abschlussdokumenten |
| 67 | Hunkwise Allowlist Count | 13 |
| 68 | Exclusion Count | 324 aus der eingefrorenen Dirty-Menge |
| 69 | Proposed Commit Groups | neun kleine Gruppen; siehe Commit-Readiness-Dokument |
| 70 | Production Unchanged | PASS: keine Production-Mutation oder -Konfigurationsaenderung |
| 71 | Deployment NOT PERFORMED | PASS |
| 72 | Remote Migration NOT PERFORMED | PASS |
| 73 | Push NOT PERFORMED | PASS |
| 74 | Git Index Empty | PASS |
| 75 | Final Verdict | BODY/TRAINING PARTIAL PASS - DEVICE OR ACCESSIBILITY MATRIX REMAINS |

## Bekannte Restpunkte

- Aktuelle physische Body-Composition-, Training-, Post-Workout- und
  Revert-Abnahme auf dem Samsung.
- Aktuelle TalkBack-Reihenfolge, Hintergrundisolation, Font Scale 1.3/1.5,
  Portrait/Landscape, Android Back und Safe Area auf dem finalen APK.
- Aktuelle Production-Migrationshistorie konnte in diesem Lauf wegen des
  Netzwerktransportes nicht erneut direkt gelesen werden. Es wurde nicht auf
  Production verlinkt oder geschrieben.
- Der Product-UI-Chunk bleibt mit rund 613 kB ueber dem Vite-Warnwert von
  500 kB. Dieser Workblock fuehrt keine neue UI-Abhaengigkeit ein.
- Next meldet eine bereits im gepushten Intelligence-Baseline-Code vorhandene
  unbenutzte Funktion; ESLint `--quiet` und Builds bestehen.
