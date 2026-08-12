# Kryvio Body / Training Dependency Closure

## Commit closure update (2026-08-12)

The dependency analysis below was used to construct one coherent foundation
commit, `5778436`. Adjacent Body, Training Profile, Adaptive Training,
adaptation persistence, post-workout/offline and UI groups were combined because
their current DTO, barrel, bootstrap and mobile dependencies form one legitimate
compile-closure. The final device delta is isolated in `62844b8`.

The clean reconstruction proves that no required Body/Training dependency is
left in the dirty owner worktree. No root package, Community, Onboarding,
Billing, Legal or private-evidence path entered the chain.

Stand: 2026-08-11

## Ergebnis

Der Kandidat wurde aus `origin/main` und ausschliesslich den Body-/Training-
Aenderungen rekonstruiert. Der TypeScript-AST-Graph startet bei allen geaenderten
TS-/TSX-/JS-/CSS-Modulen und folgt statischen Imports, Type-Imports,
Re-Exports, dynamischen Imports, Workspace-Packages und lokalen Aliasen.

| Messwert | Ergebnis |
|---|---:|
| geaenderte Code-Seeds | 67 |
| transitive lokale Module | 231 |
| lokale Importkanten | 685 |
| nichttriviale SCCs | 1 |
| Self-Cycles | 0 |
| UI -> Server-Verletzungen | 0 |
| Server -> UI-Verletzungen | 0 |

## SCC

Die einzige nichttriviale Strongly Connected Component ist bereits Teil der
gepushten Core-Baseline:

- `packages/core/src/contracts.ts`
- `packages/core/src/entitlements.ts`

`contracts.ts` verwendet `ProductCapabilities` und `AiQuotaSnapshot` als
Type-Import; `entitlements.ts` verwendet `AnalyticsRange` und
`EntitlementSnapshot` als Type-Import. Es ist ein Type-Level-Zyklus und keine
Body-/Training-Laufzeitrekursion. Er wurde in diesem fachlich begrenzten
Workblock nicht refaktoriert.

## Reverse Dependencies und Barrel Coupling

Die breiteste lokale Rueckwaertsabhaengigkeit bleibt der Core-Barrel:

| Modul | direkte Reverse Dependencies |
|---|---:|
| `packages/core/src/index.ts` | 109 |
| `lib/types.ts` | 28 |
| `lib/ai/usagePolicy.ts` | 17 |
| `lib/serverAuth.ts` | 16 |
| `lib/supabaseAdmin.ts` | 15 |
| `packages/core/src/contracts.ts` | 14 |
| `lib/utils.ts` | 13 |
| `mobile/src/accountScope.ts` | 12 |
| `packages/product-ui/src/icons.tsx` | 12 |
| `lib/apiSecurity.ts` | 11 |

Der Kandidat ergaenzt Core- und Product-UI-Exports hunkweise. Ein Umbau aller
bestehenden Barrel-Imports waere ein separater, repo-weiter Architekturblock und
ist fuer die Body-/Training-Schliessung nicht erforderlich.

## Fachliche Kanten

### Body -> Training

- Der Body-Write invalidiert und materialisiert ausschliesslich ueber
  `bodyTrainingTruthServer` die gemeinsame Product Truth.
- `bodyTrainingTruthServer` liest Body-Composition und den aktiven adaptiven
  Trainingsplan gemeinsam, berechnet aber keine Recommendation im UI.

### Training -> Body

- Der Truth-Server darf reale Gewicht-, Groessen- und Body-Composition-Werte
  als Kontext lesen.
- Die Training Engine mutiert keine Body-, Kalorien- oder Proteinziele.

### Training -> Personalization

- Keine direkte Kandidatenkante.
- Der Training-Onboarding-Adapter liest nur einen kleinen strukturellen
  Snapshot und importiert keinen Onboarding- oder Personalization-Server.

### Training <-> Intelligence

Bestehende Servergrenzen bleiben bewusst erhalten:

- Training Setup und Adaptation emittieren kanonische Intelligence-Events.
- Revert verwendet die bestehende Confirmation-Persistenz.
- Intelligence liest versionierte Training-Plan-Snapshots.
- Keine UI-Komponente berechnet Intelligence, Confidence oder Product Truth.

Diese Kanten sind serverseitig, accountgebunden und bereits Teil der gepushten
Intelligence-Architektur. `lib/liveReplan.ts` und neue Intelligence-V1-
Materialisierung sind nicht Teil dieses Kandidaten.

## Geschlossene Schichten

```text
Core domain
  -> server validators and persistence adapters
  -> authenticated API routes
  -> Product Truth / Bootstrap
  -> shared Web and Mobile presentation
  -> account-bound offline adapters
```

- Core besitzt keine React-, Supabase- oder Server-Imports.
- Product UI konsumiert Core-Vertraege, aber keine Servermodule.
- API-Routen beziehen Nutzeridentitaet und Environment serverseitig.
- Mobile persistiert nur kanonische DTOs und accountgebundene Queue-Eintraege.
- SQL-Basistabellen sind service-only; die Client-App schreibt nicht direkt.

## Entfernte breite Abhaengigkeit

Vor der Schliessung importierte `training-profile-adapter.ts` den noch
uncommitteten breiten `OnboardingDraft`. Der Kandidat enthaelt stattdessen:

- `TrainingOnboardingSnapshot` als kleinen stabilen Eingangsvertrag;
- einen fail-closed Parser fuer den modernen strukturierten Snapshot;
- Kompatibilitaet mit dem gepushten Legacy-v1-Snapshot;
- keine Runtime-Abhaengigkeit auf `onboardingServer`.

Dadurch muessen Community, Onboarding und Personalization nicht in den
Body-/Training-Commit aufgenommen werden.

## Rekonstruktionsintegritaet

- 56 urspruengliche Whole-File-Kandidaten wurden vollstaendig geprueft.
- 55 waren bytegleich mit dem Dirty-Quellstand.
- `packages/core/src/format.ts` war nach LF-Normalisierung ebenfalls exakt
  gleich; die Abweichung war ausschliesslich CRLF/LF.
- 13 gemischte Dateien enthalten nur die geprueften Body-/Training-Hunks.
- Nach Aufnahme der sieben Abschlussdokumente: 63 Whole-File-Pfade und
  13 hunkwise Pfade.
- 324 urspruengliche Dirty-Pfade bleiben ausgeschlossen.

## Whole-File-Entscheidung fuer Body UI

**A. WHOLE_FILE_SAFE FOR BODY/TRAINING COMMIT**

Dies gilt fuer:

- `packages/product-ui/src/body-composition.tsx`
- `packages/product-ui/src/body-training-ui.test.ts`

Begruendung: Beide Dateien enthalten ausschliesslich Body-/Training-
Presentation beziehungsweise deren Vertragstests. Sie importieren keine
Community-, Billing-, Legal-, Onboarding- oder neue Intelligence-Laufzeitlogik.
Die Testdatei prueft reale leere Zustaende, explizite Confirmation, Shared
Web/Mobile-Verwendung, Modal-Semantik, 48-dp-Ziele und Reduced Motion.
